import { Injectable, Logger } from '@nestjs/common';
import { MqttService } from '../mqtt/mqtt.service';
import { DevicesService } from '../devices/devices.service';
import { WebSocketService } from '../websocket/websocket.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { SendCommandDto } from './dto/send-command.dto';
import { Command, CommandDocument } from './interfaces/command.interface';
import * as crypto from 'crypto';

@Injectable()
export class CommandsService {
  private readonly logger = new Logger(CommandsService.name);

  constructor(
    private readonly mqttService: MqttService,
    private readonly devicesService: DevicesService,
    private readonly wsService: WebSocketService,
    @InjectModel('Command') private commandModel: Model<CommandDocument>,
    @Inject('RABBITMQ_CLIENT') private rabbitMqClient: ClientProxy,
  ) {}

  async sendCommandToDevice(deviceId: string, commandDto: SendCommandDto) {
    try {
      // Check if device exists
      const device = await this.devicesService.findOne(deviceId);
      
      if (!device) {
        return { 
          success: false, 
          message: `Device with ID ${deviceId} not found` 
        };
      }

      // Generate a unique command ID
      const commandId = `cmd_${crypto.randomBytes(8).toString('hex')}`;
      
      // Store command in database
      const command = new this.commandModel({
        commandId,
        deviceId,
        type: commandDto.type,
        payload: commandDto.payload,
        status: 'PENDING',
        sentAt: new Date(),
      });
      
      await command.save();
      
      // Determine communication method based on device's current connection
      const sent = await this.dispatchCommand(deviceId, commandId, commandDto);
      
      if (!sent) {
        // Update command status to failed
        command.status = 'FAILED';
        command.error = 'Device is not connected';
        await command.save();
        
        return { 
          success: false, 
          message: 'Device is not connected', 
          commandId 
        };
      }
      
      return { 
        success: true, 
        message: 'Command sent successfully', 
        commandId 
      };
    } catch (error) {
      this.logger.error(`Error sending command to device ${deviceId}: ${error.message}`, error.stack);
      return { 
        success: false, 
        message: error.message || 'An error occurred while sending command' 
      };
    }
  }

  private async dispatchCommand(deviceId: string, commandId: string, command: SendCommandDto): Promise<boolean> {
    const commandPayload = {
      id: commandId,
      ...command,
    };
    
    // 1. Try WebSocket first if device is connected
    if (this.wsService.isDeviceConnected(deviceId)) {
      const sent = this.wsService.sendToDevice(deviceId, 'command', commandPayload);
      if (sent) {
        this.logger.log(`Command ${commandId} sent to device ${deviceId} via WebSocket`);
        return true;
      }
    }
    
    // 2. Try MQTT next
    try {
      const topic = `devices/${deviceId}/commands`;
      this.mqttService.publish(topic, JSON.stringify(commandPayload));
      this.logger.log(`Command ${commandId} sent to device ${deviceId} via MQTT`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send command via MQTT: ${error.message}`);
      // Continue to next method
    }
    
    // 3. If both WebSocket and MQTT fail, queue the command for later delivery
    // This ensures commands can still reach the device when it comes back online
    try {
      await this.commandModel.findOneAndUpdate(
        { commandId },
        { $set: { queued: true } }
      );
      this.logger.log(`Command ${commandId} queued for later delivery to device ${deviceId}`);
      return true; // We count queuing as successful dispatch
    } catch (error) {
      this.logger.error(`Failed to queue command: ${error.message}`);
      return false;
    }
  }

  async getDeviceCommandHistory(deviceId: string): Promise<Command[]> {
    return this.commandModel.find({ deviceId }).sort({ sentAt: -1 }).exec();
  }

  async markCommandDelivered(commandId: string): Promise<void> {
    await this.commandModel.findOneAndUpdate(
      { commandId },
      { 
        $set: { 
          status: 'DELIVERED',
          deliveredAt: new Date()
        } 
      }
    );
    
    // Notify CMS about command status change
    const command = await this.commandModel.findOne({ commandId });
    if (command) {
      this.rabbitMqClient.emit('iot.command.status', {
        commandId,
        deviceId: command.deviceId,
        status: 'DELIVERED',
        timestamp: new Date()
      });
    }
  }

  async markCommandCompleted(commandId: string, result?: any): Promise<void> {
    await this.commandModel.findOneAndUpdate(
      { commandId },
      { 
        $set: { 
          status: 'COMPLETED',
          completedAt: new Date(),
          result
        } 
      }
    );
    
    // Notify CMS about command completion
    const command = await this.commandModel.findOne({ commandId });
    if (command) {
      this.rabbitMqClient.emit('iot.command.status', {
        commandId,
        deviceId: command.deviceId,
        status: 'COMPLETED',
        result,
        timestamp: new Date()
      });
    }
  }

  async markCommandFailed(commandId: string, error: string): Promise<void> {
    await this.commandModel.findOneAndUpdate(
      { commandId },
      { 
        $set: { 
          status: 'FAILED',
          error,
          completedAt: new Date()
        } 
      }
    );
    
    // Notify CMS about command failure
    const command = await this.commandModel.findOne({ commandId });
    if (command) {
      this.rabbitMqClient.emit('iot.command.status', {
        commandId,
        deviceId: command.deviceId,
        status: 'FAILED',
        error,
        timestamp: new Date()
      });
    }
  }
}
