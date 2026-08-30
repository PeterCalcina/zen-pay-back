import { isDueSoon, liveDebtStatus, nextOpenDueDate } from './debt-status.js';

const yesterday = new Date();
yesterday.setDate(yesterday.getDate() - 1);
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);

if (liveDebtStatus(100, 200, yesterday) !== 'OVERDUE') {
  throw new Error('deuda suelta vencida tiene que ser OVERDUE aunque nadie la toque');
}

const next = nextOpenDueDate(50, yesterday, [
  { remaining: 0, dueDate: yesterday },
  { remaining: 50, dueDate: tomorrow },
]);
if (new Date(next as Date).toDateString() !== tomorrow.toDateString()) {
  throw new Error('la próxima fecha es la cuota abierta, no la ya pagada');
}

if (liveDebtStatus(50, 200, yesterday, [
  { remaining: 0, dueDate: yesterday },
  { remaining: 50, dueDate: tomorrow },
]) === 'OVERDUE') {
  throw new Error('si la cuota abierta no venció, no está atrasada');
}

const mixed = nextOpenDueDate(100, yesterday, [
  { remaining: 50, dueDate: null },
  { remaining: 50, dueDate: tomorrow },
]);
if (new Date(mixed as Date).toDateString() !== tomorrow.toDateString()) {
  throw new Error('cuota sin fecha no hereda la de otra');
}

if (nextOpenDueDate(50, yesterday, [{ remaining: 50, dueDate: null }]) != null) {
  throw new Error('si la cuota abierta no tiene fecha, no hay vencimiento');
}

if (!isDueSoon(tomorrow) || isDueSoon(yesterday)) {
  throw new Error('esta semana = de hoy a 7 días, no las vencidas');
}

console.log('ok');
