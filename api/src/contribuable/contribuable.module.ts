
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ContribuableService } from './contribuable.service';
import { ContribuableController } from './contribuable.controller';
import { Contribuable } from './entities/contribuable.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Contribuable])],
  controllers: [ContribuableController],
  providers: [ContribuableService],
  exports: [ContribuableService],
})
export class ContribuableModule {}
