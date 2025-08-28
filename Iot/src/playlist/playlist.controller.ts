import { Controller, Get, Post, Body, Param, Patch, Delete, UseGuards, Logger } from '@nestjs/common';
import { PlaylistService } from './playlist.service';
import { CreatePlaylistDto } from './dto/create-playlist.dto';
import { UpdatePlaylistDto } from './dto/update-playlist.dto';
import { Playlist } from './schemas/playlist.schema';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('playlists')
@UseGuards(JwtAuthGuard)
export class PlaylistController {
  private readonly logger = new Logger(PlaylistController.name);

  constructor(private readonly playlistService: PlaylistService) {}

  @Post()
  async create(@Body() createPlaylistDto: CreatePlaylistDto): Promise<Playlist> {
    this.logger.log(`Creating new playlist: ${createPlaylistDto.name}`);
    return this.playlistService.create(createPlaylistDto);
  }

  @Get()
  async findAll(): Promise<Playlist[]> {
    return this.playlistService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id') id: string): Promise<Playlist> {
    return this.playlistService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() updatePlaylistDto: UpdatePlaylistDto,
  ): Promise<Playlist> {
    this.logger.log(`Updating playlist: ${id}`);
    return this.playlistService.update(id, updatePlaylistDto);
  }

  @Delete(':id')
  async remove(@Param('id') id: string): Promise<void> {
    this.logger.log(`Removing playlist: ${id}`);
    return this.playlistService.remove(id);
  }

  @Post(':id/assign/:deviceId')
  async assignToDevice(
    @Param('id') id: string,
    @Param('deviceId') deviceId: string,
  ): Promise<Playlist> {
    this.logger.log(`Assigning playlist ${id} to device ${deviceId}`);
    return this.playlistService.assignToDevice(id, deviceId);
  }

  @Delete(':id/assign/:deviceId')
  async removeFromDevice(
    @Param('id') id: string,
    @Param('deviceId') deviceId: string,
  ): Promise<Playlist> {
    this.logger.log(`Removing playlist ${id} from device ${deviceId}`);
    return this.playlistService.removeFromDevice(id, deviceId);
  }
}
