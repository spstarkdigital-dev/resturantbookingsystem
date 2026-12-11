import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator'
import { digitsOnly, PHONE_DIGIT_LENGTH } from './phone'

/** Validates that the value contains exactly 10 digits */
export function IsPhone10(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isPhone10',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false
          const digits = digitsOnly(value)
          const local = digits.length > PHONE_DIGIT_LENGTH ? digits.slice(-PHONE_DIGIT_LENGTH) : digits
          return local.length === PHONE_DIGIT_LENGTH
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be exactly ${PHONE_DIGIT_LENGTH} digits`
        },
      },
    })
  }
}
