import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../system-core/prisma/prisma.service.js';

export type CreateUserInput = {
  fullName?: string;
  phone?: string;
  ci?: string;
  passwordHash: string;
};

@Injectable()
export class ProfilesService {
  constructor(private prisma: PrismaService) {}

  toPublic<T extends { passwordHash: string }>(profile: T) {
    const { passwordHash: _passwordHash, ...publicProfile } = profile;
    return publicProfile;
  }

  findById(id: string) {
    return this.prisma.profile.findUnique({ where: { id } });
  }

  findByIdentifier(identifier: string) {
    const value = identifier.trim();
    return this.prisma.profile.findFirst({
      where: {
        OR: [{ phone: value }, { ci: value }],
      },
    });
  }

  async listPublic() {
    const profiles = await this.prisma.profile.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { debtors: true } },
        debts: { select: { remainingAmount: true } },
      },
    });
    return profiles.map((profile) => {
      const { debts, _count, passwordHash: _passwordHash, ...row } = profile;
      return {
        ...row,
        debtorCount: _count.debtors,
        remainingTotal: debts.reduce((sum, debt) => sum + Number(debt.remainingAmount), 0),
      };
    });
  }

  async setPassword(id: string, passwordHash: string) {
    const profile = await this.prisma.profile.findUnique({ where: { id } });
    if (!profile) {
      throw new BadRequestException('No encontramos ese usuario');
    }
    await this.prisma.profile.update({
      where: { id },
      data: { passwordHash },
    });
    return { ok: true };
  }

  async removeUser(id: string) {
    const profile = await this.prisma.profile.findUnique({ where: { id } });
    if (!profile) {
      throw new BadRequestException('No encontramos ese usuario');
    }
    await this.prisma.profile.delete({ where: { id } });
    return { ok: true };
  }

  async createUser(input: CreateUserInput) {
    const phone = input.phone || undefined;
    const ci = input.ci || undefined;

    if (!phone && !ci) {
      throw new BadRequestException('Indica teléfono o CI');
    }

    try {
      const profile = await this.prisma.profile.create({
        data: {
          fullName: input.fullName || undefined,
          phone,
          ci,
          passwordHash: input.passwordHash,
        },
      });
      return this.toPublic(profile);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Ya existe un usuario con ese teléfono o CI');
      }
      throw error;
    }
  }
}
