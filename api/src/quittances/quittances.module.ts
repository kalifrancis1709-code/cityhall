import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Quittance } from './entities/quittance.entity';
import { QuittancesController } from './quittances.controller';
import { QuittancesService } from './quittances.service';

@Module({
  imports: [TypeOrmModule.forFeature([Quittance])],
  controllers: [QuittancesController],
  providers: [QuittancesService],
  exports: [QuittancesService],
})
export class QuittancesModule {}
