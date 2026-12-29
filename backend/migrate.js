const { readFile, readdir } = require('node:fs/promises');
const { join } = require('node:path');
const { createPool } = require('./database');

async function migrate(pool) {
  const directory = join(__dirname, 'migrations');
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = await readFile(join(directory, file), 'utf8');
    for (const statement of sql.split(';').map((part) => part.trim()).filter(Boolean)) {
      await pool.query(statement);
    }
  }
}

if (require.main === module) {
  (async () => {
    const pool = createPool();
    try {
      await migrate(pool);
      console.log('Database schema is ready.');
    } finally {
      await pool.end();
    }
  })().catch((error) => {
    console.error('Database migration failed:', error.code || error.message);
    process.exitCode = 1;
  });
}

module.exports = { migrate };
