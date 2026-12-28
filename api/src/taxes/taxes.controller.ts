import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Req,
} from '@nestjs/common';

import { TaxesService } from './taxes.service';
import { CreateTaxeDto } from './dto/create-taxe.dto';
import { UpdateTaxeDto } from './dto/update-taxe.dto';
import { CreateTarifDto } from './dto/create-tarif.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('taxes')
export class TaxesController {
  constructor(private readonly taxesService: TaxesService) {}

  @Get()
  findAll() {
    return this.taxesService.findAll();
  }

  @Get('activites')
  findActivites() {
    return this.taxesService.findActivites();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.taxesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTaxeDto) {
    return this.taxesService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaxeDto) {
    return this.taxesService.update(id, dto);
  }

  @Get(':id/tarifs')
  findTarifs(@Param('id') id: string) {
    return this.taxesService.findTarifs(id);
  }

  @Post(':id/tarifs')
  @UseGuards(JwtAuthGuard)
  createTarif(
    @Param('id') id: string,
    @Body() dto: CreateTarifDto,
    @Req() req: any,
  ) {
    return this.taxesService.createTarif(id, dto, req.user.id);
  }

  @Patch(':id/tarifs/:tarifId')
  updateTarif(
    @Param('id') id: string,
    @Param('tarifId') tarifId: string,
    @Body() dto: CreateTarifDto,
  ) {
    return this.taxesService.updateTarif(id, tarifId, dto);
  }

  @Delete(':id/tarifs/:tarifId')
  removeTarif(@Param('id') id: string, @Param('tarifId') tarifId: string) {
    return this.taxesService.removeTarif(id, tarifId);
  }

  @Post(':id/activites/:activiteId')
  addActivite(
    @Param('id') id: string,
    @Param('activiteId') activiteId: string,
  ) {
    return this.taxesService.addActivite(id, activiteId);
  }

  @Delete(':id/activites/:activiteId')
  removeActivite(
    @Param('id') id: string,
    @Param('activiteId') activiteId: string,
  ) {
    return this.taxesService.removeActivite(id, activiteId);
  }
}
