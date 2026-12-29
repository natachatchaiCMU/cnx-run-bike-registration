const { createHash, randomBytes } = require('node:crypto');
const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const { hashPassword, checkPassword } = require('./password');
const { HttpError, validate, signup, login } = require('./validation');

const sessionSeconds = 7 * 24 * 60 * 60;
const tokenHash = (token) => createHash('sha256').update(token).digest();
const accountFields = `accounts.id, accounts.email,
  accounts.parent_first_name AS firstName, accounts.parent_last_name AS lastName,
  accounts.parent_phone AS phone, accounts.parent_line_id AS lineId,
  accounts.parent_address AS address,
  accounts.parent_photo IS NOT NULL AS hasPhoto,
  UNIX_TIMESTAMP(accounts.parent_photo_updated_at) * 1000 AS photoVersion`;
function publicAccount({ password_hash, hasPhoto, photoVersion, ...account }) {
  return {
    ...account,
    hasPhoto: Boolean(hasPhoto),
    photoVersion: photoVersion ? Number(photoVersion) : null,
  };
}

function accounts(pool, { production, trustProxy }) {
  const router = Router();
  const cookieName = production ? '__Host-cnx_session' : 'cnx_session';
  const cookieOptions = { httpOnly: true, secure: production, sameSite: 'lax', path: '/' };
  const throttle = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    validate: { xForwardedForHeader: Boolean(trustProxy), forwardedHeader: false },
    message: { error: 'ลองเข้าสู่ระบบหรือสมัครสมาชิกหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่' },
  });

  function requestToken(req) {
    const token = req.cookies[cookieName];
    return typeof token === 'string' && /^[\w-]{43}$/.test(token) ? tokenHash(token) : null;
  }

  async function newSession(db, accountId, req) {
    const oldToken = requestToken(req);
    if (oldToken) await db.execute('DELETE FROM sessions WHERE token_hash = ?', [oldToken]);
    const token = randomBytes(32).toString('base64url');
    await db.execute(
      'INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, TIMESTAMPADD(SECOND, ?, UTC_TIMESTAMP()))',
      [tokenHash(token), accountId, sessionSeconds],
    );
    return token;
  }

  const pruneSessions = () => pool.execute('DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()');
  const setCookie = (res, token) => res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionSeconds * 1000 });

  async function requireAccount(req, res, next) {
    const token = requestToken(req);
    const [rows] = token ? await pool.execute(
      `SELECT ${accountFields}
       FROM sessions JOIN accounts ON accounts.id = sessions.account_id
       WHERE sessions.token_hash = ? AND sessions.expires_at > UTC_TIMESTAMP()`,
      [token],
    ) : [[]];
    if (!rows.length) throw new HttpError(401, 'กรุณาเข้าสู่ระบบ');
    req.account = publicAccount(rows[0]);
    next();
  }

  router.post('/signup', throttle, async (req, res) => {
    const { email, password } = validate(signup, req.body);
    const hash = await hashPassword(password);
    await pruneSessions();
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute(
        'INSERT INTO accounts (email, password_hash) VALUES (?, ?)', [email, hash],
      );
      const token = await newSession(connection, result.insertId, req);
      await connection.commit();
      setCookie(res, token).status(201).json({
        account: {
          id: result.insertId,
          email,
          firstName: null,
          lastName: null,
          phone: null,
          lineId: null,
          address: null,
          hasPhoto: false,
          photoVersion: null,
        },
      });
    } catch (error) {
      await connection.rollback();
      if (error.code === 'ER_DUP_ENTRY') {
        throw new HttpError(409, 'ไม่สามารถสมัครด้วยอีเมลนี้ได้ ลองเข้าสู่ระบบหรือใช้อีเมลอื่น');
      }
      throw error;
    } finally {
      connection.release();
    }
  });

  router.post('/login', throttle, async (req, res) => {
    const { email, password } = validate(login, req.body);
    const [rows] = await pool.execute(
      `SELECT ${accountFields}, accounts.password_hash FROM accounts WHERE accounts.email = ?`, [email],
    );
    const account = rows[0];
    if (!(await checkPassword(password, account?.password_hash)) || !account) {
      throw new HttpError(401, 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }
    await pruneSessions();
    const token = await newSession(pool, account.id, req);
    setCookie(res, token).json({ account: publicAccount(account) });
  });

  router.post('/logout', async (req, res) => {
    const token = requestToken(req);
    if (token) await pool.execute('DELETE FROM sessions WHERE token_hash = ?', [token]);
    res.clearCookie(cookieName, cookieOptions).sendStatus(204);
  });

  return { router, requireAccount };
}

module.exports = { accountFields, accounts, publicAccount };
