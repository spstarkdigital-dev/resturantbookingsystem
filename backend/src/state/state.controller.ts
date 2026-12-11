import { Controller, Get, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import type { UserRole } from '../users/user.entity'
import { StateService } from './state.service'

@Controller('state')
export class StateController {
  constructor(private readonly state: StateService) {}

  /** Polling sync for authenticated clients (staff/admin/customer) */
  @UseGuards(JwtAuthGuard)
  @Get()
  snapshot(@Req() req: { user: { role: UserRole } }) {
    return this.state.snapshot(req.user.role)
  }
}
