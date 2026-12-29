const { join } = require('node:path');
const cookieParser = require('cookie-parser');
const express = require('express');
const helmet = require('helmet');
const { accountProfile } = require('./account-profile');
const { accounts } = require('./accounts');
const { profiles } = require('./profiles');
const { HttpError } = require('./validation');

function createApp(pool, { origin, production = false, trustProxy }) {
  const app = express();
  if (trustProxy) app.set('trust proxy', trustProxy);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", 'data:', 'blob:'],
        ...(production ? {} : { upgradeInsecureRequests: null }),
      },
    },
    strictTransportSecurity: production ? undefined : false,
  }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'POST' || req.method === 'PUT') {
      if (req.get('Origin') && req.get('Origin') !== origin) {
        throw new HttpError(403, 'ไม่อนุญาตให้ส่งคำขอจากเว็บไซต์อื่น');
      }
      if (!req.is('application/json') && !req.is('multipart/form-data')) {
        throw new HttpError(415, 'คำขอต้องเป็น JSON หรือ multipart form data');
      }
    }
    next();
  }, express.json({ limit: '8kb' }), cookieParser());

  const { router, requireAccount } = accounts(pool, { production, trustProxy });
  app.use('/api/auth', router);
  app.get('/api/me', requireAccount, (req, res) => res.json({ account: req.account }));
  app.use('/api/account', requireAccount, accountProfile(pool));
  app.use('/api/profiles', requireAccount, profiles(pool));
  app.use('/api', (req, res) => res.status(404).json({ error: 'ไม่พบรายการที่ขอ' }));

  app.use(express.static(join(__dirname, 'public')));
  app.use((req, res) => res.status(404).type('text').send('ไม่พบหน้าที่ขอ'));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof HttpError) return res.status(error.status).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'รูปแบบ JSON ไม่ถูกต้อง' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'ข้อมูลที่ส่งมีขนาดใหญ่เกินไป' });
    if (error.status === 400 || error.status === 415) {
      return res.status(error.status).json({ error: 'รูปแบบคำขอไม่ถูกต้อง' });
    }
    console.error('Request failed:', req.method, error.code || error.name);
    return res.status(500).json({ error: 'ระบบขัดข้อง กรุณาลองใหม่อีกครั้ง' });
  });
  return app;
}

module.exports = { createApp };
