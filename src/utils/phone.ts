export const PHONE_DIGIT_LENGTH = 10

/** Digits only (strips spaces, dashes, parentheses, +) */
export function digitsOnly(phone: string): string {
  return phone.replace(/\D/g, '')
}

/** Cap input so user cannot type more than 10 digits (uses last 10 if pasting +91…) */
export function limitPhoneInput(value: string): string {
  const digits = digitsOnly(value)
  if (digits.length > PHONE_DIGIT_LENGTH) return digits.slice(-PHONE_DIGIT_LENGTH)
  return digits
}

/** Valid if exactly 10 digits */
export function isValidPhone(phone: string): boolean {
  return digitsOnly(phone).length === PHONE_DIGIT_LENGTH
}

export function phoneValidationMessage(phone: string): string | null {
  const digits = digitsOnly(phone)
  if (!digits) return 'Phone number is required'
  if (digits.length < PHONE_DIGIT_LENGTH) {
    return `Enter a valid ${PHONE_DIGIT_LENGTH}-digit phone number`
  }
  if (digits.length > PHONE_DIGIT_LENGTH) {
    return `Phone number must be exactly ${PHONE_DIGIT_LENGTH} digits`
  }
  return null
}
