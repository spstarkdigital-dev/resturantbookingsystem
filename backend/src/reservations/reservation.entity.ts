import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { RestaurantTable } from '../tables/table.entity'
import type { SeatingZone } from '../tables/table.entity'

export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'seated'
  | 'completed'
  | 'cancelled'
  | 'no_show'

export type BookingSource = 'staff' | 'customer'

@Entity('reservations')
export class Reservation {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Index({ unique: true })
  @Column()
  code!: string

  @Column()
  customerName!: string

  @Column()
  phone!: string

  @Index()
  @Column({ type: 'date' })
  date!: string

  @Column({ type: 'varchar', length: 5 })
  time!: string

  @Column({ type: 'int' })
  guests!: number

  @Column({ type: 'varchar', default: 'confirmed' })
  status!: ReservationStatus

  @Column({ type: 'uuid', nullable: true })
  tableId!: string | null

  @ManyToOne(() => RestaurantTable, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'tableId' })
  table?: RestaurantTable | null

  @Column({ type: 'text', default: '' })
  notes!: string

  @Column({ type: 'varchar', default: 'any' })
  preference!: SeatingZone

  @Column({ type: 'varchar', default: 'staff' })
  source!: BookingSource

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
