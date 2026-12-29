const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const derive = promisify(scrypt);
const options = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const version = 'scrypt-v1';
const dummyHash = `${version}$${randomBytes(16).toString('hex')}$${'00'.repeat(64)}`;

async function hashPassword(password) {
  const salt = randomBytes(16);
  const digest = await derive(password, salt, 64, options);
  return `${version}$${salt.toString('hex')}$${digest.toString('hex')}`;
}

async function checkPassword(password, stored = dummyHash) {
  const [algorithm, salt, digest] = stored.split('$');
  if (algorithm !== version || !/^[0-9a-f]{32}$/.test(salt) || !/^[0-9a-f]{128}$/.test(digest)) {
    throw new Error('Invalid stored password hash');
  }
  const candidate = await derive(password, Buffer.from(salt, 'hex'), 64, options);
  return timingSafeEqual(candidate, Buffer.from(digest, 'hex'));
}

module.exports = { hashPassword, checkPassword };
