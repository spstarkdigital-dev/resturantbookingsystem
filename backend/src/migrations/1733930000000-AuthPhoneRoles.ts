import { MigrationInterface, QueryRunner } from 'typeorm'

export class AuthPhoneRoles1733930000000 implements MigrationInterface {
  name = 'AuthPhoneRoles1733930000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" varchar`)
    await queryRunner.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_users_phone" ON "users" ("phone") WHERE "phone" IS NOT NULL`,
    )
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL`)
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "passwordHash" DROP NOT NULL`)
    await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'customer'`)
    await queryRunner.query(`UPDATE "users" SET role = 'admin' WHERE role IN ('owner','manager')`)
    await queryRunner.query(`UPDATE "users" SET role = 'staff' WHERE role IN ('host','server')`)
    await queryRunner.query(`UPDATE "users" SET role = 'customer' WHERE role = 'guest'`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_phone"`)
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "phone"`)
  }
}
