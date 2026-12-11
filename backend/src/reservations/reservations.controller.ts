import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { Roles } from '../auth/roles.decorator'
import { RolesGuard } from '../auth/roles.guard'
import { CreateReservationDto } from './dto/create-reservation.dto'
import { UpdateReservationDto } from './dto/update-reservation.dto'
import { UpdateReservationStatusDto } from './dto/update-status.dto'
import { ReservationsService } from './reservations.service'

@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'staff')
  @Get()
  findAll(
    @Query('date') date?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
  ) {
    return this.reservations.findAll({ date, status, q })
  }

  @UseGuards(JwtAuthGuard)
  @Get('mine')
  findMine(@Req() req: { user: { id: string } }) {
    return this.reservations.findMine(req.user.id)
  }

  /** Authenticated booking (customers + staff) */
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@Body() dto: CreateReservationDto, @Req() req: { user: { id: string } }) {
    return this.reservations.create(
      { ...dto, source: dto.source || (req.user ? 'customer' : 'staff') },
      req.user.id,
    )
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'staff')
  @Post('staff')
  createStaff(@Body() dto: CreateReservationDto, @Req() req: { user: { id: string } }) {
    return this.reservations.create({ ...dto, source: dto.source || 'staff' }, req.user.id)
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'staff')
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateReservationDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.reservations.update(id, dto, req.user.id)
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'staff')
  @Patch(':id/status')
  setStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReservationStatusDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.reservations.setStatus(id, dto.status, req.user.id)
  }
}
