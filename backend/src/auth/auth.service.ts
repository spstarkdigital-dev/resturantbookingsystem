import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { InjectRepository } from '@nestjs/typeorm'
import * as bcrypt from 'bcryptjs'
import { Repository } from 'typeorm'
import { User, UserRole } from '../users/user.entity'
import { CreateUserDto } from './dto/register.dto'
import { LoginDto } from './dto/login.dto'
import { RequestOtpDto, VerifyOtpDto } from './dto/otp.dto'
import { normalizePhone } from '../common/phone'

/** Fixed OTP for development */
export const DEV_OTP = '1234'

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.users.findOne({ where: { email: dto.email.toLowerCase() } })
    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials')
    }
    return this.tokenResponse(user)
  }

  requestOtp(dto: RequestOtpDto) {
    const phone = normalizePhone(dto.phone)
    const isProd = process.env.NODE_ENV === 'production'
    return {
      ok: true,
      phone,
      message: 'OTP sent to your mobile number',
      // Never expose the OTP in production
      ...(isProd ? {} : { otpHint: DEV_OTP }),
    }
  }

  async verifyOtpLogin(dto: VerifyOtpDto) {
    this.assertOtp(dto.otp)
    const phone = normalizePhone(dto.phone)
    const user = await this.users.findOne({ where: { phone } })
    if (!user) {
      throw new UnauthorizedException('No account found for this number. Please register.')
    }
    return this.tokenResponse(user)
  }

  async registerCustomer(dto: VerifyOtpDto) {
    this.assertOtp(dto.otp)
    if (!dto.name?.trim()) throw new BadRequestException('Name is required')
    const phone = normalizePhone(dto.phone)
    const existing = await this.users.findOne({ where: { phone } })
    if (existing) throw new ConflictException('Account already exists. Please login.')

    const user = this.users.create({
      name: dto.name.trim(),
      phone,
      email: null,
      passwordHash: null,
      role: 'customer',
    })
    await this.users.save(user)
    return this.tokenResponse(user)
  }

  async createUser(dto: CreateUserDto) {
    if (!dto.email && !dto.phone) {
      throw new BadRequestException('Provide email or phone')
    }
    if (dto.email) {
      const existing = await this.users.findOne({ where: { email: dto.email.toLowerCase() } })
      if (existing) throw new ConflictException('Email already registered')
    }
    if (dto.phone) {
      const phone = normalizePhone(dto.phone)
      const existing = await this.users.findOne({ where: { phone } })
      if (existing) throw new ConflictException('Phone already registered')
    }
    if (dto.email && !dto.password) {
      throw new BadRequestException('Password required when email is set')
    }

    const user = this.users.create({
      name: dto.name.trim(),
      role: dto.role,
      email: dto.email ? dto.email.toLowerCase() : null,
      phone: dto.phone ? normalizePhone(dto.phone) : null,
      passwordHash: dto.password ? await bcrypt.hash(dto.password, 10) : null,
    })
    await this.users.save(user)
    const { passwordHash: _, ...safe } = user
    return safe
  }

  async listUsers() {
    const rows = await this.users.find({ order: { createdAt: 'DESC' } })
    return rows.map(({ passwordHash: _, ...safe }) => safe)
  }

  async me(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } })
    if (!user) throw new UnauthorizedException()
    const { passwordHash: _, ...safe } = user
    return safe
  }

  homePathForRole(role: UserRole): string {
    if (role === 'customer') return '/book'
    return '/dashboard'
  }

  private assertOtp(otp: string) {
    if (otp.trim() !== DEV_OTP) {
      throw new UnauthorizedException('Invalid OTP')
    }
  }

  private tokenResponse(user: User) {
    const { passwordHash: _, ...safe } = user
    return {
      accessToken: this.jwt.sign({ sub: user.id, role: user.role }),
      user: safe,
      redirectTo: this.homePathForRole(user.role),
    }
  }
}
