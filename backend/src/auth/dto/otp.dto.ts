import { IsOptional, IsString, MinLength } from 'class-validator'
import { IsPhone10 } from '../../common/phone.decorator'

export class RequestOtpDto {
  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone!: string
}

export class VerifyOtpDto {
  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone!: string

  @IsString()
  @MinLength(4)
  otp!: string

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string
}
