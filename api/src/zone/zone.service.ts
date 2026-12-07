import { Injectable } from '@nestjs/common';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Zone } from './entities/zone.entity';
import { Repository } from 'typeorm/browser/repository/Repository.js';

@Injectable()
export class ZoneService {
  constructor(
    @InjectRepository(Zone)
    private readonly zoneRepository: Repository<Zone>,) {}

  async create(createZoneDto: CreateZoneDto) {
    const zone = this.zoneRepository.create(createZoneDto);
    return this.zoneRepository.save(zone);
  }

  // recuperer toutes les zones

  async findAllZones(): Promise<Zone[]> {
    return this.zoneRepository.find();
  }

//recuperer une zone par son id

  async findOne(id: number) {
    const zone = await this.zoneRepository.findOne({ where: { id } });
    if (!zone) {
      throw new Error(`Zone avec ID ${id} est introuvable.`);
    }
    return zone;
  }

  // modifier une zone
  async update(id: number, updateZoneDto: UpdateZoneDto) {
    const zone = await this.findOne(id);
    const updatedZone = Object.assign(zone, updateZoneDto);
    return this.zoneRepository.save(updatedZone);
  }

  // supprimer une zone
  async remove(id: number) {
    const zone = await this.findOne(id);
    await this.zoneRepository.remove(zone);
    return zone;
  }
}
