import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { ActivityLog } from '../activity/activity.entity'
import { allocateTable, isTableFreeAt, reservationCode } from '../common/allocation'
import { RestaurantSettings } from '../settings/settings.entity'
import { RestaurantTable } from '../tables/table.entity'
import { assertValidPhone, digitsOnly, PHONE_DIGIT_LENGTH } from '../common/phone'
import { User } from '../users/user.entity'
import { CreateReservationDto } from './dto/create-reservation.dto'
import { UpdateReservationDto } from './dto/update-reservation.dto'
import { Reservation, ReservationStatus } from './reservation.entity'

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation) private readonly reservations: Repository<Reservation>,
    @InjectRepository(RestaurantTable) private readonly tables: Repository<RestaurantTable>,
    @InjectRepository(RestaurantSettings) private readonly settings: Repository<RestaurantSettings>,
    @InjectRepository(ActivityLog) private readonly activity: Repository<ActivityLog>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  private async getSettings() {
    const rows = await this.settings.find({ take: 1 })
    return (
      rows[0] || {
        diningMinutes: 60,
        cleaningBufferMinutes: 0,
        openTime: '11:00',
        closeTime: '22:00',
      }
    )
  }

  private async holdMinutes() {
    const row = await this.getSettings()
    return (row.diningMinutes || 60) + (row.cleaningBufferMinutes || 0)
  }

  private toMinutes(time: string) {
    const [h, m] = time.split(':').map(Number)
    return h * 60 + (m || 0)
  }

  private async assertWithinHours(time: string) {
    const { openTime, closeTime } = await this.getSettings()
    const t = this.toMinutes(time)
    const open = this.toMinutes(openTime || '11:00')
    const close = this.toMinutes(closeTime || '22:00')
    if (t < open || t >= close) {
      throw new BadRequestException(
        `Reservation time must be between ${openTime} and ${closeTime} (restaurant hours)`,
      )
    }
  }

  findAll(query?: { date?: string; status?: string; q?: string }) {
    const qb = this.reservations
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.table', 'table')
      .orderBy('r.date', 'ASC')
      .addOrderBy('r.time', 'ASC')

    if (query?.date) qb.andWhere('r.date = :date', { date: query.date })
    if (query?.status) qb.andWhere('r.status = :status', { status: query.status })
    if (query?.q) {
      qb.andWhere(
        '(LOWER(r.customerName) LIKE :q OR LOWER(r.phone) LIKE :q OR LOWER(r.code) LIKE :q)',
        { q: `%${query.q.toLowerCase()}%` },
      )
    }
    return qb.getMany()
  }

  async findMine(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } })
    if (!user?.phone) return []
    const local = digitsOnly(user.phone).slice(-PHONE_DIGIT_LENGTH)
    if (local.length !== PHONE_DIGIT_LENGTH) return []
    return this.reservations
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.table', 'table')
      .where('r.phone LIKE :suffix OR r.phone = :e164', {
        suffix: `%${local}`,
        e164: `+91${local}`,
      })
      .orderBy('r.date', 'DESC')
      .addOrderBy('r.time', 'DESC')
      .getMany()
  }

  async create(dto: CreateReservationDto, userId?: string) {
    await this.assertWithinHours(dto.time)
    const phone = dto.phone?.trim() ? assertValidPhone(dto.phone) : ''
    const hold = await this.holdMinutes()
    const tables = await this.tables.find()
    const existing = await this.reservations.find()
    const preference = dto.preference || 'any'
    let tableId = dto.tableId || null

    if (tableId) {
      const table = tables.find((t) => t.id === tableId)
      if (!table) throw new NotFoundException('Table not found')
      if (table.capacity < dto.guests) {
        throw new BadRequestException(`${table.name} only seats ${table.capacity}`)
      }
      if (!isTableFreeAt(tableId, dto.date, dto.time, existing, hold)) {
        throw new BadRequestException('Selected table has an overlapping reservation')
      }
    } else {
      const alloc = allocateTable(tables, existing, dto.guests, dto.date, dto.time, hold, preference)
      if (!alloc.ok || !alloc.table) throw new BadRequestException(alloc.reason)
      tableId = alloc.table.id
    }

    const reservation = this.reservations.create({
      code: reservationCode(),
      customerName: dto.customerName.trim(),
      phone,
      date: dto.date,
      time: dto.time,
      guests: dto.guests,
      status: dto.status || 'confirmed',
      tableId,
      notes: dto.notes?.trim() || '',
      preference,
      source: dto.source || 'staff',
    })
    await this.reservations.save(reservation)
    await this.syncTableStatuses()
    await this.activity.save(
      this.activity.create({
        message: `Reservation ${reservation.code} created for ${reservation.customerName}`,
        type: 'success',
        userId: userId || null,
      }),
    )
    return this.reservations.findOne({ where: { id: reservation.id }, relations: ['table'] })
  }

  async update(id: string, dto: UpdateReservationDto, userId?: string) {
    const reservation = await this.reservations.findOne({ where: { id } })
    if (!reservation) throw new NotFoundException('Reservation not found')

    const hold = await this.holdMinutes()
    const tables = await this.tables.find()
    const existing = await this.reservations.find()
    const date = dto.date ?? reservation.date
    const time = dto.time ?? reservation.time
    if (dto.time) await this.assertWithinHours(time)
    const guests = dto.guests ?? reservation.guests
    const preference = dto.preference ?? reservation.preference
    let status = dto.status ?? reservation.status
    let tableId = dto.tableId !== undefined ? dto.tableId || null : reservation.tableId

    if (status === 'cancelled' || status === 'no_show') {
      tableId = null
    } else {
      if (tableId && !isTableFreeAt(tableId, date, time, existing, hold, id)) {
        const alloc = allocateTable(tables, existing, guests, date, time, hold, preference, id)
        if (!alloc.ok || !alloc.table) throw new BadRequestException(alloc.reason)
        tableId = alloc.table.id
      } else if (!tableId) {
        const alloc = allocateTable(tables, existing, guests, date, time, hold, preference, id)
        if (!alloc.ok || !alloc.table) throw new BadRequestException(alloc.reason)
        tableId = alloc.table.id
      }
    }

    Object.assign(reservation, {
      customerName: dto.customerName?.trim() ?? reservation.customerName,
      phone: dto.phone !== undefined ? assertValidPhone(dto.phone) : reservation.phone,
      date,
      time,
      guests,
      notes: dto.notes !== undefined ? dto.notes.trim() : reservation.notes,
      preference,
      status,
      tableId,
      source: dto.source ?? reservation.source,
    })
    await this.reservations.save(reservation)
    await this.syncTableStatuses()
    await this.activity.save(
      this.activity.create({
        message: `Reservation ${reservation.code} updated`,
        type: 'info',
        userId: userId || null,
      }),
    )
    return this.reservations.findOne({ where: { id }, relations: ['table'] })
  }

  async setStatus(id: string, status: ReservationStatus, userId?: string) {
    const reservation = await this.reservations.findOne({ where: { id } })
    if (!reservation) throw new NotFoundException('Reservation not found')

    const previousTableId = reservation.tableId
    reservation.status = status
    if (status === 'cancelled' || status === 'no_show') reservation.tableId = null
    await this.reservations.save(reservation)

    if (previousTableId) {
      const table = await this.tables.findOne({ where: { id: previousTableId } })
      if (table) {
        if (status === 'seated') table.status = 'occupied'
        else if (status === 'completed') table.status = 'cleaning'
        else if (status === 'cancelled' || status === 'no_show') {
          if (table.status === 'reserved' || table.status === 'occupied') table.status = 'available'
        }
        await this.tables.save(table)
      }
    }

    await this.syncTableStatuses()
    await this.activity.save(
      this.activity.create({
        message: `Reservation ${reservation.code} marked ${status.replace('_', ' ')}`,
        type: status === 'cancelled' ? 'warning' : 'success',
        userId: userId || null,
      }),
    )
    return this.reservations.findOne({ where: { id }, relations: ['table'] })
  }

  /** Sync reserved/occupied from today's holding reservations; preserve cleaning. */
  async syncTableStatuses() {
    const today = new Date().toISOString().slice(0, 10)
    const tables = await this.tables.find()
    const reservations = await this.reservations.find()
    const seated = new Set(
      reservations
        .filter((r) => r.status === 'seated' && r.date === today && r.tableId)
        .map((r) => r.tableId as string),
    )
    const reserved = new Set(
      reservations
        .filter(
          (r) =>
            (r.status === 'confirmed' || r.status === 'pending') && r.date === today && r.tableId,
        )
        .map((r) => r.tableId as string),
    )

    for (const t of tables) {
      if (t.status === 'cleaning') continue
      if (seated.has(t.id)) t.status = 'occupied'
      else if (reserved.has(t.id)) t.status = 'reserved'
      else if (t.status === 'occupied' || t.status === 'reserved') t.status = 'available'
    }
    await this.tables.save(tables)
  }
}
