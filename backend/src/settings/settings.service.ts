import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { RestaurantSettings } from './settings.entity'

@Injectable()
export class SettingsService {
  constructor(
    @InjectRepository(RestaurantSettings) private readonly settings: Repository<RestaurantSettings>,
  ) {}

  async get() {
    const rows = await this.settings.find({ take: 1 })
    if (rows[0]) return rows[0]
    const created = this.settings.create({})
    return this.settings.save(created)
  }

  async update(partial: Partial<RestaurantSettings>) {
    const current = await this.get()
    Object.assign(current, partial)
    return this.settings.save(current)
  }
}
