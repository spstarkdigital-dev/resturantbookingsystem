import { MigrationInterface, QueryRunner } from 'typeorm'

export class InitSchema1733920000000 implements MigrationInterface {
  name = 'InitSchema1733920000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`)

    await queryRunner.query(`
      CREATE TABLE "users" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "email" varchar NOT NULL UNIQUE,
        "passwordHash" varchar NOT NULL,
        "name" varchar NOT NULL,
        "role" varchar NOT NULL DEFAULT 'host',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE TABLE "tables" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL,
        "capacity" int NOT NULL,
        "x" float NOT NULL DEFAULT 0,
        "y" float NOT NULL DEFAULT 0,
        "shape" varchar NOT NULL DEFAULT 'square',
        "status" varchar NOT NULL DEFAULT 'available',
        "zone" varchar NOT NULL DEFAULT 'any',
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE TABLE "reservations" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "code" varchar NOT NULL,
        "customerName" varchar NOT NULL,
        "phone" varchar NOT NULL,
        "date" date NOT NULL,
        "time" varchar(5) NOT NULL,
        "guests" int NOT NULL,
        "status" varchar NOT NULL DEFAULT 'confirmed',
        "tableId" uuid NULL REFERENCES "tables"("id") ON DELETE SET NULL,
        "notes" text NOT NULL DEFAULT '',
        "preference" varchar NOT NULL DEFAULT 'any',
        "source" varchar NOT NULL DEFAULT 'staff',
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_reservations_code" ON "reservations" ("code")`)
    await queryRunner.query(`CREATE INDEX "IDX_reservations_date" ON "reservations" ("date")`)

    await queryRunner.query(`
      CREATE TABLE "waitlist" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "customerName" varchar NOT NULL,
        "phone" varchar NOT NULL DEFAULT '',
        "guests" int NOT NULL,
        "status" varchar NOT NULL DEFAULT 'waiting',
        "quotedMinutes" int NOT NULL DEFAULT 20,
        "tableId" uuid NULL,
        "notes" text NOT NULL DEFAULT '',
        "joinedAt" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE TABLE "activity_logs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "message" varchar NOT NULL,
        "type" varchar NOT NULL DEFAULT 'info',
        "userId" uuid NULL,
        "at" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)

    await queryRunner.query(`
      CREATE TABLE "restaurant_settings" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" varchar NOT NULL DEFAULT 'SeatFlow Restaurant',
        "diningMinutes" int NOT NULL DEFAULT 90,
        "cleaningBufferMinutes" int NOT NULL DEFAULT 15,
        "openTime" varchar NOT NULL DEFAULT '11:00',
        "closeTime" varchar NOT NULL DEFAULT '22:00',
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      )
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "restaurant_settings"`)
    await queryRunner.query(`DROP TABLE IF EXISTS "activity_logs"`)
    await queryRunner.query(`DROP TABLE IF EXISTS "waitlist"`)
    await queryRunner.query(`DROP TABLE IF EXISTS "reservations"`)
    await queryRunner.query(`DROP TABLE IF EXISTS "tables"`)
    await queryRunner.query(`DROP TABLE IF EXISTS "users"`)
  }
}
