import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { ActivityService } from './activity.service'

@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private readonly activity: ActivityService) {}

  @Get()
  recent(@Query('limit') limit?: string) {
    return this.activity.recent(limit ? Number(limit) : 40)
  }
}
