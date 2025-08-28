import { Controller, Post, Body, Param, Get, HttpStatus, HttpException, Logger } from '@nestjs/common';
import { CommandsService } from './commands.service';
import { SendCommandDto } from './dto/send-command.dto';
import { Command } from './interfaces/command.interface';
import { MessagePattern, Payload } from '@nestjs/microservices';

@Controller('devices')
export class CommandsController {
  private readonly logger = new Logger(CommandsController.name);

  constructor(private readonly commandsService: CommandsService) {}

  @Post(':deviceId/commands')
  async sendCommand(
    @Param('deviceId') deviceId: string,
    @Body() commandDto: SendCommandDto,
  ) {
    try {
      const result = await this.commandsService.sendCommandToDevice(deviceId, commandDto);
      
      if (!result.success) {
        throw new HttpException(result.message || 'Failed to send command to device', HttpStatus.BAD_REQUEST);
      }
      
      return {
        success: true,
        message: 'Command sent successfully',
        commandId: result.commandId,
      };
    } catch (error) {
      this.logger.error(`Error sending command to device ${deviceId}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to send command to device',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get(':deviceId/commands')
  async getCommandHistory(@Param('deviceId') deviceId: string): Promise<{ success: boolean; commands: Command[] }> {
    try {
      const commands = await this.commandsService.getDeviceCommandHistory(deviceId);
      return {
        success: true,
        commands,
      };
    } catch (error) {
      this.logger.error(`Error getting command history for device ${deviceId}: ${error.message}`, error.stack);
      throw new HttpException(
        error.message || 'Failed to get command history',
        error.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // Handler for RabbitMQ messages from CMS
  @MessagePattern('cms.device.command')
  async handleCmsCommand(@Payload() data: any) {
    this.logger.log(`Received command from CMS via MQ: ${JSON.stringify(data)}`);
    
    try {
      const { deviceId, command } = data;
      if (!deviceId || !command) {
        this.logger.error('Invalid command message from CMS: missing deviceId or command');
        return { success: false, message: 'Invalid command format' };
      }
      
      const result = await this.commandsService.sendCommandToDevice(deviceId, command);
      return result;
    } catch (error) {
      this.logger.error(`Error processing CMS command: ${error.message}`, error.stack);
      return { success: false, message: error.message };
    }
  }
}
