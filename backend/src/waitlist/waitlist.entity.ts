import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

export type WaitlistStatus = 'waiting' | 'notified' | 'seated' | 'left'

@Entity('waitlist')
export class WaitlistEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  customerName!: string

  @Column({ default: '' })
  phone!: string

  @Column({ type: 'int' })
  guests!: number

  @Column({ type: 'varchar', default: 'waiting' })
  status!: WaitlistStatus

  @Column({ type: 'int', default: 20 })
  quotedMinutes!: number

  @Column({ type: 'uuid', nullable: true })
  tableId!: string | null

  @Column({ type: 'text', default: '' })
  notes!: string

  @CreateDateColumn()
  joinedAt!: Date
}
