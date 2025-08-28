import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export enum DeviceStatus {
  ONLINE = 'online',
  OFFLINE = 'offline',
  PROVISIONING = 'provisioning',
  MAINTENANCE = 'maintenance',
}

export enum DeviceType {
  DISPLAY = 'display',
  SENSOR = 'sensor',
  CONTROLLER = 'controller',
  OTHER = 'other',
}

@Schema({ timestamps: true })
export class Device {
  @Prop({ required: true, unique: true })
  deviceId: string;
  
  @Prop({ required: true })
  name: string;
  
  @Prop({ type: String, enum: DeviceType, default: DeviceType.OTHER })
  type: DeviceType;
  
  @Prop({ type: String, enum: DeviceStatus, default: DeviceStatus.OFFLINE })
  status: DeviceStatus;
  
  @Prop()
  model: string;
  
  @Prop()
  firmwareVersion: string;
  
  @Prop()
  ipAddress: string;
  
  @Prop()
  macAddress: string;
  
  @Prop({ type: Object })
  capabilities: Record<string, any>;
  
  @Prop()
  lastHeartbeat: Date;
  
  @Prop({ type: MongooseSchema.Types.Mixed })
  config: Record<string, any>;
  
  @Prop()
  authToken: string;
  
  @Prop({ type: MongooseSchema.Types.Mixed })
  metadata: Record<string, any>;
}

export type DeviceDocument = Device & Document;
export const DeviceSchema = SchemaFactory.createForClass(Device);
