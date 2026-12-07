import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { TaxesService } from './taxes.service';
import { TaxesController } from './taxes.controller';

import { Taxe } from './entities/taxe.entity';
import { TaxeVersion } from './entities/taxe-version.entity';
import { TaxeActivite } from './entities/taxe-activite.entity';
import { Activity } from '../activities/entities/activity.entity';
import { Creance } from 'src/creances/entities/creance.entity/creance.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Taxe,
      TaxeVersion,
      TaxeActivite,
      Creance,
      Activity,
    ]),
  ],
  controllers: [TaxesController],
  providers: [TaxesService],
  exports: [TaxesService],
})
export class TaxesModule {}
