import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { RestaurantTable } from './table.entity'
import { TablesController } from './tables.controller'
import { TablesService } from './tables.service'

@Module({
  imports: [TypeOrmModule.forFeature([RestaurantTable, ActivityLog])],
  controllers: [TablesController],
  providers: [TablesService],
  exports: [TablesService],
})
export class TablesModule {}
