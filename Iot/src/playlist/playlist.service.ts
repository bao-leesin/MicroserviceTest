import { Injectable, Logger, NotFoundException, OnModuleInit, Inject } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Playlist, PlaylistDocument, IPlaylist } from './schemas/playlist.schema';
import { CreatePlaylistDto } from './dto/create-playlist.dto';
import { UpdatePlaylistDto } from './dto/update-playlist.dto';
import { MqttService } from '../mqtt/mqtt.service';
import { ClientProxy } from '@nestjs/microservices';
import { DevicesService } from '../devices/devices.service';
import { WebSocketService } from '../websocket/websocket.service';

@Injectable()
export class PlaylistService implements OnModuleInit {
  private readonly logger = new Logger(PlaylistService.name);

  constructor(
    @InjectModel(Playlist.name) private playlistModel: Model<PlaylistDocument>,
    private readonly mqttService: MqttService,
    private readonly devicesService: DevicesService,
    private readonly wsService: WebSocketService,
    @Inject('RABBITMQ_CLIENT') private rabbitMqClient: ClientProxy,
  ) {}

  onModuleInit() {
    this.subscribeToPlaylistUpdates();
  }

  private subscribeToPlaylistUpdates() {
    // Subscribe to playlist.updated events from CMS via RabbitMQ
    this.rabbitMqClient.connect();
    
    // Use event pattern instead of direct subscribe
    this.rabbitMqClient
      .emit('playlist.updated', {})
      .subscribe(() => {
        this.logger.log('Subscribed to playlist updates');
      });
  }

  async create(createPlaylistDto: CreatePlaylistDto): Promise<IPlaylist> {
    const newPlaylist = new this.playlistModel({
      ...createPlaylistDto,
      assignedDevices: [],
      version: 1,
      lastUpdated: new Date()
    });
    
    const savedPlaylist = await newPlaylist.save();
    this.logger.log(`New playlist created: ${savedPlaylist._id}`);
    
    return savedPlaylist as unknown as IPlaylist;
  }

  async findAll(): Promise<IPlaylist[]> {
    const playlists = await this.playlistModel.find().exec();
    return playlists as unknown as IPlaylist[];
  }

  async findOne(id: string): Promise<IPlaylist> {
    const playlist = await this.playlistModel.findById(id).exec();
    
    if (!playlist) {
      throw new NotFoundException(`Playlist with ID ${id} not found`);
    }
    
    return playlist as unknown as IPlaylist;
  }

  async update(id: string, updatePlaylistDto: UpdatePlaylistDto): Promise<IPlaylist> {
    const playlist = await this.findOne(id);
    
    const updatedPlaylist = await this.playlistModel.findByIdAndUpdate(
      id,
      {
        ...updatePlaylistDto,
        version: (playlist.version || 0) + 1,
        lastUpdated: new Date()
      },
      { new: true }
    ).exec();
    
    this.logger.log(`Playlist updated: ${id}`);
    
    // Sync updated playlist to assigned devices
    if (updatedPlaylist.assignedDevices && updatedPlaylist.assignedDevices.length > 0) {
      await this.syncPlaylistToDevices(updatedPlaylist as unknown as IPlaylist);
    }
    
    return updatedPlaylist as unknown as IPlaylist;
  }

  async remove(id: string): Promise<void> {
    const playlist = await this.findOne(id);
    
    // If playlist has assigned devices, remove the assignments first
    if (playlist.assignedDevices && playlist.assignedDevices.length > 0) {
      // Notify devices that the playlist is no longer assigned
      await Promise.all(
        playlist.assignedDevices.map(async (deviceId) => {
          await this.removePlaylistFromDevice(deviceId, playlist._id.toString());
        })
      );
    }
    
    await this.playlistModel.findByIdAndDelete(id).exec();
    this.logger.log(`Playlist deleted: ${id}`);
  }

  async assignToDevice(playlistId: string, deviceId: string): Promise<IPlaylist> {
    const playlist = await this.findOne(playlistId);
    
    // Check if already assigned
    if (playlist.assignedDevices && playlist.assignedDevices.includes(deviceId)) {
      return playlist;
    }
    
    // Add device to assignedDevices array
    const updatedPlaylist = await this.playlistModel.findByIdAndUpdate(
      playlistId,
      {
        $addToSet: { assignedDevices: deviceId },
        lastUpdated: new Date()
      },
      { new: true }
    ).exec();
    
    this.logger.log(`Playlist ${playlistId} assigned to device ${deviceId}`);
    
    // Sync the playlist to the device
    await this.syncPlaylistToDevices(updatedPlaylist as unknown as IPlaylist, [deviceId]);
    
    return updatedPlaylist as unknown as IPlaylist;
  }
  
  async removeFromDevice(playlistId: string, deviceId: string): Promise<IPlaylist> {
    const playlist = await this.findOne(playlistId);
    
    // Check if assigned
    if (!playlist.assignedDevices || !playlist.assignedDevices.includes(deviceId)) {
      return playlist;
    }
    
    // Remove device from assignedDevices array
    const updatedPlaylist = await this.playlistModel.findByIdAndUpdate(
      playlistId,
      {
        $pull: { assignedDevices: deviceId },
        lastUpdated: new Date()
      },
      { new: true }
    ).exec();
    
    this.logger.log(`Playlist ${playlistId} removed from device ${deviceId}`);
    
    // Notify the device that the playlist has been removed
    await this.removePlaylistFromDevice(deviceId, playlistId);
    
    return updatedPlaylist as unknown as IPlaylist;
  }

  async getPlaylistsForDevice(deviceId: string): Promise<IPlaylist[]> {
    const playlists = await this.playlistModel.find({ assignedDevices: deviceId }).exec();
    return playlists as unknown as IPlaylist[];
  }

  private async removePlaylistFromDevice(deviceId: string, playlistId: string): Promise<void> {
    try {
      // Notify device via MQTT
      const topic = `device/${deviceId}/playlist/remove`;
      const payload = JSON.stringify({ playlistId });
      
      await this.mqttService.publish(topic, payload);
      this.logger.log(`Sent playlist removal notification to device ${deviceId} for playlist ${playlistId}`);
      
      // Also notify via WebSocket if device is connected
      this.wsService.sendToDevice(deviceId, 'playlist_removed', { playlistId });
    } catch (error) {
      this.logger.error(`Error removing playlist ${playlistId} from device ${deviceId}: ${error.message}`);
    }
  }

  private async syncPlaylistToDevices(playlist: IPlaylist, specificDevices?: string[]): Promise<void> {
    const devicesToSync = specificDevices || playlist.assignedDevices || [];
    
    if (devicesToSync.length === 0) {
      return;
    }
    
    const playlistData = {
      id: playlist._id.toString(),
      name: playlist.name,
      description: playlist.description,
      items: playlist.items,
      version: playlist.version,
      settings: playlist.settings
    };
    
    await Promise.all(devicesToSync.map(async (deviceId) => {
      try {
        // Notify device via MQTT
        const topic = `device/${deviceId}/playlist/update`;
        const payload = JSON.stringify(playlistData);
        
        await this.mqttService.publish(topic, payload);
        this.logger.log(`Synced playlist ${playlist._id} to device ${deviceId}`);
        
        // Also notify via WebSocket if device is connected
        this.wsService.sendToDevice(deviceId, 'playlist_updated', playlistData);
      } catch (error) {
        this.logger.error(`Error syncing playlist ${playlist._id} to device ${deviceId}: ${error.message}`);
      }
    }));
  }
}
