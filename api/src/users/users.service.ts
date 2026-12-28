import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Repository } from 'typeorm';
import { Zone } from 'src/zone/entities/zone.entity';
import { CreateUserDto } from './dto/create-user.dto';
import * as argon2 from 'argon2';
import { UpdateUserDto } from './dto/update-user.dto';
import { randomBytes } from 'crypto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,

    @InjectRepository(Zone)
    private readonly zoneRepository: Repository<Zone>,
  ) {}

  async findAll(role?: string, q?: string) {
    const users = await this.userRepository.find({
      where: role ? { role } : {},
      relations: ['zones'],
      order: { id: 'DESC' },
    });

    if (!q) {
      return users;
    }

    return users.filter((user) =>
      `${user.firstName} ${user.lastName} ${user.email}`
        .toLowerCase()
        .includes(q.toLowerCase()),
    );
  }

  async create(dto: CreateUserDto) {
    const existingUser = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email déjà utilisé.');
    }

    let zone: Zone | null = null;

    if (dto.zoneId) {
      zone = await this.zoneRepository.findOne({
        where: { id: dto.zoneId },
      });

      if (!zone) {
        throw new NotFoundException('Zone introuvable.');
      }
    }

    const password = await argon2.hash(dto.password);

    const user = this.userRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password,
      role: dto.role ?? 'cityhall_user',
      zones: zone ? [zone] : [],
    });

    const savedUser = await this.userRepository.save(user);

    const { password: hiddenPassword, ...result } = savedUser;

    return result;
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    const existingUser = await this.userRepository.findOne({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email déjà utilisé.');
    }

    if (dto.zoneId !== undefined) {
      const zone = await this.zoneRepository.findOne({
        where: { id: dto.zoneId },
      });

      if (!zone) {
        throw new NotFoundException('Zone introuvable.');
      }

      user.zones = [zone];
    }

    if (dto.firstName !== undefined) {
      user.firstName = dto.firstName;
    }

    if (dto.lastName !== undefined) {
      user.lastName = dto.lastName;
    }

    if (dto.email !== undefined) {
      user.email = dto.email;
    }

    if (dto.role !== undefined) {
      user.role = dto.role;
    }

    return this.userRepository.save(user);
  }

  async unactivate(id: string) {
    throw new BadRequestException(
      'Le champ de statut doit être ajouté à User pour désactiver ce compte.',
    );
  }

  async reactivate(id: string) {
    throw new BadRequestException(
      'Le champ de statut doit être ajouté à User pour réactiver ce compte.',
    );
  }

  async resetPassword(id: string) {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('Utilisateur introuvable.');
    }

    const temporaryPassword = randomBytes(6).toString('hex');

    user.password = await argon2.hash(temporaryPassword);

    await this.userRepository.save(user);

    return {
      message: 'Mot de passe réinitialisé avec succès.',
      temporaryPassword,
    };
  }
}
