import { IsIn } from 'class-validator'
import type { TableStatus } from '../table.entity'

export class UpdateTableStatusDto {
  @IsIn(['available', 'reserved', 'occupied', 'cleaning'])
  status!: TableStatus
}
