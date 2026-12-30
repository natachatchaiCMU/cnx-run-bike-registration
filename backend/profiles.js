const { Router } = require('express');
const { photoUpload, validatedPhoto } = require('./photo-upload');
const { HttpError, validate, profile, profileId } = require('./validation');

const fields = `id, nickname, bib_name AS bibName, first_name AS firstName, last_name AS lastName,
  birth_date AS birthDate, gender, team, photo IS NOT NULL AS hasPhoto,
  UNIX_TIMESTAMP(photo_updated_at) * 1000 AS photoVersion`;
const notFound = () => new HttpError(404, 'ไม่พบโปรไฟล์เด็ก');
const profileRow = ({ hasPhoto, photoVersion, ...row }) => ({
  ...row,
  hasPhoto: Boolean(hasPhoto),
  photoVersion: photoVersion ? Number(photoVersion) : null,
});

function profiles(pool) {
  const router = Router();

  router.get('/', async (req, res) => {
    const [rows] = await pool.execute(
      `SELECT ${fields} FROM profiles WHERE account_id = ? ORDER BY id`, [req.account.id],
    );
    res.json({ profiles: rows.map(profileRow) });
  });

  router.get('/:id/photo', async (req, res) => {
    const [rows] = await pool.execute(
      'SELECT photo, photo_mime AS mime FROM profiles WHERE id = ? AND account_id = ?',
      [profileId(req.params.id), req.account.id],
    );
    if (!rows[0]?.photo) return res.status(404).json({ error: 'ไม่พบรูปเด็ก' });
    res.type(rows[0].mime).send(rows[0].photo);
  });

  router.get('/:id', async (req, res) => {
    const [rows] = await pool.execute(
      `SELECT ${fields} FROM profiles WHERE id = ? AND account_id = ?`,
      [profileId(req.params.id), req.account.id],
    );
    if (!rows.length) throw notFound();
    res.json({ profile: profileRow(rows[0]) });
  });

  router.post('/', photoUpload, async (req, res) => {
    const data = validate(profile, req.body);
    const photo = validatedPhoto(req.file, true);
    const { nickname, bibName, firstName, lastName, birthDate, gender, team } = data;
    const [result] = await pool.execute(
      `INSERT INTO profiles
       (account_id, nickname, bib_name, first_name, last_name, birth_date, gender, team, photo, photo_mime, photo_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3))`,
      [req.account.id, nickname, bibName, firstName, lastName, birthDate, gender, team, photo.data, photo.mime],
    );
    const [rows] = await pool.execute(`SELECT ${fields} FROM profiles WHERE id = ?`, [result.insertId]);
    res.status(201).json({ profile: profileRow(rows[0]) });
  });

  router.put('/:id', photoUpload, async (req, res) => {
    const id = profileId(req.params.id);
    const [existingRows] = await pool.execute(
      'SELECT photo IS NOT NULL AS hasPhoto FROM profiles WHERE id = ? AND account_id = ?',
      [id, req.account.id],
    );
    if (!existingRows.length) throw notFound();
    const photo = validatedPhoto(req.file, !existingRows[0].hasPhoto);
    const data = validate(profile, req.body);
    const { nickname, bibName, firstName, lastName, birthDate, gender, team } = data;
    const photoSql = photo ? ', photo = ?, photo_mime = ?, photo_updated_at = UTC_TIMESTAMP(3)' : '';
    const parameters = [nickname, bibName, firstName, lastName, birthDate, gender, team];
    if (photo) parameters.push(photo.data, photo.mime);
    parameters.push(id, req.account.id);
    await pool.execute(
      `UPDATE profiles SET nickname = ?, bib_name = ?, first_name = ?, last_name = ?, birth_date = ?, gender = ?, team = ?
       ${photoSql}
       WHERE id = ? AND account_id = ?`,
      parameters,
    );
    const [rows] = await pool.execute(
      `SELECT ${fields} FROM profiles WHERE id = ? AND account_id = ?`, [id, req.account.id],
    );
    res.json({ profile: profileRow(rows[0]) });
  });

  return router;
}

module.exports = { profiles };
