
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Activity } from './entities/activity.entity';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

@Injectable()
export class ActivitiesService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepository: Repository<Activity>,
  ) {}

  // Créer une activité
  async create(
    createActivityDto: CreateActivityDto,
  ): Promise<Activity> {
    const activity = this.activityRepository.create(
      createActivityDto,
    );

    return this.activityRepository.save(activity);
  }

  // Récupérer toutes les activités
  async findAll(): Promise<Activity[]> {
    return this.activityRepository.find({
      relations: ['user'],
      order: {
        dateCreation: 'DESC',
      },
    });
  }

  // Récupérer une activité par son identifiant
  async findOne(id: string): Promise<Activity> {
    const activity = await this.activityRepository.findOne({
      where: { id },
      relations: ['user'],
    });

    if (!activity) {
      throw new NotFoundException(
    `Activité avec ID ${id} introuvable.`,
      );
    }

    return activity;
  }

  // Récupérer les activités d'un utilisateur
  async findByUserId(userId: string): Promise<Activity[]> {
    return this.activityRepository.find({
      where: {
        user: { id: userId },
      },
      relations: ['user'],
      order: {
        dateCreation: 'DESC',
      },
    });
  }

  // Modifier une activité
  async update(
    id: string,
    updateActivityDto: UpdateActivityDto,
  ): Promise<Activity> {
    const activity = await this.findOne(id);

    const updatedActivity = this.activityRepository.merge(
      activity,
      updateActivityDto,
    );

    return this.activityRepository.save(updatedActivity);
  }

  // Supprimer une activité
  async remove(id: string): Promise<void> {
    const activity = await this.findOne(id);

    await this.activityRepository.remove(activity);
  }
}
