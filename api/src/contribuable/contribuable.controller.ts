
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

import { ContribuableService } from './contribuable.service';
import { CreateContribuableDto } from './dto/create-contribuable.dto';
import { UpdateContribuableDto } from './dto/update-contribuable.dto';

@Controller('contribuables')
export class ContribuableController {
  constructor(
    private readonly contribuableService: ContribuableService,
  ) {}

  // Enregistrer un contribuable
  @Post()
  create(@Body() createContribuableDto: CreateContribuableDto) {
    return this.contribuableService.create(createContribuableDto);
  }

  // Récupérer tous les contribuables
  @Get()
  findAll() {
    return this.contribuableService.findAll();
  }

  // Récupérer un contribuable par son UUID
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.contribuableService.findOne(id);
  }

  // Modifier un contribuable
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateContribuableDto: UpdateContribuableDto,
  ) {
    return this.contribuableService.update(id, updateContribuableDto);
  }

  // Supprimer un contribuable
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.contribuableService.remove(id);
  }
}
