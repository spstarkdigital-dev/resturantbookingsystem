import { MigrationInterface, QueryRunner } from 'typeorm'

export class KhasbaghHotelName1733950000000 implements MigrationInterface {
  name = 'KhasbaghHotelName1733950000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "restaurant_settings" SET "name" = 'Khasbagh Hotel'`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "name" SET DEFAULT 'Khasbagh Hotel'`,
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "restaurant_settings" SET "name" = 'SeatFlow Restaurant'`,
    )
    await queryRunner.query(
      `ALTER TABLE "restaurant_settings" ALTER COLUMN "name" SET DEFAULT 'SeatFlow Restaurant'`,
    )
  }
}
