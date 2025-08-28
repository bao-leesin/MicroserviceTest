import { Module } from '@nestjs/common';
import { CommandsController } from './commands.controller';
import { CommandsService } from './commands.service';
import { MqttModule } from '../mqtt/mqtt.module';
import { DevicesModule } from '../devices/devices.module';
import { WebSocketModule } from '../websocket/websocket.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { Schema } from 'mongoose';

// Create a schema for the Command model
const CommandSchema = new Schema({
  commandId: { type: String, required: true, unique: true },
  deviceId: { type: String, required: true },
  type: { type: String, required: true },
  payload: { type: Schema.Types.Mixed },
  status: { 
    type: String, 
    enum: ['PENDING', 'DELIVERED', 'FAILED', 'COMPLETED'],
    default: 'PENDING'
  },
  sentAt: { type: Date, default: Date.now },
  deliveredAt: { type: Date },
  completedAt: { type: Date },
  error: { type: String },
});

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: 'Command', schema: CommandSchema }
    ]),
    MqttModule,
    DevicesModule,
    WebSocketModule,
    ClientsModule.registerAsync([
      {
        name: 'RABBITMQ_CLIENT',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [configService.get<string>('RABBITMQ_URL') || 'amqp://localhost:5672'],
            queue: 'commands_queue',
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [CommandsController],
  providers: [CommandsService],
  exports: [CommandsService],
})
export class CommandsModule {}
