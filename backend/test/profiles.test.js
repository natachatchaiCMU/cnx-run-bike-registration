const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');
const { createPool } = require('../database');
const { migrate } = require('../migrate');
const { createApp } = require('../server');

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
);

function photoForm(data, { withPhoto = true, mime = 'image/png', content = png } = {}) {
  const form = new FormData();
  for (const [key, value] of Object.entries(data)) form.append(key, value ?? '');
  if (withPhoto) {
    form.append('photo', new Blob([content], { type: mime }), mime === 'image/png' ? 'fixture.png' : 'fixture.jpg');
  }
  return form;
}

test('parent data persists and child profiles are scoped to the authenticated account', async () => {
  assert.match(process.env.DB_NAME || '', /_test$/, 'Tests require a dedicated database ending in _test');
  const pool = createPool();
  const email = () => `fixture-${randomUUID()}@example.test`;
  const ownerEmail = email();
  const otherEmail = email();
  const password = randomUUID();
  const origin = 'https://example.test';

  try {
    await migrate(pool);
    const app = createApp(pool, { origin, production: true });
    const server = await new Promise((resolve, reject) => {
      const listener = app.listen(0, '127.0.0.1', (error) => error ? reject(error) : resolve(listener));
    });
    const root = `http://127.0.0.1:${server.address().port}/api`;

    async function request(path, { method = 'GET', data, form, cookie, requestOrigin = origin } = {}) {
      const headers = { Origin: requestOrigin };
      if (cookie) headers.Cookie = cookie;
      if (data) headers['Content-Type'] = 'application/json';
      const response = await fetch(`${root}${path}`, {
        method,
        headers,
        body: form || (data && JSON.stringify(data)),
      });
      const contentType = response.headers.get('content-type') || '';
      return {
        status: response.status,
        cookie: response.headers.get('set-cookie'),
        type: contentType,
        body: response.status === 204
          ? null
          : contentType.includes('application/json')
            ? await response.json()
            : Buffer.from(await response.arrayBuffer()),
      };
    }

    try {
      const owner = await request('/auth/signup', { method: 'POST', data: { email: ownerEmail, password } });
      assert.equal(owner.status, 201);
      assert.match(owner.cookie, /^__Host-cnx_session=/);
      assert.match(owner.cookie, /; HttpOnly; Secure; SameSite=Lax/);
      const ownerCookie = owner.cookie.split(';')[0];

      const other = await request('/auth/signup', { method: 'POST', data: { email: otherEmail, password } });
      assert.equal(other.status, 201);
      const otherCookie = other.cookie.split(';')[0];

      const parent = {
        firstName: 'ผู้ปกครอง',
        lastName: 'ตัวอย่าง',
        phone: '081-234-5678',
        lineId: 'parent-demo',
        address: 'ที่อยู่สมมติสำหรับทดสอบ',
      };
      assert.equal((await request('/account', { method: 'PUT', data: parent })).status, 401);
      assert.equal((await request('/account', {
        method: 'PUT', cookie: ownerCookie, data: { ...parent, phone: 'หมายเลขไม่ถูกต้อง' },
      })).status, 400);
      assert.equal((await request('/account', {
        method: 'PUT', cookie: ownerCookie, data: { ...parent, phone: '1------2' },
      })).status, 400);
      const savedParent = await request('/account', { method: 'PUT', cookie: ownerCookie, data: parent });
      assert.equal(savedParent.status, 200);
      assert.deepEqual(savedParent.body.account, {
        id: owner.body.account.id,
        email: ownerEmail,
        ...parent,
        hasPhoto: false,
        photoVersion: null,
      });
      const parentWithPhoto = await request('/account', {
        method: 'PUT',
        cookie: ownerCookie,
        form: photoForm(parent),
      });
      assert.equal(parentWithPhoto.status, 200);
      assert.equal(parentWithPhoto.body.account.hasPhoto, true);
      assert.equal(typeof parentWithPhoto.body.account.photoVersion, 'number');
      const parentPhoto = await request('/account/photo', { cookie: ownerCookie });
      assert.equal(parentPhoto.status, 200);
      assert.match(parentPhoto.type, /^image\/png/);
      assert.deepEqual(parentPhoto.body, png);
      const otherParent = await request('/account', {
        method: 'PUT',
        cookie: otherCookie,
        data: { ...parent, firstName: 'อีกบัญชี', lineId: '', address: '' },
      });
      assert.equal(otherParent.status, 200);
      assert.equal(otherParent.body.account.firstName, 'อีกบัญชี');
      assert.equal((await request('/account/photo', { cookie: otherCookie })).status, 404);
      const ownerAccount = await request('/me', { cookie: ownerCookie });
      assert.deepEqual(ownerAccount.body, parentWithPhoto.body);

      const fixture = {
        nickname: 'เด็กสมมติ', bibName: 'น้ำใส', firstName: 'ข้อมูล', lastName: 'ทดสอบ', birthDate: '2022-02-28', gender: 'girl',
      };
      const create = (data, options = {}) => request('/profiles', {
        method: 'POST',
        cookie: ownerCookie,
        form: photoForm(data, options),
        requestOrigin: options.requestOrigin,
      });
      const oversizedPhoto = Buffer.alloc(5 * 1024 * 1024 + 1);
      png.copy(oversizedPhoto);
      assert.equal((await create(fixture, { withPhoto: false })).status, 400);
      assert.equal((await create(fixture, { content: oversizedPhoto })).status, 400);
      assert.equal((await create(fixture, { mime: 'image/jpeg' })).status, 400);
      assert.equal((await create({ ...fixture, birthDate: '2022-02-29' })).status, 400);
      assert.equal((await create({ ...fixture, gender: 'unspecified' })).status, 400);
      assert.equal((await create({ ...fixture, bibName: '' })).status, 400);
      assert.equal((await create({ ...fixture, bibName: 'ABCDEFGHIJKLM' })).status, 400);
      assert.equal((await create({ ...fixture, bibName: 'ชื่อ!' })).status, 400);
      assert.equal((await create({ ...fixture, bibName: 'สมชายใจดีมากๆ' })).status, 201);
      assert.equal((await create(fixture, { requestOrigin: 'https://other.example.test' })).status, 403);
      const created = await create(fixture);
      assert.equal(created.status, 201);
      assert.deepEqual(created.body.profile, {
        id: created.body.profile.id,
        ...fixture,
        team: null,
        hasPhoto: true,
        photoVersion: created.body.profile.photoVersion,
      });
      assert.equal(typeof created.body.profile.photoVersion, 'number');
      const path = `/profiles/${created.body.profile.id}`;

      assert.equal((await request(path)).status, 401);
      const otherList = await request('/profiles', { cookie: otherCookie });
      assert.equal(otherList.status, 200);
      assert.deepEqual(otherList.body.profiles, []);
      assert.equal((await request(path, { cookie: otherCookie })).status, 404);
      assert.equal((await request(`${path}/photo`, { cookie: otherCookie })).status, 404);
      assert.equal((await request(path, {
        method: 'PUT', cookie: otherCookie, data: { ...fixture, nickname: 'ไม่ควรบันทึก' },
      })).status, 404);

      const original = await request(path, { cookie: ownerCookie });
      assert.equal(original.status, 200);
      assert.deepEqual(original.body, created.body);
      const childPhoto = await request(`${path}/photo`, { cookie: ownerCookie });
      assert.equal(childPhoto.status, 200);
      assert.match(childPhoto.type, /^image\/png/);
      assert.deepEqual(childPhoto.body, png);
      assert.equal((await request(path, { method: 'PUT', cookie: ownerCookie, data: fixture })).status, 200);

      assert.equal((await request('/auth/logout', { method: 'POST', cookie: ownerCookie, data: {} })).status, 204);
      assert.equal((await request(path, { cookie: ownerCookie })).status, 401);
      const login = await request('/auth/login', { method: 'POST', data: { email: ownerEmail, password } });
      assert.equal(login.status, 200);
      assert.deepEqual(login.body, parentWithPhoto.body);
      const signedInAgain = await request('/me', { cookie: login.cookie.split(';')[0] });
      assert.deepEqual(signedInAgain.body, parentWithPhoto.body);
    } finally {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  } finally {
    try {
      await pool.execute('DELETE FROM accounts WHERE email IN (?, ?)', [ownerEmail, otherEmail]);
    } finally {
      await pool.end();
    }
  }
});
