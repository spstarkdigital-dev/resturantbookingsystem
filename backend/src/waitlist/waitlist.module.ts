import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { Reservation } from '../reservations/reservation.entity'
import { ReservationsModule } from '../reservations/reservations.module'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import { WaitlistEntry } from './waitlist.entity'
import { WaitlistController } from './waitlist.controller'
import { WaitlistService } from './waitlist.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WaitlistEntry,
      RestaurantTable,
      Reservation,
      RestaurantSettings,
      ActivityLog,
    ]),
    ReservationsModule,
  ],
  controllers: [WaitlistController],
  providers: [WaitlistService],
  exports: [WaitlistService],
})
export class WaitlistModule {}
