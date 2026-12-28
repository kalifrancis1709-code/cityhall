import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
} from '@nestjs/common';

import { Public } from '../auth/decorators/public.decorator';
import { ZoneService } from './zone.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';

@Controller('zones') // ← 'zones' et non 'zone'
export class ZoneController {
  constructor(private readonly zoneService: ZoneService) {}

  @Post()
  create(@Body() createZoneDto: CreateZoneDto) {
    return this.zoneService.create(createZoneDto);
  }

  @Public() // ← la liste alimente le formulaire
  @Get()
  findAll() {
    return this.zoneService.findAllZones();
  }

  // findOne, update, remove : inchangés
}
