import dayjs from 'dayjs';
import { DebtStatus } from '../../../generated/prisma/enums.js';

export function debtStatusFor(
  remaining: number,
  total: number,
  dueDate?: Date | string | null,
): DebtStatus {
  if (remaining <= 0) {
    return DebtStatus.PAID;
  }
  if (dueDate && dayjs(dueDate).isBefore(dayjs(), 'day')) {
    return DebtStatus.OVERDUE;
  }
  if (remaining < total) {
    return DebtStatus.PARTIAL;
  }
  return DebtStatus.PENDING;
}

export function nextOpenDueDate(
  remaining: number,
  debtDue: Date | string | null,
  cuotas?: Array<{ remaining: number; dueDate: Date | string | null }>,
): Date | string | null {
  if (remaining <= 0) {
    return null;
  }
  const rows = cuotas ?? [];
  if (rows.length) {
    const open = rows
      .filter((row) => row.remaining > 0 && row.dueDate)
      .sort(
        (a, b) => dayjs(a.dueDate).valueOf() - dayjs(b.dueDate).valueOf(),
      );
    return open[0]?.dueDate ?? null;
  }
  return debtDue;
}

export function liveDebtStatus(
  remaining: number,
  total: number,
  debtDue: Date | string | null,
  cuotas?: Array<{ remaining: number; dueDate: Date | string | null }>,
) {
  return debtStatusFor(remaining, total, nextOpenDueDate(remaining, debtDue, cuotas));
}

export function isDueSoon(due: Date | string | null, days = 7) {
  if (!due) {
    return false;
  }
  const day = dayjs(due);
  const today = dayjs().startOf('day');
  return !day.isBefore(today, 'day') && !day.isAfter(today.add(days, 'day'), 'day');
}
