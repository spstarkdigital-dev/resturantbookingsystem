import { IsInt, IsOptional, IsString, Matches, Max, Min } from 'class-validator'

export class UpdateSettingsDto {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsInt()
  @Min(30)
  @Max(240)
  diningMinutes?: number

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(60)
  cleaningBufferMinutes?: number

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  openTime?: string

  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  closeTime?: string
}
