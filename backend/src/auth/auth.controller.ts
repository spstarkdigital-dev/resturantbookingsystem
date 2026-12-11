import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common'
import { AuthService } from './auth.service'
import { LoginDto } from './dto/login.dto'
import { CreateUserDto } from './dto/register.dto'
import { RequestOtpDto, VerifyOtpDto } from './dto/otp.dto'
import { JwtAuthGuard } from './jwt-auth.guard'
import { Roles } from './roles.decorator'
import { RolesGuard } from './roles.guard'
import { assertRateLimit } from '../common/throttle'

function clientKey(req: { ip?: string; headers?: Record<string, string | string[] | undefined> }, route: string) {
  const xf = req.headers?.['x-forwarded-for']
  const forwarded = Array.isArray(xf) ? xf[0] : xf?.split(',')[0]
  const ip = (forwarded || req.ip || 'unknown').trim()
  return `${route}:${ip}`
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> }) {
    assertRateLimit(clientKey(req, 'login'), 20, 60_000)
    return this.auth.login(dto)
  }

  @Post('otp/request')
  requestOtp(
    @Body() dto: RequestOtpDto,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    assertRateLimit(clientKey(req, 'otp-request'), 10, 60_000)
    return this.auth.requestOtp(dto)
  }

  @Post('otp/login')
  otpLogin(
    @Body() dto: VerifyOtpDto,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    assertRateLimit(clientKey(req, 'otp-login'), 20, 60_000)
    return this.auth.verifyOtpLogin(dto)
  }

  @Post('otp/register')
  otpRegister(
    @Body() dto: VerifyOtpDto,
    @Req() req: { ip?: string; headers?: Record<string, string | string[] | undefined> },
  ) {
    assertRateLimit(clientKey(req, 'otp-register'), 10, 60_000)
    return this.auth.registerCustomer(dto)
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@Req() req: { user: { id: string } }) {
    return this.auth.me(req.user.id)
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('users')
  listUsers() {
    return this.auth.listUsers()
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post('users')
  createUser(@Body() dto: CreateUserDto) {
    return this.auth.createUser(dto)
  }
}
