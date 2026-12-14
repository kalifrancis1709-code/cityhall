import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Activite } from './entities/activite.entity';
import { ActivitesService } from './activites.service';
import { ActivitesController } from './activites.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Activite])],
  controllers: [ActivitesController],
  providers: [ActivitesService],
})
export class ActivitesModule {}
