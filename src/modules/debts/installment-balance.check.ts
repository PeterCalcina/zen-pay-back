import { cuotaBalances, firstOpenCuota } from './installment-balance.js';

const two = [
  { id: 'a', number: 1, amount: 100, dueDate: null },
  { id: 'b', number: 2, amount: 100, dueDate: null },
];

const afterFifty = cuotaBalances(two, [{ amountPaid: 50, installmentNumber: 1 }]);
if (afterFifty[0].remaining !== 50 || afterFifty[1].remaining !== 100) {
  throw new Error('50 en cuota 1 debe dejar 50 y 100');
}

const loose = cuotaBalances(two, [{ amountPaid: 50, installmentNumber: null }]);
if (loose[0].remaining !== 50 || firstOpenCuota(loose)?.number !== 1) {
  throw new Error('cobro suelto va a la primera cuota abierta');
}

console.log('ok');
