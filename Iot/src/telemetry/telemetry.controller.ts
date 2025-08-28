import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { TelemetryService } from './telemetry.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('telemetry')
@UseGuards(JwtAuthGuard)
export class TelemetryController {
  constructor(private readonly telemetryService: TelemetryService) {}

  @Get(':deviceId')
  async getLatestTelemetry(@Param('deviceId') deviceId: string) {
    return this.telemetryService.getLatestTelemetry(deviceId);
  }

  @Get(':deviceId/:metric')
  async getMetricData(
    @Param('deviceId') deviceId: string,
    @Param('metric') metric: string,
    @Query('start') start: string,
    @Query('end') end: string,
  ) {
    const timeRange = {
      start: start || '-1h',
      end: end || 'now()',
    };

    return this.telemetryService.getDeviceTelemetry(deviceId, metric, timeRange);
  }
}
