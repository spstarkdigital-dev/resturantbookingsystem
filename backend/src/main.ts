import { NestFactory } from '@nestjs/core'
import { ValidationPipe, Logger } from '@nestjs/common'
import { AppModule } from './app.module'

async function bootstrap() {
  const logger = new Logger('Bootstrap')
  const isProd = process.env.NODE_ENV === 'production'
  const jwtSecret = process.env.JWT_SECRET

  if (isProd && (!jwtSecret || jwtSecret === 'seatflow-dev-secret' || jwtSecret === 'change-me-in-production-seatflow')) {
    throw new Error('JWT_SECRET must be set to a strong unique value in production')
  }
  if (!jwtSecret) {
    logger.warn('JWT_SECRET is not set — using insecure development default')
  }

  const app = await NestFactory.create(AppModule)
  app.setGlobalPrefix('api/v1')

  const origins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)

  app.enableCors({
    origin: origins.length ? origins : isProd ? false : true,
    credentials: true,
  })

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  )

  const port = process.env.PORT || 3000
  await app.listen(port)
  logger.log(`SeatFlow API http://localhost:${port}/api/v1`)
}

bootstrap()
