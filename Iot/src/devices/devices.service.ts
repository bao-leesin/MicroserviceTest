import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Device, DeviceDocument, DeviceStatus } from './schemas/device.schema';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { MqttService } from '../mqtt/mqtt.service';
import * as crypto from 'crypto';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);

  constructor(
    @InjectModel(Device.name) private deviceModel: Model<DeviceDocument>,
    private readonly mqttService: MqttService,
    @Inject('RABBITMQ_CLIENT') private rabbitMqClient: ClientProxy,
  ) {}

  async create(createDeviceDto: CreateDeviceDto): Promise<Device> {
    // Generate a unique device ID if not provided
    if (!createDeviceDto.deviceId) {
      createDeviceDto.deviceId = `dev_${crypto.randomBytes(8).toString('hex')}`;
    }
    
    // Generate an auth token for the device
    const authToken = crypto.randomBytes(24).toString('hex');
    
    // Create and save the new device
    const newDevice = new this.deviceModel({
      ...createDeviceDto,
      authToken,
      status: DeviceStatus.PROVISIONING,
    });
    
    const savedDevice = await newDevice.save();
    this.logger.log(`Device created: ${savedDevice.deviceId}`);
    
    return savedDevice;
  }

  async findAll(): Promise<Device[]> {
    return this.deviceModel.find().exec();
  }

  // This is the first implementation of updateStatus - to be removed
  /* async updateStatus(deviceId: string, status: string): Promise<Device> {
    const device = await this.deviceModel.findOne({ deviceId }).exec();
    if (!device) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    device.status = status as DeviceStatus;
    device.lastHeartbeat = new Date();
    
    const updatedDevice = await device.save();
    
    // Publish device status update event to RabbitMQ
    this.rabbitMqClient.emit('iot.device.status', {
      deviceId,
      status,
      timestamp: new Date()
    });
    
    return updatedDevice;
  } */

  async findOne(deviceId: string): Promise<Device> {
    const device = await this.deviceModel.findOne({ deviceId }).exec();
    if (!device) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    return device;
  }

  async update(deviceId: string, updateDeviceDto: UpdateDeviceDto): Promise<Device> {
    const updatedDevice = await this.deviceModel.findOneAndUpdate(
      { deviceId },
      { $set: updateDeviceDto },
      { new: true },
    ).exec();
    
    if (!updatedDevice) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    this.logger.log(`Device updated: ${deviceId}`);
    return updatedDevice;
  }

  async remove(deviceId: string): Promise<void> {
    const result = await this.deviceModel.deleteOne({ deviceId }).exec();
    
    if (result.deletedCount === 0) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    this.logger.log(`Device deleted: ${deviceId}`);
  }

  async updateStatus(deviceId: string, status: string): Promise<Device> {
    const oldDevice = await this.findOne(deviceId);
    const prevStatus = oldDevice.status;
    
    const updatedDevice = await this.deviceModel.findOneAndUpdate(
      { deviceId },
      { 
        $set: { 
          status, 
          lastStatusChange: new Date(),
          lastSeen: new Date()
        } 
      },
      { new: true },
    ).exec();
    
    if (!updatedDevice) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    this.logger.log(`Device ${deviceId} status changed from ${prevStatus} to ${status}`);
    
    // Publish status change event to RabbitMQ
    this.publishStatusUpdate(deviceId, status, prevStatus);
    
    return updatedDevice;
  }

  async updateLastSeen(deviceId: string): Promise<Device> {
    const updatedDevice = await this.deviceModel.findOneAndUpdate(
      { deviceId },
      { $set: { lastSeen: new Date() } },
      { new: true },
    ).exec();
    
    if (!updatedDevice) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    return updatedDevice;
  }

  async validateDeviceToken(deviceId: string, token: string): Promise<boolean> {
    const device = await this.deviceModel.findOne({
      deviceId,
      authToken: token,
    }).exec();
    
    return !!device;
  }

  async generateNewToken(deviceId: string): Promise<string> {
    const newToken = crypto.randomBytes(24).toString('hex');
    
    const updatedDevice = await this.deviceModel.findOneAndUpdate(
      { deviceId },
      { $set: { authToken: newToken } },
      { new: true },
    ).exec();
    
    if (!updatedDevice) {
      throw new NotFoundException(`Device with ID ${deviceId} not found`);
    }
    
    this.logger.log(`New auth token generated for device ${deviceId}`);
    return newToken;
  }

  async getDevicesByStatus(status: string): Promise<Device[]> {
    return this.deviceModel.find({ status }).exec();
  }

  async getOnlineDevices(): Promise<Device[]> {
    return this.deviceModel.find({ status: DeviceStatus.ONLINE }).exec();
  }

  private publishStatusUpdate(deviceId: string, newStatus: string, previousStatus: string): void {
    try {
      const statusEvent = {
        deviceId,
        newStatus,
        previousStatus,
        timestamp: new Date()
      };
      
      // Publish to RabbitMQ for other services to consume
      this.rabbitMqClient.emit('device.status', statusEvent);
      this.logger.debug(`Published device status update for ${deviceId} to message queue`);
    } catch (error) {
      this.logger.error(`Error publishing device status update: ${error.message}`);
    }
  }

  // Add the missing sendCommand method
  async sendCommand(deviceId: string, command: string, payload: any): Promise<void> {
    const device = await this.findOne(deviceId);
    
    if (device.status !== DeviceStatus.ONLINE) {
      throw new Error(`Cannot send command to offline device: ${deviceId}`);
    }
    
    const topic = `device/${deviceId}/command`;
    const message = JSON.stringify({
      command,
      payload,
      timestamp: new Date().toISOString(),
    });
    
    await this.mqttService.publish(topic, message);
    this.logger.log(`Command sent to device ${deviceId}: ${command}`);
  }
}

