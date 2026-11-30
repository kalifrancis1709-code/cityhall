import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomUUID } from 'crypto';
import { User } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import { Session } from '../sessions/entities/session.entity';
import * as argon2 from 'argon2';
import { ChangePasswordDto } from './dto/change-password.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,

    @InjectRepository(Session)
    private sessionRepository: Repository<Session>,

    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) {
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Existing email !');
    }

    const hashedPassword = await argon2.hash(password);

    const user = this.userRepository.create({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role: 'admin | user',
    });

    await this.userRepository.save(user);

    const sessionId = randomUUID();
    const accessToken = this.generateAccessToken(user, sessionId);

    return {
      accessToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    };
  }

  async login(
    email: string,
    password: string,
    deviceInfo?: { ipAddress?: string; userAgent?: string },
  ) {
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

    if (!user) {
      throw new UnauthorizedException('Invalid id');
    }

    const passwordValid = await argon2.verify(user.password, password);

    if (!passwordValid) {
      throw new UnauthorizedException('Invalid password');
    }

    const sessionId = randomUUID();

    const accessToken = this.generateAccessToken(user, sessionId);
    const refreshToken = this.generateRefreshToken(user, sessionId);

    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRES_IN',
    );

    const session = this.sessionRepository.create({
      tokenHash: this.hashRefreshToken(refreshToken),
      user,

      expiresAt: new Date(Date.now() + this.parseDuration(expiresIn)),
      isActive: true,

      ipAddress: deviceInfo?.ipAddress,
      userAgent: deviceInfo?.userAgent,
    });

    await this.sessionRepository.save(session);

    return {
      message: 'Connexion reussi avec succès',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refresh(refreshToken: string) {
    const secret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');

    let payload: any;

    try {
      payload = await this.jwtService.verifyAsync(refreshToken, {
        secret,
      });
    } catch {
      throw new UnauthorizedException('Refresh token invalide ou expiré');
    }

    if (!payload.sub || !payload.sid || !payload.jti) {
      throw new UnauthorizedException('Token incomplet');
    }

    const session = await this.sessionRepository
      .createQueryBuilder('session')
      .addSelect('session.tokenHash')
      .leftJoinAndSelect('session.user', 'user')
      .where('session.id = :sid', { sid: payload.sid })
      .andWhere('session.isActive = :active', { active: true })
      .andWhere('session.expiresAt > :now', { now: new Date() })
      .getOne();

    if (!session || !session.user) {
      throw new UnauthorizedException('Session invalide');
    }

    const tokenHash = this.hashRefreshToken(refreshToken);

    if (tokenHash !== session.tokenHash) {
      throw new UnauthorizedException('Refresh token déjà utilisé');
    }

    const newAccessToken = this.generateAccessToken(session.user, session.id);

    const newRefreshToken = this.generateRefreshToken(session.user, session.id);

    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRES_IN',
    );

    const newTokenHash = this.hashRefreshToken(newRefreshToken);

    const updateResult = await this.sessionRepository
      .createQueryBuilder()
      .update(Session)
      .set({
        tokenHash: newTokenHash,
        expiresAt: new Date(Date.now() + this.parseDuration(expiresIn)),
        lastActivityAt: new Date(),
      })
      .where('id = :id', { id: session.id })
      .andWhere('tokenHash = :oldHash', { oldHash: tokenHash })
      .andWhere('isActive = :active', { active: true })
      .andWhere('expiresAt > :now', { now: new Date() })
      .execute();

    if (updateResult.affected !== 1) {
      throw new UnauthorizedException('Refresh token déjà utilisé');
    }

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  async me(userId: number) {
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

  async logout(sessionId: string) {
    const result = await this.sessionRepository.update(
      {
        id: sessionId,
        isActive: true,
      },
      {
        isActive: false,
        tokenHash: null as any,
      },
    );

    if (result.affected !== 1) {
      throw new UnauthorizedException('Session introuvable ou déjà inactive');
    }

    return {
      message: 'Déconnexion effectuée avec succès',
    };
  }

  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: {
        id: true,
        password: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('User not find !');
    }

    const isValidPassword = await argon2.verify(
      dto.currentPassword,
      user.password,
    );

    if (!isValidPassword) {
      throw new UnauthorizedException('This password is invalid');
    }

    const hashedPassword = await argon2.hash(dto.newPassword);

    await this.userRepository.update(userId, {
      password: hashedPassword,
    });

    await this.sessionRepository.update(
      { user: { id: userId }, isActive: true },
      { isActive: false },
    );

    return {
      message: 'Password edited successfuly',
    };
  }

  private generatePayload(user: any, sessionId: string) {
    return {
      sub: user.id,
      sid: sessionId,
      jti: randomUUID,
      email: user.email,
      role: user.role,
    };
  }

  private generateAccessToken(user: any, sessionId: string) {
    const payload = this.generatePayload(user, sessionId);

    return this.jwtService.sign(payload);
  }

  private generateRefreshToken(user: any, sessionId: string) {
    const payload = this.generatePayload(user, sessionId);

    const secret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const expiresIn = this.configService.getOrThrow<string>(
      'JWT_REFRESH_EXPIRES_IN',
    ) as JwtSignOptions['expiresIn'];

    return this.jwtService.sign(payload, { secret, expiresIn });
  }

  private hashRefreshToken(refreshToken: string): string {
    return createHash('sha256').update(refreshToken).digest('hex');
  }

  private parseDuration(duration: string): number {
    const value = Number.parseInt(duration);
    const unit = duration.slice(-1);

    if (unit === 's') return value * 1000;
    if (unit === 'm') return value * 60 * 1000;
    if (unit === 'm') return value * 60 * 60 * 1000;
    if (unit === 'd') return value * 24 * 60 * 60 * 1000;

    throw new Error('Durée de token invalide');
  }
}
