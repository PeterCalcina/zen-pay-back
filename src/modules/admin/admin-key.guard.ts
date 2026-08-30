import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AdminKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('adminApiKey');
    const provided = context.switchToHttp().getRequest().headers['x-admin-key'];

    if (!expected || provided !== expected) {
      throw new UnauthorizedException('Clave de admin inválida');
    }

    return true;
  }
}
