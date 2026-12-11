import { Body, Controller, Get, Param, Patch, Req, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { UpdateTableStatusDto } from './dto/update-table-status.dto'
import { TablesService } from './tables.service'

@Controller('tables')
export class TablesController {
  constructor(private readonly tables: TablesService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  findAll() {
    return this.tables.findAll()
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateTableStatusDto,
    @Req() req: { user: { id: string } },
  ) {
    return this.tables.updateStatus(id, dto.status, req.user.id)
  }
}
