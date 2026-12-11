import { IsEmail, IsIn, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator'
import type { UserRole } from '../../users/user.entity'
import { IsPhone10 } from '../../common/phone.decorator'

export class RegisterDto {
  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string

  @IsString()
  @MinLength(2)
  name!: string

  @IsOptional()
  @IsIn(['admin', 'staff', 'customer'])
  role?: UserRole

  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v != null)
  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone?: string
}

export class CreateUserDto {
  @IsString()
  @MinLength(2)
  name!: string

  @IsIn(['admin', 'staff', 'customer'])
  role!: UserRole

  @IsOptional()
  @IsEmail()
  email?: string

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string

  @IsOptional()
  @ValidateIf((_, v) => v !== '' && v != null)
  @IsString()
  @IsPhone10({ message: 'Phone number must be exactly 10 digits' })
  phone?: string
}
