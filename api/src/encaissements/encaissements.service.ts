import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { createHmac } from 'crypto';
import { Encaissement } from './entities/encaissement.entity';
import { CreateEncaissementDto } from './dto/create-encaissement-dto';
import { Creance } from 'src/creances/entities/creance.entity/creance.entity';
import { User } from 'src/users/entities/user.entity';
import { Quittance } from 'src/quittances/entities/quittance.entity';

@Injectable()
export class EncaissementsService {
  constructor(
    private readonly dataSource: DataSource,

    @InjectRepository(Encaissement)
    private readonly encaissementsRepository: Repository<Encaissement>,
  ) {}

  async creer(dto: CreateEncaissementDto, utilisateurConnecte: any) {
    if (!utilisateurConnecte?.id) {
      throw new UnauthorizedException('Utilisateur non connecté');
    }

    if (!['agent', 'receveur'].includes(utilisateurConnecte.role)) {
      throw new ForbiddenException('Vous ne pouvez pas encaisser');
    }

    if (dto.montant <= 0) {
      throw new BadRequestException('Le montant doit être supérieur à zéro');
    }

    return this.dataSource.transaction(async (manager) => {
      const creancesRepository = manager.getRepository(Creance);
      const usersRepository = manager.getRepository(User);
      const encaissementsRepository = manager.getRepository(Encaissement);
      const quittancesRepository = manager.getRepository(Quittance);

      const creance = await creancesRepository.findOne({
        where: { id: dto.creanceId },
        relations: {
          contribuable: true,
        },
        lock: { mode: 'pessimistic_write' },
      });

      if (!creance) {
        throw new NotFoundException('Créance introuvable');
      }

      const utilisateur = await usersRepository.findOne({
        where: { id: utilisateurConnecte.id },
        relations: {
          zones: true,
        },
      });

      if (!utilisateur) {
        throw new UnauthorizedException('Utilisateur introuvable');
      }

      if (utilisateur.role === 'agent') {
        const zoneAutorisee = utilisateur.zones.some(
          (zone) => String(zone.id) === String(creance.contribuable.zoneId),
        );

        if (!zoneAutorisee) {
          throw new ForbiddenException(
            'Vous ne pouvez pas encaisser dans cette zone',
          );
        }
      }

      const reste = creance.montantDu - creance.montantPaye;

      if (reste <= 0) {
        throw new ConflictException('Cette créance est déjà payée');
      }

      if (dto.montant > reste) {
        throw new ConflictException('Le montant dépasse le reste à payer');
      }

      const encaissement = encaissementsRepository.create({
        creanceId: creance.id,
        collecteurId: Number(utilisateur.id),
        montant: dto.montant,
        modePaiement: 'especes',
      });

      const nouvelEncaissement =
        await encaissementsRepository.save(encaissement);

      creance.montantPaye += dto.montant;

      await creancesRepository.save(creance);

      const annee = new Date().getFullYear();

      const numero = await this.prochainNumero(manager, 'quittance', annee);

      const numeroQuittance = `Q-${annee}-${String(numero).padStart(6, '0')}`;

      const secret = process.env.QUITTANCE_HMAC_SECRET;

      if (!secret) {
        throw new Error('QUITTANCE_HMAC_SECRET est absent du fichier .env');
      }

      const jeton = createHmac('sha256', secret)
        .update(numeroQuittance)
        .digest('base64url')
        .slice(0, 32);

      const quittance = quittancesRepository.create({
        numero: numeroQuittance,
        jetonVerification: jeton,
        encaissementId: nouvelEncaissement.id,
      });

      const nouvelleQuittance = await quittancesRepository.save(quittance);

      return {
        encaissement: nouvelEncaissement,
        quittance: nouvelleQuittance,
      };
    });
  }

  private async prochainNumero(
    manager: EntityManager,
    nom: string,
    annee: number,
  ): Promise<number> {
    await manager.query(
      `INSERT INTO compteur (nom, annee, valeur)
       VALUES ($1, $2, 0)
       ON CONFLICT (nom, annee) DO NOTHING`,
      [nom, annee],
    );

    const lignes = await manager.query(
      `UPDATE compteur
       SET valeur = valeur + 1
       WHERE nom = $1 AND annee = $2
       RETURNING valeur`,
      [nom, annee],
    );

    return Number(lignes[0].valeur);
  }
}
