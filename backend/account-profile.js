const { Router } = require('express');
const { accountFields, publicAccount } = require('./accounts');
const { photoUpload, validatedPhoto } = require('./photo-upload');
const { HttpError, validate, parentProfile } = require('./validation');

function accountProfile(pool) {
  const router = Router();

  router.get('/photo', async (req, res) => {
    const [rows] = await pool.execute(
      'SELECT parent_photo AS photo, parent_photo_mime AS mime FROM accounts WHERE id = ?',
      [req.account.id],
    );
    if (!rows[0]?.photo) return res.status(404).json({ error: 'ไม่พบรูปผู้ปกครอง' });
    res.type(rows[0].mime).send(rows[0].photo);
  });

  router.put('/', photoUpload, async (req, res) => {
    const data = validate(parentProfile, req.body);
    const photo = validatedPhoto(req.file);
    const removePhoto = req.body.removePhoto === true || req.body.removePhoto === 'true';
    if (photo && removePhoto) {
      throw new HttpError(400, 'ไม่สามารถเพิ่มและลบรูปพร้อมกันได้');
    }
    const { firstName, lastName, phone, lineId, address } = data;
    const photoSql = photo
      ? ', parent_photo = ?, parent_photo_mime = ?, parent_photo_updated_at = UTC_TIMESTAMP(3)'
      : removePhoto
        ? ', parent_photo = NULL, parent_photo_mime = NULL, parent_photo_updated_at = NULL'
        : '';
    const parameters = [firstName, lastName, phone, lineId, address];
    if (photo) parameters.push(photo.data, photo.mime);
    parameters.push(req.account.id);
    await pool.execute(
      `UPDATE accounts
       SET parent_first_name = ?, parent_last_name = ?, parent_phone = ?, parent_line_id = ?, parent_address = ?
       ${photoSql}
       WHERE id = ?`,
      parameters,
    );
    const [rows] = await pool.execute(`SELECT ${accountFields} FROM accounts WHERE accounts.id = ?`, [req.account.id]);
    res.json({ account: publicAccount(rows[0]) });
  });

  return router;
}

module.exports = { accountProfile };
