import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Encaissement } from './entities/encaissement.entity';
import { Creance } from 'src/creances/entities/creance.entity/creance.entity';
import { User } from 'src/users/entities/user.entity';
import { Compteur } from 'src/compteur/entities/compteur.entity/compteur.entity';
import { QuittancesController } from 'src/quittances/quittances.controller';
import { EncaissementsController } from './encaissements.controller';
import { EncaissementsService } from './encaissements.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Encaissement,
      Creance,
      User,
      Compteur,
      QuittancesController,
    ]),
  ],
  controllers: [EncaissementsController],
  providers: [EncaissementsService],
  exports: [EncaissementsService],
})
export class EncaissementsModule {}
