import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const envFile = fileURLToPath(new URL('../backend/.env.test', import.meta.url));
if (existsSync(envFile)) loadEnvFile(envFile);
if (!/_test$/.test(process.env.DB_NAME || '')) {
  throw new Error('Tests require a dedicated database ending in _test');
}

const port = '43152';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  use: { baseURL },
  projects: [
    { name: 'Chrome Android จำลอง', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
    { name: 'Safari iPhone จำลอง', use: { ...devices['iPhone 13'] } },
    { name: 'Safari iPad จำลอง', use: { ...devices['iPad Pro 11'] } },
    { name: 'Chrome Desktop', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm --prefix ../backend run db:migrate && npm --prefix ../backend start',
    env: { PORT: port, APP_ORIGIN: baseURL, NODE_ENV: 'test' },
    url: baseURL,
  },
});
