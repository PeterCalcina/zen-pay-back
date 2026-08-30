import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../system-core/prisma/prisma.service.js';
import { isDueSoon, liveDebtStatus, nextOpenDueDate } from '../debts/debt-status.js';
import { cuotaBalances } from '../debts/installment-balance.js';

function money(value: { toString(): string } | number | string) {
  return Number(value);
}

@Injectable()
export class DebtorsService {
  constructor(private prisma: PrismaService) {}

  async list(userId: string) {
    const debtors = await this.prisma.debtor.findMany({
      where: { userId, isActive: true },
      include: {
        debts: {
          include: {
            installments: true,
            payments: { select: { amountPaid: true, installmentNumber: true } },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return debtors.map((debtor) => this.toListItem(debtor));
  }

  async findOne(userId: string, id: string) {
    const debtor = await this.prisma.debtor.findFirst({
      where: { id, userId, isActive: true },
      include: {
        debts: {
          include: {
            payments: { orderBy: { paymentDate: 'desc' } },
            installments: { orderBy: { number: 'asc' } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!debtor) {
      throw new NotFoundException('No encontramos a esa persona');
    }

    return {
      ...this.toListItem(debtor),
      debts: debtor.debts.map((debt) => {
        const installments = cuotaBalances(debt.installments, debt.payments);
        return {
          id: debt.id,
          description: debt.description,
          totalAmount: money(debt.totalAmount),
          remainingAmount: money(debt.remainingAmount),
          dueDate: nextOpenDueDate(
            money(debt.remainingAmount),
            debt.dueDate,
            installments,
          ),
          hasDueDate:
            Boolean(debt.dueDate) ||
            debt.installments.some((row) => Boolean(row.dueDate)),
          isInstallment: debt.isInstallment,
          totalInstallments: debt.totalInstallments,
          installments,
          status: liveDebtStatus(
            money(debt.remainingAmount),
            money(debt.totalAmount),
            debt.dueDate,
            installments,
          ),
          createdAt: debt.createdAt,
          payments: debt.payments.map((payment) => ({
            id: payment.id,
            debtId: debt.id,
            amountPaid: money(payment.amountPaid),
            paymentDate: payment.paymentDate,
            notes: payment.notes,
            installmentNumber: payment.installmentNumber,
          })),
        };
      }),
    };
  }

  async merge(userId: string, ids: [string, string]) {
    if (ids[0] === ids[1]) {
      throw new BadRequestException('Elegí dos personas distintas');
    }

    const people = await this.prisma.debtor.findMany({
      where: { id: { in: ids }, userId, isActive: true },
    });
    if (people.length !== 2) {
      throw new NotFoundException('No encontramos a esas personas');
    }

    const [keep, drop] = [...people].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    await this.prisma.$transaction([
      this.prisma.debt.updateMany({
        where: { debtorId: drop.id, userId },
        data: { debtorId: keep.id },
      }),
      this.prisma.debtor.delete({ where: { id: drop.id } }),
    ]);

    return this.findOne(userId, keep.id);
  }

  async update(
    userId: string,
    id: string,
    input: { name: string; phone?: string },
  ) {
    const debtor = await this.prisma.debtor.findFirst({
      where: { id, userId, isActive: true },
    });
    if (!debtor) {
      throw new NotFoundException('No encontramos a esa persona');
    }

    await this.prisma.debtor.update({
      where: { id },
      data: {
        name: input.name,
        phone: input.phone || null,
      },
    });

    return this.findOne(userId, id);
  }

  async remove(userId: string, id: string) {
    const debtor = await this.prisma.debtor.findFirst({
      where: { id, userId, isActive: true },
    });
    if (!debtor) {
      throw new NotFoundException('No encontramos a esa persona');
    }
    await this.prisma.debtor.delete({ where: { id } });
    return { ok: true };
  }

  create(userId: string, input: { name: string; phone?: string }) {
    return this.prisma.debtor.create({
      data: {
        userId,
        name: input.name,
        phone: input.phone || undefined,
      },
    });
  }

  private toListItem(debtor: {
    id: string;
    name: string;
    phone: string | null;
    createdAt: Date;
    debts: Array<{
      totalAmount: { toString(): string } | number;
      remainingAmount: { toString(): string } | number;
      dueDate: Date | null;
      installments?: Array<{
        id: string;
        number: number;
        amount: unknown;
        dueDate: Date | null;
      }>;
      payments?: Array<{ amountPaid: unknown; installmentNumber: number | null }>;
    }>;
  }) {
    let overdueCount = 0;
    let dueSoonCount = 0;
    const remainingTotal = debtor.debts.reduce((sum, debt) => {
      const remaining = money(debt.remainingAmount);
      const cuotas = cuotaBalances(debt.installments ?? [], debt.payments ?? []);
      const due = nextOpenDueDate(remaining, debt.dueDate, cuotas);
      const status = liveDebtStatus(remaining, money(debt.totalAmount), debt.dueDate, cuotas);
      if (status === 'OVERDUE') {
        overdueCount += 1;
      } else if (isDueSoon(due)) {
        dueSoonCount += 1;
      }
      return sum + remaining;
    }, 0);
    const pendingCount = debtor.debts.filter(
      (debt) => money(debt.remainingAmount) > 0,
    ).length;

    return {
      id: debtor.id,
      name: debtor.name,
      phone: debtor.phone,
      createdAt: debtor.createdAt,
      remainingTotal,
      pendingCount,
      overdueCount,
      dueSoonCount,
    };
  }
}
