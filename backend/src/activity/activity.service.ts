import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { ActivityLog } from './activity.entity'

@Injectable()
export class ActivityService {
  constructor(@InjectRepository(ActivityLog) private readonly activity: Repository<ActivityLog>) {}

  recent(limit = 40) {
    return this.activity.find({ order: { at: 'DESC' }, take: limit })
  }
}
