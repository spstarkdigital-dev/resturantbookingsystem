import { BadRequestException } from '@nestjs/common'

export const PHONE_DIGIT_LENGTH = 10

export function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, '')
}

/** Normalize to +91XXXXXXXXXX from a 10-digit local number */
export function normalizePhone(phone: string): string {
  const digits = digitsOnly(phone)
  // Allow stored +91 numbers to round-trip: take last 10 digits
  const local = digits.length > PHONE_DIGIT_LENGTH ? digits.slice(-PHONE_DIGIT_LENGTH) : digits
  if (local.length !== PHONE_DIGIT_LENGTH) {
    throw new BadRequestException(`Phone number must be exactly ${PHONE_DIGIT_LENGTH} digits`)
  }
  return `+91${local}`
}

export function assertValidPhone(phone: string): string {
  return normalizePhone(phone)
}
