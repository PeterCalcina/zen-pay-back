import { splitInstallments } from '../dist/src/modules/debts/split-installments.js';

const three = splitInstallments(100, 3);
if (three[0] !== 33.33 || three[1] !== 33.33 || three[2] !== 33.34) {
  throw new Error(`expected 33.33/33.33/33.34, got ${three}`);
}
const even = splitInstallments(90, 3);
if (even.some((value) => value !== 30)) {
  throw new Error(`expected 30/30/30, got ${even}`);
}
const one = splitInstallments(12.5, 1);
if (one[0] !== 12.5) {
  throw new Error(`expected 12.5, got ${one}`);
}

console.log('split check ok');
