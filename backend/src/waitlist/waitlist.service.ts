import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { allocateTable } from '../common/allocation'
import { ReservationsService } from '../reservations/reservations.service'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import { Reservation } from '../reservations/reservation.entity'
import { assertValidPhone } from '../common/phone'
import { CreateWaitlistDto } from './dto/create-waitlist.dto'
import { WaitlistEntry } from './waitlist.entity'

@Injectable()
export class WaitlistService {
  constructor(
    @InjectRepository(WaitlistEntry) private readonly waitlist: Repository<WaitlistEntry>,
    @InjectRepository(RestaurantTable) private readonly tables: Repository<RestaurantTable>,
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
    @InjectRepository(RestaurantSettings) private readonly settings: Repository<RestaurantSettings>,
    @InjectRepository(ActivityLog) private readonly activity: Repository<ActivityLog>,
    private readonly reservationsService: ReservationsService,
  ) {}

  findAll() {
    return this.waitlist.find({ order: { joinedAt: 'ASC' } })
  }

  async create(dto: CreateWaitlistDto, userId?: string) {
    const entry = this.waitlist.create({
      customerName: dto.customerName.trim(),
      phone: dto.phone?.trim() ? assertValidPhone(dto.phone) : '',
      guests: dto.guests,
      quotedMinutes: dto.quotedMinutes || 20,
      notes: dto.notes?.trim() || '',
      status: 'waiting',
    })
    await this.waitlist.save(entry)
    await this.activity.save(
      this.activity.create({
        message: `${entry.customerName} added to waitlist`,
        type: 'info',
        userId: userId || null,
      }),
    )
    return entry
  }

  async assign(id: string, userId?: string) {
    const entry = await this.waitlist.findOne({ where: { id } })
    if (!entry) throw new NotFoundException('Waitlist entry not found')
    if (entry.status !== 'waiting') throw new BadRequestException('Guest is not waiting')

    const settings = (await this.settings.find({ take: 1 }))[0]
    const hold = (settings?.diningMinutes || 60) + (settings?.cleaningBufferMinutes || 0)
    const now = new Date()
    const date = now.toISOString().slice(0, 10)
    const time = now.toTimeString().slice(0, 5)
    const tables = await this.tables.find()
    const reservations = await this.reservations.find()
    const alloc = allocateTable(tables, reservations, entry.guests, date, time, hold)
    if (!alloc.ok || !alloc.table) throw new BadRequestException(alloc.reason)

    const reservation = await this.reservationsService.create(
      {
        customerName: entry.customerName,
        phone: entry.phone || '0000000000',
        date,
        time,
        guests: entry.guests,
        notes: entry.notes || 'Walk-in from waitlist',
        tableId: alloc.table.id,
        status: 'seated',
        source: 'staff',
      },
      userId,
    )

    entry.status = 'seated'
    entry.tableId = alloc.table.id
    await this.waitlist.save(entry)

    const table = await this.tables.findOne({ where: { id: alloc.table.id } })
    if (table) {
      table.status = 'occupied'
      await this.tables.save(table)
    }

    await this.activity.save(
      this.activity.create({
        message: `Seated ${entry.customerName} at ${alloc.table.name} from waitlist`,
        type: 'success',
        userId: userId || null,
      }),
    )

    return { entry, reservation }
  }

  async remove(id: string, userId?: string) {
    const entry = await this.waitlist.findOne({ where: { id } })
    if (!entry) throw new NotFoundException('Waitlist entry not found')
    await this.waitlist.remove(entry)
    await this.activity.save(
      this.activity.create({
        message: 'Removed guest from waitlist',
        type: 'warning',
        userId: userId || null,
      }),
    )
    return { ok: true }
  }
}
