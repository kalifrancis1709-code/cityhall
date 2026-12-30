import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Taxe } from './entities/taxe.entity';
import { TaxeVersion } from './entities/taxe-version.entity';
import { TaxeActivite } from './entities/taxe-activite.entity';
import { Creance } from 'src/creances/entities/creance.entity/creance.entity';
import { Activity } from 'src/activities/entities/activity.entity';
import { CreateTaxeDto } from './dto/create-taxe.dto';
import { UpdateTaxeDto } from './dto/update-taxe.dto';
import { CreateTarifDto } from './dto/create-tarif.dto';
import { Repository } from 'typeorm';

@Injectable()
export class TaxesService {
  constructor(
    @InjectRepository(Taxe)
    private readonly taxeRepository: Repository<Taxe>,

    @InjectRepository(TaxeVersion)
    private readonly taxeVersionRepository: Repository<TaxeVersion>,

    @InjectRepository(TaxeActivite)
    private readonly taxeActiviteRepository: Repository<TaxeActivite>,

    @InjectRepository(Creance)
    private readonly creanceRepository: Repository<Creance>,

    @InjectRepository(Activity)
    private readonly activityRepository: Repository<Activity>,
  ) {}

  findAll() {
    return this.taxeRepository.find({
      order: { code: 'ASC' },
    });
  }

  findActivites() {
    return this.activityRepository.find();
  }

  async findOne(id: string) {
    const taxe = await this.taxeRepository.findOneBy({ id });

    if (!taxe) {
      throw new NotFoundException('Taxe introuvable');
    }

    return taxe;
  }

  create(dto: CreateTaxeDto) {
    const taxe = this.taxeRepository.create(dto);
    return this.taxeRepository.save(taxe);
  }

  async update(id: string, dto: UpdateTaxeDto) {
    const taxe = await this.findOne(id);

    Object.assign(taxe, dto);

    return this.taxeRepository.save(taxe);
  }

  async findTarifs(taxeId: string) {
    await this.findOne(taxeId);

    return this.taxeVersionRepository.find({
      where: { taxeId },
      order: { dateEffet: 'DESC' },
    });
  }

  async createTarif(taxeId: string, dto: CreateTarifDto, userId: string) {
    const taxe = await this.findOne(taxeId);

    const versionExistante = await this.taxeVersionRepository.findOne({
      where: {
        taxe: { id: taxeId },
        dateEffet: dto.dateEffet,
      },
    });

    if (versionExistante) {
      throw new ConflictException(
        'Un tarif existe déjà pour cette date d’effet',
      );
    }

    const tarif = this.taxeVersionRepository.create({
      taxe,
      montant: dto.montant,
      dateEffet: dto.dateEffet,
      creePar: userId,
    });

    return this.taxeVersionRepository.save(tarif);
  }

  async updateTarif(taxeId: string, tarifId: string, dto: CreateTarifDto) {
    const tarif = await this.taxeVersionRepository.findOne({
      where: {
        id: tarifId,
        taxe: { id: taxeId },
      },
    });

    if (!tarif) {
      throw new NotFoundException('Version tarifaire introuvable');
    }

    const nombreCreances = await this.creanceRepository.count({
      where: { taxeVersionId: tarifId },
    });

    if (nombreCreances > 0) {
      throw new ConflictException(
        'Impossible de modifier un tarif déjà utilisé par une créance',
      );
    }

    const doublon = await this.taxeVersionRepository.findOne({
      where: {
        taxe: { id: taxeId },
        dateEffet: dto.dateEffet,
      },
    });

    if (doublon && doublon.id !== tarifId) {
      throw new ConflictException(
        'Une autre version existe déjà pour cette date d’effet',
      );
    }

    tarif.montant = dto.montant;
    tarif.dateEffet = dto.dateEffet;

    return this.taxeVersionRepository.save(tarif);
  }

  async removeTarif(taxeId: string, tarifId: string) {
    const tarif = await this.taxeVersionRepository.findOne({
      where: { id: tarifId, taxeId },
    });

    if (!tarif) {
      throw new NotFoundException('Version tarifaire introuvable');
    }

    const nombreCreances = await this.creanceRepository.count({
      where: { taxeVersionId: tarifId },
    });

    if (nombreCreances > 0) {
      throw new ConflictException(
        'Impossible de supprimer un tarif déjà utilisé par une créance',
      );
    }

    await this.taxeVersionRepository.remove(tarif);

    return { message: 'Version tarifaire supprimée' };
  }

  async addActivite(taxeId: string, activiteId: string) {
    await this.findOne(taxeId);

    const activite = await this.activityRepository.findOneBy({
<<<<<<< HEAD
      id: activiteId,
=======
      id: String(activiteId),
>>>>>>> 8c8eaac (update)
    });

    if (!activite) {
      throw new NotFoundException('Activité introuvable');
    }

    const association = await this.taxeActiviteRepository.findOneBy({
      taxeId,
      activiteId,
    });

    if (association) {
      throw new ConflictException(
        'Cette activité est déjà associée à cette taxe',
      );
    }

    const nouvelleAssociation = this.taxeActiviteRepository.create({
      taxeId,
      activiteId,
    });

    return this.taxeActiviteRepository.save(nouvelleAssociation);
  }

  async removeActivite(taxeId: string, activiteId: string) {
    await this.findOne(taxeId);

    const association = await this.taxeActiviteRepository.findOneBy({
      taxeId,
      activiteId,
    });

    if (!association) {
      throw new NotFoundException('Association taxe-activité introuvable');
    }

    await this.taxeActiviteRepository.remove(association);

    return { message: 'Activité retirée de la taxe' };
  }
}
