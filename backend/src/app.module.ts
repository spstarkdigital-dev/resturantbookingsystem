import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ActivityModule } from './activity/activity.module'
import { ActivityLog } from './activity/activity.entity'
import { AuthModule } from './auth/auth.module'
import { ReservationsModule } from './reservations/reservations.module'
import { Reservation } from './reservations/reservation.entity'
import { SettingsModule } from './settings/settings.module'
import { RestaurantSettings } from './settings/settings.entity'
import { StateModule } from './state/state.module'
import { TablesModule } from './tables/tables.module'
import { RestaurantTable } from './tables/table.entity'
import { User } from './users/user.entity'
import { WaitlistModule } from './waitlist/waitlist.module'
import { WaitlistEntry } from './waitlist/waitlist.entity'
import { HealthController } from './health.controller'
import { AnalyticsModule } from './analytics/analytics.module'

@Module({
  controllers: [HealthController],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.get<string>('DB_HOST', 'localhost'),
        port: Number(config.get<string>('DB_PORT', '5432')),
        username: config.get<string>('DB_USER', 'seatflow'),
        password: config.get<string>('DB_PASSWORD', 'seatflow'),
        database: config.get<string>('DB_NAME', 'seatflow'),
        entities: [
          User,
          RestaurantTable,
          Reservation,
          WaitlistEntry,
          ActivityLog,
          RestaurantSettings,
        ],
        synchronize: false,
      }),
    }),
    AuthModule,
    TablesModule,
    ReservationsModule,
    WaitlistModule,
    ActivityModule,
    SettingsModule,
    StateModule,
    AnalyticsModule,
  ],
})
export class AppModule {}
