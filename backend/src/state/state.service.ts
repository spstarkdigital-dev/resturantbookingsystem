import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { Reservation } from '../reservations/reservation.entity'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import type { UserRole } from '../users/user.entity'
import { WaitlistEntry } from '../waitlist/waitlist.entity'

@Injectable()
export class StateService {
  constructor(
    @InjectRepository(RestaurantTable) private readonly tables: Repository<RestaurantTable>,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
    @InjectRepository(WaitlistEntry) private readonly waitlist: Repository<WaitlistEntry>,
    @InjectRepository(ActivityLog) private readonly activity: Repository<ActivityLog>,
    @InjectRepository(RestaurantSettings) private readonly settings: Repository<RestaurantSettings>,
  ) {}

  async snapshot(role?: UserRole) {
    const [tables, reservations, waitlist, activity, settingsRows] = await Promise.all([
      this.tables.find({ order: { name: 'ASC' } }),
      this.reservations.find({ relations: ['table'], order: { date: 'ASC', time: 'ASC' } }),
      this.waitlist.find({ order: { joinedAt: 'ASC' } }),
      this.activity.find({ order: { at: 'DESC' }, take: 40 }),
      this.settings.find({ take: 1 }),
    ])

    const today = new Date().toISOString().slice(0, 10)
    const todayRes = reservations.filter((r) => r.date === today)
    const stats = {
      todayTotal: todayRes.filter((r) => r.status !== 'cancelled').length,
      available: tables.filter((t) => t.status === 'available').length,
      occupied: tables.filter((t) => t.status === 'occupied').length,
      reserved: tables.filter((t) => t.status === 'reserved').length,
      cleaning: tables.filter((t) => t.status === 'cleaning').length,
      dining: todayRes.filter((r) => r.status === 'seated').length,
      waiting: waitlist.filter((w) => w.status === 'waiting').length,
      covers: todayRes
        .filter((r) => !['cancelled', 'no_show'].includes(r.status))
        .reduce((s, r) => s + r.guests, 0),
      confirmed: todayRes.filter((r) => r.status === 'confirmed' || r.status === 'pending').length,
      completed: todayRes.filter((r) => r.status === 'completed').length,
      cancelled: todayRes.filter((r) => r.status === 'cancelled').length,
    }

    const isCustomer = role === 'customer'

    return {
      tables,
      // Customers need reservations for table availability; omit guest PII beyond what's needed for conflicts
      reservations: isCustomer
        ? reservations.map((r) => ({
            ...r,
            customerName: r.status === 'cancelled' || r.status === 'completed' ? 'Guest' : 'Reserved',
            phone: '',
            notes: '',
          }))
        : reservations,
      waitlist: isCustomer ? [] : waitlist,
      activity: isCustomer ? [] : activity,
      settings: settingsRows[0] || null,
      stats: isCustomer
        ? {
            todayTotal: stats.todayTotal,
            available: stats.available,
            occupied: stats.occupied,
            reserved: stats.reserved,
            cleaning: stats.cleaning,
            dining: 0,
            waiting: 0,
            covers: 0,
            confirmed: stats.confirmed,
            completed: 0,
            cancelled: 0,
          }
        : stats,
      syncedAt: new Date().toISOString(),
    }
  }
}
