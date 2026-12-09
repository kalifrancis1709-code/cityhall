
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';

import { Contribuable } from './entities/contribuable.entity';
import { CreateContribuableDto } from './dto/create-contribuable.dto';
import { UpdateContribuableDto } from './dto/update-contribuable.dto';

@Injectable()
export class ContribuableService {
  constructor(
    @InjectRepository(Contribuable)
    private readonly contribuableRepository: Repository<Contribuable>,
  ) {}

  // Enregistrer un nouveau contribuable
  async create(
    createContribuableDto: CreateContribuableDto,
  ): Promise<Contribuable> {
    const contribuable = this.contribuableRepository.create({
      ...createContribuableDto,
      code: `CON-${randomUUID().slice(0, 8).toUpperCase()}`,
      statut: 'a_valider',
      creePar: null,
      validePar: null,
      valideLe: null,
      motifRejet: null,
    });

    return this.contribuableRepository.save(contribuable);
  }

  // Récupérer tous les contribuables
  async findAll(): Promise<Contribuable[]> {
    return this.contribuableRepository.find({
      relations: ['zone', 'activite', 'createur'],
      order: { nom: 'ASC' },
    });
  }

  // Récupérer un contribuable par son UUID
  async findOne(id: string): Promise<Contribuable> {
    const contribuable = await this.contribuableRepository.findOne({
      where: { id },
      relations: ['zone', 'activite', 'createur'],
    });

    if (!contribuable) {
      throw new NotFoundException(
        `Contribuable avec l'identifiant ${id} introuvable`,
      );
    }

    return contribuable;
  }

  // Modifier un contribuable
  async update(
    id: string,
    updateContribuableDto: UpdateContribuableDto,
  ): Promise<Contribuable> {
    const contribuable = await this.findOne(id);

    const modification = this.contribuableRepository.merge(
      contribuable,
      updateContribuableDto,
    );

    return this.contribuableRepository.save(modification);
  }

  // Supprimer un contribuable
  async remove(id: string): Promise<void> {
    const contribuable = await this.findOne(id);
    await this.contribuableRepository.remove(contribuable);
  }
}
