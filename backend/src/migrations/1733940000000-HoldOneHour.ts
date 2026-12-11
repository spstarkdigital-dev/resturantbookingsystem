import { MigrationInterface, QueryRunner } from 'typeorm'

export class HoldOneHour1733940000000 implements MigrationInterface {
  name = 'HoldOneHour1733940000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "restaurant_settings" SET "diningMinutes" = 60, "cleaningBufferMinutes" = 0`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "diningMinutes" SET DEFAULT 60`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "cleaningBufferMinutes" SET DEFAULT 0`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "restaurant_settings" SET "diningMinutes" = 90, "cleaningBufferMinutes" = 15`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "diningMinutes" SET DEFAULT 90`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "cleaningBufferMinutes" SET DEFAULT 15`,
    )
  }
}
