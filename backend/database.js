const mysql = require('mysql2/promise');

function databaseOptions(env = process.env) {
  const required = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
  const missing = required.filter((name) => !env[name]);
  if (missing.length) throw new Error(`Missing database configuration: ${missing.join(', ')}`);

  const port = Number(env.DB_PORT || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid TCP port');
  }

  return {
    host: env.DB_HOST,
    port,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    charset: 'utf8mb4',
    dateStrings: true,
    connectionLimit: 4,
    queueLimit: 32,
  };
}

function createPool(env) {
  return mysql.createPool(databaseOptions(env));
}

module.exports = { createPool };
