import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export class PlaylistItem {
  @Prop({ required: true })
  id: string;

  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  name: string;

  @Prop()
  url: string;

  @Prop()
  duration: number;

  @Prop({ type: MongooseSchema.Types.Mixed })
  metadata: Record<string, any>;
}

@Schema({ timestamps: true })
export class Playlist {
  @Prop({ required: true })
  name: string;

  @Prop()
  description: string;

  @Prop({ type: [{ type: MongooseSchema.Types.ObjectId, ref: 'Device' }] })
  assignedDevices: string[];

  @Prop({ type: [PlaylistItem] })
  items: PlaylistItem[];

  @Prop()
  version: number;

  @Prop()
  lastUpdated: Date;

  @Prop({ type: MongooseSchema.Types.Mixed })
  settings: Record<string, any>;
}

export type PlaylistDocument = Playlist & Document;
export const PlaylistSchema = SchemaFactory.createForClass(Playlist);

// Add interface with _id property for use in service
export interface IPlaylist extends Playlist {
  _id: string;
}
