import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../system-core/prisma/prisma.service.js';
import { debtStatusFor } from './debt-status.js';
import { roundMoney, splitInstallments } from './split-installments.js';

@Injectable()
export class DebtsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    input: {
      debtorId?: string;
      personName?: string;
      personPhone?: string;
      description: string;
      totalAmount: number;
      dueDate?: string | null;
      isInstallment?: boolean;
      totalInstallments?: number;
      installments?: Array<{ number: number; amount?: number; dueDate?: string | null }>;
    },
  ) {
    const total = roundMoney(input.totalAmount);
    if (total <= 0) {
      throw new BadRequestException('El monto debe ser mayor a cero');
    }

    const debtorId = await this.resolveDebtorId(userId, input);
    const isInstallment = Boolean(input.isInstallment);
    const count = isInstallment
      ? (input.installments?.length ?? input.totalInstallments ?? 2)
      : 1;
    const amounts = this.resolveAmounts(total, count, isInstallment, input.installments);
    const dueDate = input.dueDate ? new Date(input.dueDate) : null;

    return this.prisma.$transaction(async (tx) => {
      const debt = await tx.debt.create({
        data: {
          debtorId,
          userId,
          description: input.description,
          totalAmount: total,
          remainingAmount: total,
          dueDate,
          isInstallment,
          totalInstallments: amounts.length,
          status: debtStatusFor(total, total, dueDate),
        },
      });

      if (isInstallment) {
        await tx.installment.createMany({
          data: amounts.map((amount, index) => ({
            debtId: debt.id,
            number: index + 1,
            amount,
            dueDate: input.installments?.[index]?.dueDate
              ? new Date(input.installments[index].dueDate as string)
              : null,
          })),
        });
      }

      return { ...debt, debtorId };
    });
  }

  async update(
    userId: string,
    id: string,
    input: {
      description?: string;
      dueDate?: string | null;
      totalAmount?: number;
      isInstallment?: boolean;
      totalInstallments?: number;
      installments?: Array<{ number: number; amount?: number; dueDate?: string | null }>;
    },
  ) {
    const debt = await this.prisma.debt.findFirst({
      where: { id, userId },
      include: { payments: true },
    });
    if (!debt) {
      throw new NotFoundException('No encontramos esa deuda');
    }

    const hasCobros = debt.payments.length > 0;
    const touchesMoney =
      input.totalAmount != null ||
      input.isInstallment != null ||
      input.totalInstallments != null ||
      Boolean(input.installments?.some((row) => row.amount != null));

    if (hasCobros && touchesMoney) {
      throw new BadRequestException(
        'Ya hay cobros. Solo podés cambiar el motivo o las fechas.',
      );
    }

    const dueDate =
      input.dueDate === undefined
        ? debt.dueDate
        : input.dueDate
          ? new Date(input.dueDate)
          : null;

    if (!touchesMoney) {
      return this.prisma.$transaction(async (tx) => {
        if (input.installments?.length) {
          for (const row of input.installments) {
            await tx.installment.updateMany({
              where: { debtId: id, number: row.number },
              data: {
                dueDate: row.dueDate ? new Date(row.dueDate) : null,
              },
            });
          }
        }
        return tx.debt.update({
          where: { id },
          data: {
            description: input.description ?? debt.description,
            dueDate,
            status: debtStatusFor(
              Number(debt.remainingAmount),
              Number(debt.totalAmount),
              dueDate,
            ),
          },
        });
      });
    }

    const total = roundMoney(input.totalAmount ?? Number(debt.totalAmount));
    if (total <= 0) {
      throw new BadRequestException('El monto debe ser mayor a cero');
    }
    const isInstallment = input.isInstallment ?? debt.isInstallment;
    const count = isInstallment
      ? (input.installments?.length ?? input.totalInstallments ?? debt.totalInstallments)
      : 1;
    const amounts = this.resolveAmounts(total, count, isInstallment, input.installments);

    return this.prisma.$transaction(async (tx) => {
      await tx.installment.deleteMany({ where: { debtId: id } });
      if (isInstallment) {
        await tx.installment.createMany({
          data: amounts.map((amount, index) => ({
            debtId: id,
            number: index + 1,
            amount,
            dueDate: input.installments?.[index]?.dueDate
              ? new Date(input.installments[index].dueDate as string)
              : null,
          })),
        });
      }

      return tx.debt.update({
        where: { id },
        data: {
          description: input.description ?? debt.description,
          totalAmount: total,
          remainingAmount: total,
          dueDate,
          isInstallment,
          totalInstallments: amounts.length,
          status: debtStatusFor(total, total, dueDate),
        },
      });
    });
  }

  async remove(userId: string, id: string) {
    const debt = await this.prisma.debt.findFirst({ where: { id, userId } });
    if (!debt) {
      throw new NotFoundException('No encontramos esa deuda');
    }
    await this.prisma.debt.delete({ where: { id } });
    return { ok: true };
  }

  private async resolveDebtorId(
    userId: string,
    input: { debtorId?: string; personName?: string; personPhone?: string },
  ) {
    if (input.debtorId) {
      const debtor = await this.prisma.debtor.findFirst({
        where: { id: input.debtorId, userId, isActive: true },
      });
      if (!debtor) {
        throw new NotFoundException('No encontramos a esa persona');
      }
      return debtor.id;
    }

    const name = input.personName?.trim();
    if (!name) {
      throw new BadRequestException('Indicá el nombre de la persona');
    }

    const created = await this.prisma.debtor.create({
      data: {
        userId,
        name,
        phone: input.personPhone || undefined,
      },
    });
    return created.id;
  }

  private resolveAmounts(
    total: number,
    count: number,
    isInstallment: boolean,
    rows?: Array<{ number: number; amount?: number }>,
  ) {
    if (!isInstallment) {
      return [total];
    }

    const amounts = rows?.length
      ? [...rows]
          .sort((a, b) => a.number - b.number)
          .map((row) => roundMoney(row.amount ?? 0))
      : splitInstallments(total, count);

    const sum = roundMoney(amounts.reduce((acc, value) => acc + value, 0));
    if (sum !== total) {
      throw new BadRequestException('Las cuotas tienen que sumar el total');
    }
    return amounts;
  }
}
