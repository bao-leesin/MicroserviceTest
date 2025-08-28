import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { DevicesModule } from './devices/devices.module';
import { MqttModule } from './mqtt/mqtt.module';
import { TelemetryModule } from './telemetry/telemetry.module';
import { PlaylistModule } from './playlist/playlist.module';
import { WebSocketModule } from './websocket/websocket.module';
import { CommandsModule } from './commands/commands.module';

@Module({
  imports: [
    // Load environment variables
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    
    // Configure MongoDB connection
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        uri: configService.get<string>('MONGODB_URI') || 'mongodb://localhost/iot-platform',
      }),
    }),
    
    // Configure RabbitMQ
    ClientsModule.registerAsync([
      {
        name: 'RABBITMQ_CLIENT',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [configService.get<string>('RABBITMQ_URL') || 'amqp://localhost:5672'],
            queue: 'iot_queue',
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
    
    // Core modules
    DevicesModule,
    MqttModule,
    TelemetryModule,
    PlaylistModule,
    WebSocketModule,
    CommandsModule,
  ],
})
export class AppModule {}
