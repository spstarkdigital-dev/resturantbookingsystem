import { Column, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm'

export type TableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning'
export type TableShape = 'round' | 'square' | 'rect'
export type SeatingZone = 'any' | 'window' | 'booth' | 'patio' | 'quiet'

@Entity('tables')
export class RestaurantTable {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column()
  name!: string

  @Column({ type: 'int' })
  capacity!: number

  @Column({ type: 'float', default: 0 })
  x!: number

  @Column({ type: 'float', default: 0 })
  y!: number

  @Column({ type: 'varchar', default: 'square' })
  shape!: TableShape

  @Column({ type: 'varchar', default: 'available' })
  status!: TableStatus

  @Column({ type: 'varchar', default: 'any' })
  zone!: SeatingZone

  @UpdateDateColumn()
  updatedAt!: Date
}
