import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ProfilesService } from '../modules/profiles/profiles.service.js';
import { verifyPassword } from './password.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly profiles: ProfilesService,
    private readonly jwt: JwtService,
  ) {}

  async login(identifier: string, password: string) {
    const profile = await this.profiles.findByIdentifier(identifier);
    if (!profile || !(await verifyPassword(password, profile.passwordHash))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const accessToken = await this.jwt.signAsync({
      sub: profile.id,
      role: profile.role,
    });

    return {
      accessToken,
      profile: this.profiles.toPublic(profile),
    };
  }
}
