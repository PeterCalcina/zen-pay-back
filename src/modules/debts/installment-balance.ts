export type CuotaBalance = {
  id: string;
  number: number;
  amount: number;
  dueDate: Date | string | null;
  paid: number;
  remaining: number;
};

function money(value: unknown) {
  return Number(value);
}

export function cuotaBalances(
  installments: Array<{
    id: string;
    number: number;
    amount: unknown;
    dueDate: Date | string | null;
  }>,
  payments: Array<{ amountPaid: unknown; installmentNumber: number | null }>,
): CuotaBalance[] {
  const rows = [...installments]
    .sort((a, b) => a.number - b.number)
    .map((row) => ({
      id: row.id,
      number: row.number,
      amount: money(row.amount),
      dueDate: row.dueDate,
      paid: 0,
      remaining: money(row.amount),
    }));

  for (const payment of payments.filter((item) => item.installmentNumber)) {
    const row = rows.find((item) => item.number === payment.installmentNumber);
    if (!row) {
      continue;
    }
    const take = Math.min(row.remaining, money(payment.amountPaid));
    row.paid += take;
    row.remaining = Number((row.remaining - take).toFixed(2));
  }

  for (const payment of payments.filter((item) => !item.installmentNumber)) {
    let left = money(payment.amountPaid);
    for (const row of rows) {
      if (left <= 0) {
        break;
      }
      const take = Math.min(row.remaining, left);
      row.paid += take;
      row.remaining = Number((row.remaining - take).toFixed(2));
      left = Number((left - take).toFixed(2));
    }
  }

  return rows.map((row) => ({
    ...row,
    paid: Number(row.paid.toFixed(2)),
    remaining: Number(Math.max(0, row.remaining).toFixed(2)),
  }));
}

export function firstOpenCuota(rows: CuotaBalance[]) {
  return rows.find((row) => row.remaining > 0) ?? null;
}
