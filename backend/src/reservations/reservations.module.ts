import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import { User } from '../users/user.entity'
import { Reservation } from './reservation.entity'
import { ReservationsController } from './reservations.controller'
import { ReservationsService } from './reservations.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([Reservation, RestaurantTable, RestaurantSettings, ActivityLog, User]),
  ],
  controllers: [ReservationsController],
  providers: [ReservationsService],
  exports: [ReservationsService],
})
export class ReservationsModule {}
