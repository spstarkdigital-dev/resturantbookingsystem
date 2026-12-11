import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

@Entity('activity_logs')
export class ActivityLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  message!: string

  @Column({ type: 'varchar', default: 'info' })
  type!: 'info' | 'success' | 'warning'

  @Column({ type: 'uuid', nullable: true })
  userId!: string | null

  @CreateDateColumn()
  at!: Date
}
