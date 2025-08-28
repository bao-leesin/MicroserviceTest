import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { MqttService } from './mqtt.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('mqtt')
@UseGuards(JwtAuthGuard)
export class MqttController {
  constructor(private readonly mqttService: MqttService) {}

  @Post('publish')
  async publishMessage(
    @Body() messageData: { topic: string; message: any },
  ): Promise<{ success: boolean }> {
    const { topic, message } = messageData;
    let messageStr: string;
    
    if (typeof message === 'string') {
      messageStr = message;
    } else {
      messageStr = JSON.stringify(message);
    }
    
    await this.mqttService.publish(topic, messageStr);
    return { success: true };
  }
}
