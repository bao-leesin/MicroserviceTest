import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as mqtt from 'mqtt';
import { Subject } from 'rxjs';

interface MqttMessage {
  topic: string;
  payload: any;
}

@Injectable()
export class MqttService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(MqttService.name);
  private client: mqtt.MqttClient;
  private messageSubject = new Subject<MqttMessage>();
  public messages$ = this.messageSubject.asObservable();

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    this.connectToBroker();
  }

  onModuleDestroy() {
    this.disconnect();
  }

  private connectToBroker() {
    const brokerUrl = this.configService.get<string>('MQTT_BROKER_URL') || 'mqtt://localhost:1883';
    const clientId = `iot-service-${Math.random().toString(16).substring(2, 8)}`;
    const username = this.configService.get<string>('MQTT_USERNAME');
    const password = this.configService.get<string>('MQTT_PASSWORD');

    const options: mqtt.IClientOptions = {
      clientId,
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 1000,
    };

    // Add credentials if configured
    if (username && password) {
      options.username = username;
      options.password = password;
    }

    this.logger.log(`Connecting to MQTT broker at ${brokerUrl}`);
    this.client = mqtt.connect(brokerUrl, options);

    this.client.on('connect', () => {
      this.logger.log('Connected to MQTT broker');
      // Subscribe to device topics
      this.client.subscribe('device/+/status');
      this.client.subscribe('device/+/telemetry');
      this.client.subscribe('device/+/response');
    });

    this.client.on('message', (topic, payload) => {
      try {
        const message = JSON.parse(payload.toString());
        this.messageSubject.next({ topic, payload: message });
      } catch (e) {
        this.logger.error(`Error parsing MQTT message from ${topic}: ${e.message}`);
      }
    });

    this.client.on('error', (error) => {
      this.logger.error(`MQTT client error: ${error.message}`);
    });

    this.client.on('disconnect', () => {
      this.logger.warn('Disconnected from MQTT broker');
    });
  }

  async publish(topic: string, message: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.client.connected) {
        reject(new Error('MQTT client not connected'));
        return;
      }

      this.client.publish(topic, message, { qos: 1 }, (error) => {
        if (error) {
          this.logger.error(`Error publishing to ${topic}: ${error.message}`);
          reject(error);
        } else {
          resolve();
        }
      });
    });
  }

  subscribe(topic: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.client.connected) {
        reject(new Error('MQTT client not connected'));
        return;
      }

      this.client.subscribe(topic, (error) => {
        if (error) {
          this.logger.error(`Error subscribing to ${topic}: ${error.message}`);
          reject(error);
        } else {
          this.logger.log(`Subscribed to ${topic}`);
          resolve();
        }
      });
    });
  }

  unsubscribe(topic: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.client.connected) {
        reject(new Error('MQTT client not connected'));
        return;
      }

      this.client.unsubscribe(topic, (error) => {
        if (error) {
          this.logger.error(`Error unsubscribing from ${topic}: ${error.message}`);
          reject(error);
        } else {
          this.logger.log(`Unsubscribed from ${topic}`);
          resolve();
        }
      });
    });
  }

  private disconnect() {
    if (this.client && this.client.connected) {
      this.client.end();
      this.logger.log('MQTT client disconnected');
    }
  }
}
