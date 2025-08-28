import { Document } from 'mongoose';

export interface Command {
  commandId: string;
  deviceId: string;
  type: string;
  payload: any;
  status: 'PENDING' | 'DELIVERED' | 'FAILED' | 'COMPLETED';
  sentAt: Date;
  deliveredAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface CommandDocument extends Command, Document {}
