import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { ActivitesService } from './activites.service';

@Controller('activites')
export class ActivitesController {
  constructor(private readonly service: ActivitesService) {}

  @Public()
  @Get()
  findAll() {
    return this.service.findAll();
  }
}
