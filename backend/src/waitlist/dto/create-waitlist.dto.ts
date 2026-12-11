import { IsInt, IsOptional, IsString, Max, Min, MinLength, ValidateIf } from 'class-validator'
import { IsPhone10 } from '../../common/phone.decorator'

export class CreateWaitlistDto {
  @IsString()
  @MinLength(2)
  customerName!: string

  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v != null)
  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone?: string

  @IsInt()
  @Min(1)
  @Max(20)
  guests!: number

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(120)
  quotedMinutes?: number

  @IsOptional()
  @IsString()
  notes?: string
}
