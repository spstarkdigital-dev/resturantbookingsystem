import { Controller, Get, Header, Query, Res, UseGuards } from '@nestjs/common'
import { Response } from 'express'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { Roles } from '../auth/roles.decorator'
import { RolesGuard } from '../auth/roles.guard'
import { AnalyticsService } from './analytics.service'

@Controller('analytics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('bookings')
  bookings(
    @Query('range') range?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.analytics.summarize({ range, from, to })
  }

  @Get('bookings/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async export(
    @Query('range') range?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Res() res?: Response,
  ) {
    const { filename, csv } = await this.analytics.exportCsv({ range, from, to })
    res!.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res!.send(csv)
  }
}
