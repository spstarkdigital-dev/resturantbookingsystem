import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'

export type UserRole = 'admin' | 'staff' | 'customer'

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string

  @Column({ unique: true, nullable: true, type: 'varchar' })
  email!: string | null

  @Column({ unique: true, nullable: true, type: 'varchar' })
  phone!: string | null

  @Column({ nullable: true, type: 'varchar' })
  passwordHash!: string | null

  @Column()
  name!: string

  @Column({ type: 'varchar', default: 'customer' })
  role!: UserRole

  @CreateDateColumn()
  createdAt!: Date

  @UpdateDateColumn()
  updatedAt!: Date
}
