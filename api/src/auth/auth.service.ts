import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import * as argon2 from 'argon2';

import { User } from '../users/entities/user.entity';
import { Session } from '../sessions/entities/session.entity';
import { ChangePasswordDto } from './dto/change-password.dto';
import { RegisterDto } from './dto/register.dto';

type SessionMeta = { ipAddress?: string; userAgent?: string };

@Injectable()
export class AuthService {
  refresh(refreshToken: string) {
    throw new Error('Method not implemented.');
  }
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,

    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(email: string, password: string, meta?: SessionMeta) {
    const user = await this.userRepository.findOne({
      where: { email },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        password: true,
      },
    });

    // Même message dans les deux cas : on ne révèle pas si l'email existe
    if (!user || !(await argon2.verify(user.password, password))) {
      throw new UnauthorizedException('Email ou mot de passe incorrect');
    }

    const tokens = await this.openSession(user, meta);

    return {
      message: 'Connexion réussie',
      ...tokens,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    };
  }

  async register(dto: RegisterDto) {
    const existing = await this.userRepository.findOne({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Un compte existe déjà avec cet email');
    }

    const user = this.userRepository.create({
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      password: await argon2.hash(dto.password, { type: argon2.argon2id }),
      // le rôle vient du défaut de l'entité, jamais du DTO
    });
    const saved = await this.userRepository.save(user);

    return {
      id: saved.id,
      firstName: saved.firstName,
      lastName: saved.lastName,
      email: saved.email,
      role: saved.role,
    };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; sid: string };
    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Session expirée');
    }

    // tokenHash est en select:false, il faut le demander explicitement
    const session = await this.sessionRepository
      .createQueryBuilder('s')
      .addSelect('s.tokenHash')
      .leftJoinAndSelect('s.user', 'user')
      .where('s.id = :id', { id: payload.sid })
      .getOne();

    if (
      !session ||
      !session.isActive ||
      session.expiresAt < new Date() ||
      session.tokenHash !== this.hashRefreshToken(refreshToken)
    ) {
      throw new UnauthorizedException('Session invalide');
    }

    const accessToken = this.generateAccessToken(session.user, session.id);
    const newRefreshToken = this.generateRefreshToken(session.user, session.id);

    session.tokenHash = this.hashRefreshToken(newRefreshToken);
    session.expiresAt = this.expiryOf(newRefreshToken);
    session.lastActivityAt = new Date();
    await this.sessionRepository.save(session);

    return { accessToken, refreshToken: newRefreshToken };
  }

  async logout(sessionId: string) {
    await this.sessionRepository.update({ id: sessionId }, { isActive: false });
    return { message: 'Déconnexion réussie' };
  }

  async me(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        dateCreation: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    return user;
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: { id: true, password: true },
    });

    if (!user) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }

    // argon2.verify(hash, motDePasseEnClair)
    const valid = await argon2.verify(user.password, dto.currentPassword);
    if (!valid) {
      throw new UnauthorizedException('Mot de passe actuel incorrect');
    }

    const hash = await argon2.hash(dto.newPassword, { type: argon2.argon2id });
    await this.userRepository.update(userId, { password: hash });

    // Déconnecte tous les appareils
    await this.sessionRepository
      .createQueryBuilder()
      .update(Session)
      .set({ isActive: false })
      .where('userId = :userId', { userId })
      .execute();

    return { message: 'Mot de passe modifié' };
  }

  private async openSession(user: User, meta?: SessionMeta) {
    const sid = randomUUID(); // id connu avant l'insertion, pour le mettre dans les tokens

    const accessToken = this.generateAccessToken(user, sid);
    const refreshToken = this.generateRefreshToken(user, sid);

    await this.sessionRepository.save(
      this.sessionRepository.create({
        id: sid,
        tokenHash: this.hashRefreshToken(refreshToken),
        ipAddress: meta?.ipAddress ?? null,
        userAgent: meta?.userAgent ?? null,
        expiresAt: this.expiryOf(refreshToken),
        lastActivityAt: new Date(),
        user,
      }),
    );

    return { accessToken, refreshToken };
  }

  // Date d'expiration lue dans le JWT lui-même
  private expiryOf(token: string): Date {
    const { exp } = this.jwtService.decode(token) as { exp: number };
    return new Date(exp * 1000);
  }

  private generatePayload(user: User, sid: string) {
    return { sub: user.id, email: user.email, role: user.role, sid };
  }

  private generateAccessToken(user: User, sid: string) {
    return this.jwtService.sign(this.generatePayload(user, sid));
  }

  private generateRefreshToken(user: User, sid: string) {
    const secret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRES_IN',
    ) as JwtSignOptions['expiresIn'];

    return this.jwtService.sign(this.generatePayload(user, sid), {
      secret,
      expiresIn,
    });
  }

  private hashRefreshToken(refreshToken: string): string {
    return createHash('sha256').update(refreshToken).digest('hex');
  }
}
