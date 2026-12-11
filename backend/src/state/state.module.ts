import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { Reservation } from '../reservations/reservation.entity'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import { WaitlistEntry } from '../waitlist/waitlist.entity'
import { StateController } from './state.controller'
import { StateService } from './state.service'

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RestaurantTable,
      Reservation,
      WaitlistEntry,
      ActivityLog,
      RestaurantSettings,
    ]),
  ],
  controllers: [StateController],
  providers: [StateService],
})
export class StateModule {}
