import 'reflect-metadata'
import { DataSource } from 'typeorm'
import { config } from 'dotenv'
import { User } from './users/user.entity'
import { RestaurantTable } from './tables/table.entity'
import { Reservation } from './reservations/reservation.entity'
import { WaitlistEntry } from './waitlist/waitlist.entity'
import { ActivityLog } from './activity/activity.entity'
import { RestaurantSettings } from './settings/settings.entity'

config()

export default new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  username: process.env.DB_USER || 'seatflow',
  password: process.env.DB_PASSWORD || 'seatflow',
  database: process.env.DB_NAME || 'seatflow',
  entities: [User, RestaurantTable, Reservation, WaitlistEntry, ActivityLog, RestaurantSettings],
  migrations: ['src/migrations/*.ts'],
  synchronize: false,
})
