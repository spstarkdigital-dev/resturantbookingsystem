import { Body, Controller, Delete, Get, Param, Post, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { CreateWaitlistDto } from './dto/create-waitlist.dto'
import { WaitlistService } from './waitlist.service'

@Controller('waitlist')
@UseGuards(JwtAuthGuard)
export class WaitlistController {
  constructor(private readonly waitlist: WaitlistService) {}

  @Get()
  findAll() {
    return this.waitlist.findAll()
  }

  @Post()
  create(@Body() dto: CreateWaitlistDto, @Req() req: { user: { id: string } }) {
    return this.waitlist.create(dto, req.user.id)
  }

  @Post(':id/assign')
  assign(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    return this.waitlist.assign(id, req.user.id)
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: { user: { id: string } }) {
    return this.waitlist.remove(id, req.user.id)
  }
}
