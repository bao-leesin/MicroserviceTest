import { Injectable, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { DevicesService } from '../devices/devices.service';

@Injectable()
export class WebSocketService {
  private readonly logger = new Logger(WebSocketService.name);
  private server: Server;
  private deviceConnections = new Map<string, Socket>();

  constructor(
    private devicesService: DevicesService,
  ) {}

  setServer(server: Server) {
    this.server = server;
  }

  async handleConnection(client: Socket, payload: any) {
    try {
      // Extract device ID from handshake
      const deviceId = client.handshake.auth.deviceId || client.handshake.headers.deviceid;
      
      if (!deviceId) {
        this.logger.warn('WebSocket connection attempted without deviceId');
        client.disconnect();
        return;
      }

      // Validate device ID exists
      const device = await this.devicesService.findOne(deviceId).catch(() => null);
      if (!device) {
        this.logger.warn(`Unknown device ID: ${deviceId}`);
        client.disconnect();
        return;
      }

      this.deviceConnections.set(deviceId, client);
      
      // Update device status to ONLINE
      await this.devicesService.updateStatus(deviceId, 'ONLINE');
      
      this.logger.log(`Device ${deviceId} connected via WebSocket`);
      
      // Join device-specific room
      client.join(`device:${deviceId}`);
      
      // Setup disconnect handler
      client.on('disconnect', async () => {
        this.deviceConnections.delete(deviceId);
        await this.devicesService.updateStatus(deviceId, 'OFFLINE');
        this.logger.log(`Device ${deviceId} disconnected from WebSocket`);
      });
      
    } catch (error) {
      this.logger.error(`Error handling WebSocket connection: ${error.message}`, error.stack);
      client.disconnect();
    }
  }

  sendToDevice(deviceId: string, event: string, data: any) {
    const client = this.deviceConnections.get(deviceId);
    
    if (client && client.connected) {
      client.emit(event, data);
      return true;
    } else if (this.server) {
      // Try to send to device room even if we don't have a direct reference
      this.server.to(`device:${deviceId}`).emit(event, data);
      return true;
    }
    
    return false;
  }

  broadcastToAllDevices(event: string, data: any) {
    if (this.server) {
      this.server.emit(event, data);
      return true;
    }
    return false;
  }

  getConnectedDeviceIds(): string[] {
    return Array.from(this.deviceConnections.keys());
  }

  isDeviceConnected(deviceId: string): boolean {
    const client = this.deviceConnections.get(deviceId);
    return client !== undefined && client.connected;
  }
}
