import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Activite } from './entities/activite.entity';

@Injectable()
export class ActivitesService {
  constructor(
    @InjectRepository(Activite)
    private readonly repo: Repository<Activite>,
  ) {}

  findAll() {
    return this.repo.find({
      where: { estActive: true },
      select: { id: true, nom: true },
      order: { nom: 'ASC' },
    });
  }
}
