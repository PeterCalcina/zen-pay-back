import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../system-core/prisma/prisma.service.js';
import { debtStatusFor } from '../debts/debt-status.js';
import { cuotaBalances, firstOpenCuota } from '../debts/installment-balance.js';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  async create(
    userId: string,
    input: {
      debtId: string;
      amountPaid: number;
      notes?: string;
      installmentNumber?: number;
    },
  ) {
    const amount = Number(input.amountPaid.toFixed(2));
    if (amount <= 0) {
      throw new BadRequestException('El cobro debe ser mayor a cero');
    }

    return this.prisma.$transaction(async (tx) => {
      const debt = await tx.debt.findFirst({
        where: { id: input.debtId, userId },
        include: {
          installments: { orderBy: { number: 'asc' } },
          payments: true,
        },
      });
      if (!debt) {
        throw new NotFoundException('No encontramos esa deuda');
      }

      const remaining = Number(debt.remainingAmount);
      if (amount > remaining) {
        throw new BadRequestException(
          'El cobro no puede ser mayor a lo que falta',
        );
      }

      let installmentNumber = input.installmentNumber || undefined;
      if (debt.isInstallment && debt.installments.length) {
        const cuotas = cuotaBalances(debt.installments, debt.payments);
        const target = installmentNumber
          ? cuotas.find((row) => row.number === installmentNumber)
          : firstOpenCuota(cuotas);
        if (!target || target.remaining <= 0) {
          throw new BadRequestException('Esa cuota ya está pagada');
        }
        if (amount > target.remaining) {
          throw new BadRequestException(
            `En la cuota ${target.number} solo falta ${target.remaining.toFixed(2)}`,
          );
        }
        installmentNumber = target.number;
      }

      const payment = await tx.payment.create({
        data: {
          debtId: debt.id,
          amountPaid: amount,
          notes: input.notes || undefined,
          installmentNumber,
        },
      });

      const nextRemaining = Number((remaining - amount).toFixed(2));
      await tx.debt.update({
        where: { id: debt.id },
        data: {
          remainingAmount: nextRemaining,
          status: debtStatusFor(
            nextRemaining,
            Number(debt.totalAmount),
            debt.dueDate,
          ),
        },
      });

      return payment;
    });
  }

  async update(
    userId: string,
    id: string,
    input: { amountPaid: number; notes?: string; installmentNumber?: number },
  ) {
    const amount = Number(input.amountPaid.toFixed(2));
    if (amount <= 0) {
      throw new BadRequestException('El cobro debe ser mayor a cero');
    }

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, debt: { userId } },
        include: {
          debt: {
            include: {
              installments: { orderBy: { number: 'asc' } },
              payments: true,
            },
          },
        },
      });
      if (!payment) {
        throw new NotFoundException('No encontramos ese cobro');
      }

      const remaining = Number(
        (Number(payment.debt.remainingAmount) + Number(payment.amountPaid)).toFixed(2),
      );
      if (amount > remaining) {
        throw new BadRequestException(
          'El cobro no puede ser mayor a lo que falta',
        );
      }

      const others = payment.debt.payments.filter((row) => row.id !== id);
      let installmentNumber = input.installmentNumber || undefined;
      if (payment.debt.isInstallment && payment.debt.installments.length) {
        const cuotas = cuotaBalances(payment.debt.installments, others);
        const target = installmentNumber
          ? cuotas.find((row) => row.number === installmentNumber)
          : firstOpenCuota(cuotas);
        if (!target || target.remaining <= 0) {
          throw new BadRequestException('Esa cuota ya está pagada');
        }
        if (amount > target.remaining) {
          throw new BadRequestException(
            `En la cuota ${target.number} solo falta ${target.remaining.toFixed(2)}`,
          );
        }
        installmentNumber = target.number;
      }

      await tx.payment.update({
        where: { id },
        data: {
          amountPaid: amount,
          notes: input.notes || null,
          installmentNumber,
        },
      });

      const nextRemaining = Number((remaining - amount).toFixed(2));
      await tx.debt.update({
        where: { id: payment.debtId },
        data: {
          remainingAmount: nextRemaining,
          status: debtStatusFor(
            nextRemaining,
            Number(payment.debt.totalAmount),
            payment.debt.dueDate,
          ),
        },
      });
      return { ok: true };
    });
  }

  async remove(userId: string, id: string) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, debt: { userId } },
        include: { debt: { include: { installments: true, payments: true } } },
      });
      if (!payment) {
        throw new NotFoundException('No encontramos ese cobro');
      }

      const remaining = Number(
        (Number(payment.debt.remainingAmount) + Number(payment.amountPaid)).toFixed(2),
      );
      await tx.payment.delete({ where: { id } });
      await tx.debt.update({
        where: { id: payment.debtId },
        data: {
          remainingAmount: remaining,
          status: debtStatusFor(
            remaining,
            Number(payment.debt.totalAmount),
            payment.debt.dueDate,
          ),
        },
      });
      return { ok: true };
    });
  }
}
