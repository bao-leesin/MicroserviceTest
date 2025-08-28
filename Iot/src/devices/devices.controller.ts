import { Controller, Get, Post, Body, Param, Patch, Delete, UseGuards, Logger } from '@nestjs/common';
import { DevicesService } from './devices.service';
import { CreateDeviceDto } from './dto/create-device.dto';
import { UpdateDeviceDto } from './dto/update-device.dto';
import { Device } from './schemas/device.schema';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('devices')
@UseGuards(JwtAuthGuard)
export class DevicesController {
  private readonly logger = new Logger(DevicesController.name);

  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  async create(@Body() createDeviceDto: CreateDeviceDto): Promise<Device> {
    this.logger.log(`Creating new device: ${createDeviceDto.name}`);
    return this.devicesService.create(createDeviceDto);
  }

  @Get()
  async findAll(): Promise<Device[]> {
    return this.devicesService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Device> {
    return this.devicesService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updateDeviceDto: UpdateDeviceDto,
  ): Promise<Device> {
    this.logger.log(`Updating device: ${id}`);
    return this.devicesService.update(id, updateDeviceDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    this.logger.log(`Removing device: ${id}`);
    return this.devicesService.remove(id);
  }

  // Device command endpoint
  @Post(':id/command')
  async sendCommand(
    @Param('id') id: string,
    @Body() commandData: { command: string; payload: any },
  ): Promise<{ success: boolean; message: string }> {
    try {
      await this.devicesService.sendCommand(id, commandData.command, commandData.payload);
      return { success: true, message: `Command ${commandData.command} sent to device ${id}` };
    } catch (error) {
      this.logger.error(`Failed to send command to device ${id}: ${error.message}`);
      return { success: false, message: error.message };
    }
  }
}
