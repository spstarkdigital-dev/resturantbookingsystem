import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
  MinLength,
} from 'class-validator'
import { IsPhone10 } from '../../common/phone.decorator'

export class CreateReservationDto {
  @IsString()
  @MinLength(2)
  customerName!: string

  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone!: string

  @IsDateString()
  date!: string

  @Matches(/^\d{2}:\d{2}$/)
  time!: string

  @IsInt()
  @Min(1)
  @Max(20)
  guests!: number

  @IsOptional()
  @IsString()
  notes?: string

  @IsOptional()
  @IsIn(['any', 'window', 'booth', 'patio', 'quiet'])
  preference?: 'any' | 'window' | 'booth' | 'patio' | 'quiet'

  @IsOptional()
  @IsUUID()
  tableId?: string

  @IsOptional()
  @IsIn(['staff', 'customer'])
  source?: 'staff' | 'customer'

  @IsOptional()
  @IsIn(['pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show'])
  status?: 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show'
}
