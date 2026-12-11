import { IsIn } from 'class-validator'
import type { ReservationStatus } from '../reservation.entity'

export class UpdateReservationStatusDto {
  @IsIn(['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show'])
  status!: ReservationStatus
}
