import 'reflect-metadata'
import * as bcrypt from 'bcryptjs'
import dataSource from './data-source'
import { User } from './users/user.entity'
import { RestaurantTable } from './tables/table.entity'
import { Reservation } from './reservations/reservation.entity'
import { WaitlistEntry } from './waitlist/waitlist.entity'
import { ActivityLog } from './activity/activity.entity'
import { RestaurantSettings } from './settings/settings.entity'

async function seed() {
  await dataSource.initialize()

  const users = dataSource.getRepository(User)
  const tables = dataSource.getRepository(RestaurantTable)
  const reservations = dataSource.getRepository(Reservation)
  const waitlist = dataSource.getRepository(WaitlistEntry)
  const activity = dataSource.getRepository(ActivityLog)
  const settings = dataSource.getRepository(RestaurantSettings)

  await dataSource.query(
    'TRUNCATE TABLE "reservations", "waitlist", "activity_logs", "tables", "users", "restaurant_settings" RESTART IDENTITY CASCADE',
  )

  await settings.save(
    settings.create({
      name: 'Khasbagh Hotel',
      diningMinutes: 60,
      cleaningBufferMinutes: 0,
      openTime: '11:00',
      closeTime: '22:00',
    }),
  )

  await users.save([
    users.create({
      email: 'admin@seatflow.local',
      name: 'Alex Admin',
      role: 'admin',
      phone: '+919876543210',
      passwordHash: await bcrypt.hash('password123', 10),
    }),
    users.create({
      email: 'staff@seatflow.local',
      name: 'Sam Staff',
      role: 'staff',
      phone: '+919876543211',
      passwordHash: await bcrypt.hash('password123', 10),
    }),
    users.create({
      email: null,
      name: 'Demo Customer',
      role: 'customer',
      phone: '+919999999999',
      passwordHash: null,
    }),
  ])

  const tableRows = await tables.save([
    tables.create({ name: 'T1', capacity: 2, x: 10, y: 14, shape: 'round', status: 'occupied', zone: 'window' }),
    tables.create({ name: 'T2', capacity: 2, x: 24, y: 14, shape: 'round', status: 'available', zone: 'window' }),
    tables.create({ name: 'T3', capacity: 2, x: 38, y: 14, shape: 'round', status: 'reserved', zone: 'quiet' }),
    tables.create({ name: 'T4', capacity: 4, x: 58, y: 12, shape: 'square', status: 'available', zone: 'booth' }),
    tables.create({ name: 'T5', capacity: 4, x: 76, y: 12, shape: 'square', status: 'occupied', zone: 'booth' }),
    tables.create({ name: 'T6', capacity: 4, x: 12, y: 42, shape: 'square', status: 'cleaning', zone: 'any' }),
    tables.create({ name: 'T7', capacity: 4, x: 30, y: 42, shape: 'square', status: 'available', zone: 'patio' }),
    tables.create({ name: 'T8', capacity: 6, x: 52, y: 40, shape: 'rect', status: 'reserved', zone: 'any' }),
    tables.create({ name: 'T9', capacity: 6, x: 74, y: 40, shape: 'rect', status: 'available', zone: 'window' }),
    tables.create({ name: 'T10', capacity: 8, x: 34, y: 70, shape: 'rect', status: 'available', zone: 'any' }),
    tables.create({ name: 'T11', capacity: 2, x: 58, y: 72, shape: 'round', status: 'available', zone: 'patio' }),
    tables.create({ name: 'T12', capacity: 4, x: 78, y: 70, shape: 'square', status: 'reserved', zone: 'quiet' }),
  ])

  const byName = Object.fromEntries(tableRows.map((t) => [t.name, t]))
  const today = new Date().toISOString().slice(0, 10)
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

  await reservations.save([
    reservations.create({
      code: 'SF-DEMO0001',
      customerName: 'Aisha Patel',
      phone: '+1 415-555-0142',
      date: today,
      time: '18:00',
      guests: 2,
      status: 'seated',
      tableId: byName.T1.id,
      notes: 'Window seat preferred',
      preference: 'window',
      source: 'staff',
    }),
    reservations.create({
      code: 'SF-DEMO0002',
      customerName: 'Marcus Chen',
      phone: '+1 628-555-0198',
      date: today,
      time: '19:00',
      guests: 2,
      status: 'confirmed',
      tableId: byName.T3.id,
      preference: 'quiet',
      source: 'customer',
    }),
    reservations.create({
      code: 'SF-DEMO0003',
      customerName: 'Elena Rossi',
      phone: '+1 510-555-0177',
      date: today,
      time: '18:30',
      guests: 4,
      status: 'seated',
      tableId: byName.T5.id,
      notes: 'Anniversary',
      preference: 'booth',
      source: 'staff',
    }),
    reservations.create({
      code: 'SF-DEMO0004',
      customerName: 'Jordan Blake',
      phone: '+1 925-555-0133',
      date: today,
      time: '19:30',
      guests: 6,
      status: 'confirmed',
      tableId: byName.T8.id,
      notes: 'Birthday cake',
      preference: 'any',
      source: 'customer',
    }),
    reservations.create({
      code: 'SF-DEMO0005',
      customerName: 'Sofia Alvarez',
      phone: '+1 650-555-0111',
      date: today,
      time: '20:00',
      guests: 4,
      status: 'confirmed',
      tableId: byName.T12.id,
      preference: 'quiet',
      source: 'staff',
    }),
    reservations.create({
      code: 'SF-DEMO0006',
      customerName: 'Noah Kim',
      phone: '+1 408-555-0166',
      date: tomorrow,
      time: '12:30',
      guests: 3,
      status: 'confirmed',
      tableId: byName.T4.id,
      preference: 'booth',
      source: 'customer',
    }),
  ])

  await waitlist.save([
    waitlist.create({
      customerName: 'Leo Martinez',
      phone: '+1 415-555-0201',
      guests: 2,
      quotedMinutes: 15,
      notes: 'Walk-in',
      status: 'waiting',
    }),
    waitlist.create({
      customerName: 'Hannah Lee',
      phone: '+1 510-555-0202',
      guests: 4,
      quotedMinutes: 25,
      status: 'waiting',
    }),
    waitlist.create({
      customerName: 'Omar Haddad',
      phone: '+1 650-555-0203',
      guests: 3,
      quotedMinutes: 20,
      notes: 'High chair needed',
      status: 'waiting',
    }),
  ])

  await activity.save([
    activity.create({ message: 'Aisha Patel checked in at T1', type: 'success' }),
    activity.create({ message: 'Elena Rossi seated at T5', type: 'success' }),
    activity.create({ message: 'Leo Martinez joined waitlist', type: 'info' }),
    activity.create({ message: 'T6 marked cleaning after lunch service', type: 'warning' }),
  ])

  console.log('Seed complete')
  console.log('Admin: admin@seatflow.local / password123')
  console.log('Staff: staff@seatflow.local / password123')
  console.log('Customer phone OTP: +919999999999 / OTP 1234')
  await dataSource.destroy()
}

seed().catch((err) => {
  console.error(err)
  process.exit(1)
})
