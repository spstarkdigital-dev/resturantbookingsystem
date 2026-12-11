import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

@Entity('restaurant_settings')
export class RestaurantSettings {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ default: 'Khasbagh Hotel' })
  name!: string

  @Column({ type: 'int', default: 90 })
  diningMinutes!: number

  @Column({ type: 'int', default: 15 })
  cleaningBufferMinutes!: number

  @Column({ type: 'varchar', default: '11:00' })
  openTime!: string

  @Column({ type: 'varchar', default: '22:00' })
  closeTime!: string

  @UpdateDateColumn()
  updatedAt!: Date
}
