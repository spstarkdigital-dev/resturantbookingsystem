import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { RestaurantTable, TableStatus } from './table.entity'

@Injectable()
export class TablesService {
  constructor(
    @InjectRepository(RestaurantTable) private readonly tables: Repository<RestaurantTable>,
    @InjectRepository(ActivityLog) private readonly activity: Repository<ActivityLog>,
  ) {}

  findAll() {
    return this.tables.find({ order: { name: 'ASC' } })
  }

  async updateStatus(id: string, status: TableStatus, userId?: string) {
    const table = await this.tables.findOne({ where: { id } })
    if (!table) throw new NotFoundException('Table not found')
    table.status = status
    await this.tables.save(table)
    await this.activity.save(
      this.activity.create({
        message: `${table.name} set to ${status}`,
        type: 'info',
        userId: userId || null,
      }),
    )
    return table
  }
}
