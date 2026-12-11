import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';

import {
  Contribuable,
  ContribuableStatut,
  ContribuableType,
} from './entities/contribuable.entity';
import { CreateContribuableDto } from './dto/create-contribuable.dto';
import { UpdateContribuableDto } from './dto/update-contribuable.dto';

@Injectable()
export class ContribuableService {
  constructor(
    @InjectRepository(Contribuable)
    private readonly contribuableRepository: Repository<Contribuable>,
  ) {}

  private normaliserTelephone(tel: string): string {
    return tel.replace(/[\s.-]/g, '');
  }

  // Enregistrer un nouveau contribuable
  async create(
    dto: CreateContribuableDto,
    creeParId: string | null = null, // à remplacer par l'utilisateur connecté (JWT)
  ): Promise<Contribuable> {
    if (dto.type === ContribuableType.ENTREPRISE && !dto.responsableNom) {
      throw new BadRequestException(
        'Le nom du responsable est requis pour une entreprise',
      );
    }

    const telephone = this.normaliserTelephone(dto.telephone);

    const existant = await this.contribuableRepository.findOne({
      where: { telephone, nom: dto.nom },
    });
    if (existant) {
      throw new ConflictException(
        `Ce contribuable existe déjà (code ${existant.code})`,
      );
    }

    const contribuable = this.contribuableRepository.create({
      ...dto,
      telephone,
      responsableNom: dto.responsableNom ?? dto.nom, // personne physique : lui-même
      code: `CON-${randomUUID().slice(0, 8).toUpperCase()}`,
      statut: ContribuableStatut.A_VALIDER,
      creePar: creeParId,
      validePar: null,
      valideLe: null,
      motifRejet: null,
    });

    return this.contribuableRepository.save(contribuable);
  }

  // Liste, filtrable par statut (utile pour l'écran du superviseur)
  async findAll(statut?: ContribuableStatut): Promise<Contribuable[]> {
    return this.contribuableRepository.find({
      where: statut ? { statut } : {},
      relations: ['zone', 'activite', 'createur'],
      order: { nom: 'ASC' },
    });
  }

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
  async update(id: string, dto: UpdateContribuableDto): Promise<Contribuable> {
    // Sans relations, pour que zoneId / activiteId soient bien pris en compte
    const contribuable = await this.contribuableRepository.findOneBy({ id });
    if (!contribuable) {
      throw new NotFoundException(
        `Contribuable avec l'identifiant ${id} introuvable`,
      );
    }

    if (dto.telephone) {
      dto.telephone = this.normaliserTelephone(dto.telephone);
    }

    this.contribuableRepository.merge(contribuable, dto);
    await this.contribuableRepository.save(contribuable);
    return this.findOne(id);
  }

  // Validation par le superviseur
  async valider(id: string, superviseurId: string): Promise<Contribuable> {
    const contribuable = await this.findOne(id);
    if (contribuable.statut !== ContribuableStatut.A_VALIDER) {
      throw new BadRequestException('Cette fiche a déjà été traitée');
    }

    contribuable.statut = ContribuableStatut.VALIDE;
    contribuable.validePar = superviseurId;
    contribuable.valideLe = new Date();
    contribuable.motifRejet = null;
    return this.contribuableRepository.save(contribuable);
  }

  // Rejet par le superviseur
  async rejeter(
    id: string,
    superviseurId: string,
    motif: string,
  ): Promise<Contribuable> {
    const contribuable = await this.findOne(id);
    if (contribuable.statut !== ContribuableStatut.A_VALIDER) {
      throw new BadRequestException('Cette fiche a déjà été traitée');
    }

    contribuable.statut = ContribuableStatut.REJETE;
    contribuable.validePar = superviseurId;
    contribuable.valideLe = new Date();
    contribuable.motifRejet = motif;
    return this.contribuableRepository.save(contribuable);
  }

  async remove(id: string): Promise<void> {
    const contribuable = await this.findOne(id);
    await this.contribuableRepository.remove(contribuable);
  }
}
