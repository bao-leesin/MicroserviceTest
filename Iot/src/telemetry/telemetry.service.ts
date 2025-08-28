import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MqttService } from '../mqtt/mqtt.service';
import * as Influx from 'influx';
import { Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { DevicesService } from '../devices/devices.service';

@Injectable()
export class TelemetryService implements OnModuleInit {
  private readonly logger = new Logger(TelemetryService.name);
  private influx: Influx.InfluxDB;
  private influxConnected = false;

  constructor(
    private configService: ConfigService,
    private mqttService: MqttService,
    private devicesService: DevicesService,
    @Inject('RABBITMQ_CLIENT') private rabbitMqClient: ClientProxy,
  ) {}

  onModuleInit() {
    this.setupInfluxDB();
    this.subscribeTelemetryTopics();
  }

  private setupInfluxDB() {
    try {
      const host = this.configService.get<string>('INFLUXDB_HOST') || 'localhost';
      const port = this.configService.get<number>('INFLUXDB_PORT') || 8086;
      const database = this.configService.get<string>('INFLUXDB_DATABASE') || 'iot_telemetry';
      const username = this.configService.get<string>('INFLUXDB_USERNAME');
      const password = this.configService.get<string>('INFLUXDB_PASSWORD');

      this.logger.log(`Setting up InfluxDB connection to ${host}:${port}/${database}`);

      const options: Influx.IClusterConfig = {
        hosts: [{ host, port }],
        database,
        schema: [
          {
            measurement: 'device_metrics',
            fields: {
              value: Influx.FieldType.FLOAT,
              stringValue: Influx.FieldType.STRING,
            },
            tags: ['deviceId', 'metric', 'unit'],
          },
        ],
      };

      // Add credentials if configured
      if (username && password) {
        options.username = username;
        options.password = password;
      }

      this.influx = new Influx.InfluxDB(options);

      // Create database if it doesn't exist
      this.influx.getDatabaseNames()
        .then(names => {
          if (!names.includes(database)) {
            return this.influx.createDatabase(database);
          }
        })
        .then(() => {
          this.influxConnected = true;
          this.logger.log(`Connected to InfluxDB at ${host}:${port}`);
        })
        .catch(err => {
          this.logger.error(`Error setting up InfluxDB: ${err.message}`);
          // Don't throw error, allow application to continue without InfluxDB
          this.logger.warn('Application will continue without InfluxDB storage. Telemetry will only be available in real-time.');
        });
    } catch (error) {
      this.logger.error(`Error initializing InfluxDB: ${error.message}`);
      // Don't throw error, allow application to continue without InfluxDB
      this.logger.warn('Application will continue without InfluxDB storage. Telemetry will only be available in real-time.');
    }
  }

  private subscribeTelemetryTopics() {
    this.mqttService.messages$.subscribe(message => {
      if (message.topic.match(/device\/(.+)\/telemetry/)) {
        const deviceId = message.topic.split('/')[1];
        this.processTelemetryData(deviceId, message.payload);
      }
    });
  }

  private async processTelemetryData(deviceId: string, data: any) {
    try {
      const points = [];
      const timestamp = new Date();

      // Process each metric in the telemetry data
      Object.entries(data).forEach(([metric, value]) => {
        // Skip timestamp if it's provided in the payload
        if (metric === 'timestamp') return;

        const point: Influx.IPoint = {
          measurement: 'device_metrics',
          tags: {
            deviceId,
            metric,
            unit: data.units?.[metric] || '',
          },
          fields: {},
          timestamp,
        };

        // Handle different value types
        if (typeof value === 'number') {
          point.fields.value = value;
        } else {
          point.fields.stringValue = String(value);
        }

        points.push(point);
      });

      if (points.length > 0) {
        // Only try to write to InfluxDB if we have a connection
        if (this.influxConnected) {
          try {
            await this.influx.writePoints(points);
            this.logger.debug(`Stored ${points.length} telemetry points for device ${deviceId}`);
          } catch (error) {
            this.logger.error(`Error writing to InfluxDB: ${error.message}`);
          }
        }
        
        // Update device last seen time
        await this.devicesService.updateLastSeen(deviceId);
        
        // Forward telemetry data to other services via RabbitMQ
        this.publishTelemetryEvent(deviceId, data, timestamp);
      }
    } catch (error) {
      this.logger.error(`Error processing telemetry data: ${error.message}`);
    }
  }
  
  private publishTelemetryEvent(deviceId: string, data: any, timestamp: Date) {
    try {
      const telemetryEvent = {
        deviceId,
        timestamp,
        data
      };
      
      // Publish to RabbitMQ for other services to consume
      this.rabbitMqClient.emit('telemetry.new', telemetryEvent);
      this.logger.debug(`Published telemetry event for device ${deviceId} to message queue`);
    } catch (error) {
      this.logger.error(`Error publishing telemetry event: ${error.message}`);
    }
  }

  async getDeviceTelemetry(
    deviceId: string,
    metric: string,
    timeRange: { start: string; end: string },
  ): Promise<any[]> {
    if (!this.influxConnected) {
      this.logger.warn('InfluxDB connection not available');
      return [];
    }

    try {
      const query = `
        SELECT *
        FROM device_metrics
        WHERE deviceId = ${Influx.escape.stringLit(deviceId)}
          AND metric = ${Influx.escape.stringLit(metric)}
          AND time >= ${Influx.escape.stringLit(timeRange.start)}
          AND time <= ${Influx.escape.stringLit(timeRange.end)}
      `;

      return await this.influx.query(query);
    } catch (error) {
      this.logger.error(`Error querying telemetry data: ${error.message}`);
      return [];
    }
  }

  async getLatestTelemetry(deviceId: string): Promise<any[]> {
    if (!this.influxConnected) {
      this.logger.warn('InfluxDB connection not available');
      return [];
    }

    try {
      const query = `
        SELECT LAST(*), metric, deviceId
        FROM device_metrics
        WHERE deviceId = ${Influx.escape.stringLit(deviceId)}
        GROUP BY metric
      `;

      return await this.influx.query(query);
    } catch (error) {
      this.logger.error(`Error querying latest telemetry: ${error.message}`);
      throw error;
    }
  }
}
