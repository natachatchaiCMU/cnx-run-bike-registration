const { access } = require('node:fs/promises');
const { join } = require('node:path');
const { createPool } = require('./database');
const { createApp } = require('./server');

async function start() {
  const production = process.env.NODE_ENV === 'production';
  const port = process.env.PORT || '3000';
  const origin = process.env.APP_ORIGIN || (production ? '' : `http://localhost:${port}`);
  const parsedOrigin = URL.parse(origin);
  if (!parsedOrigin || parsedOrigin.origin !== origin || (production && parsedOrigin.protocol !== 'https:')) {
    throw new Error('APP_ORIGIN must be an origin without a trailing slash (HTTPS in production)');
  }
  await access(join(__dirname, 'public', 'index.html'));

  const pool = createPool();
  try {
    await pool.query('SELECT 1 FROM sessions LIMIT 0');
    const app = createApp(pool, { origin, production, trustProxy: process.env.TRUST_PROXY });
    const endpoint = /^\d+$/.test(port) ? Number(port) : port;
    await new Promise((resolve, reject) => {
      app.listen(endpoint, (error) => error ? reject(error) : resolve());
    });
    console.log('CNX Run Bike Registration is ready.');
  } catch (error) {
    await pool.end();
    throw error;
  }
}

start().catch((error) => {
  console.error('Application startup failed:', error.code || error.message);
  process.exitCode = 1;
});
