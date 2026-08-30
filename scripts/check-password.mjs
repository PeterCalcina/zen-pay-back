import { hashPassword, verifyPassword } from '../dist/auth/password.js';

const hashed = await hashPassword('clave-segura-1');
if (hashed === 'clave-segura-1') {
  throw new Error('password was not hashed');
}
if (!(await verifyPassword('clave-segura-1', hashed))) {
  throw new Error('valid password was rejected');
}
if (await verifyPassword('otra-clave', hashed)) {
  throw new Error('invalid password was accepted');
}

console.log('password check ok');
