const { z } = require('zod');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function validate(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) throw new HttpError(400, result.error.issues[0].message);
  return result.data;
}

const email = z.string({ error: 'กรุณากรอกอีเมล' }).trim().toLowerCase()
  .max(254, 'อีเมลยาวเกินไป')
  .pipe(z.email({ error: 'กรุณากรอกอีเมลให้ถูกต้อง' }));
const password = z.string({ error: 'กรุณากรอกรหัสผ่าน' })
  .max(128, 'รหัสผ่านต้องไม่เกิน 128 อักขระ');
const signup = z.object({ email, password: password.min(12, 'รหัสผ่านต้องมีอย่างน้อย 12 อักขระ') });
const login = z.object({ email, password: password.min(1, 'กรุณากรอกรหัสผ่าน') });

const name = (label) => z.string({ error: `กรุณากรอก${label}` }).trim()
  .min(1, `กรุณากรอก${label}`).max(80, `${label}ต้องไม่เกิน 80 อักขระ`);
const optionalText = (label, length) => z.string({ error: `กรุณากรอก${label}ให้ถูกต้อง` }).trim()
  .max(length, `${label}ต้องไม่เกิน ${length} อักขระ`).optional().transform((value) => value || null);
const parentProfile = z.object({
  firstName: name('ชื่อจริง'),
  lastName: name('นามสกุล'),
  phone: z.string({ error: 'กรุณากรอกเบอร์โทรศัพท์' }).trim()
    .min(8, 'เบอร์โทรศัพท์ต้องมีอย่างน้อย 8 ตัวเลข')
    .max(20, 'เบอร์โทรศัพท์ยาวเกินไป')
    .regex(/^\+?[0-9][0-9 -]*$/, 'เบอร์โทรศัพท์ใช้ได้เฉพาะตัวเลข ช่องว่าง เครื่องหมาย + และ -')
    .refine((value) => value.replace(/\D/g, '').length >= 8, 'เบอร์โทรศัพท์ต้องมีอย่างน้อย 8 ตัวเลข')
    .refine((value) => value.replace(/\D/g, '').length <= 15, 'เบอร์โทรศัพท์ต้องไม่เกิน 15 ตัวเลข'),
  lineId: optionalText('LINE ID', 80),
  address: optionalText('ที่อยู่', 500),
});
const todayInThailand = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok', dateStyle: 'short' });
const bibNameMaxLength = 12;
// Thai above/below vowels and tone marks sit on a base letter, so they do not take extra space on the bib.
const graphemeLength = (value) => [...value.replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '')].length;
const bibName = z.string({ error: 'กรุณากรอกชื่อติดป้าย' }).trim()
  .min(1, 'กรุณากรอกชื่อติดป้าย')
  .refine((value) => graphemeLength(value) <= bibNameMaxLength, `ชื่อติดป้ายต้องไม่เกิน ${bibNameMaxLength} ตัวอักษร`)
  .refine((value) => /^[\u0E00-\u0E7FA-Za-z0-9 .-]+$/.test(value), 'ชื่อติดป้ายใช้ได้เฉพาะภาษาไทย ภาษาอังกฤษ ตัวเลข ช่องว่าง จุด และขีด');
const profile = z.object({
  nickname: name('ชื่อเล่น'),
  bibName,
  firstName: name('ชื่อจริง'),
  lastName: name('นามสกุล'),
  birthDate: z.iso.date({ error: 'กรุณากรอกวันเกิดให้ถูกต้อง' })
    .refine((date) => date >= '1000-01-01', 'กรุณากรอกวันเกิดให้ถูกต้อง')
    .refine((date) => date <= todayInThailand.format(new Date()), 'วันเกิดต้องไม่เป็นวันในอนาคต'),
  gender: z.enum(['boy', 'girl'], { error: 'กรุณาเลือกเพศ' }),
  team: z.string({ error: 'กรุณากรอกชื่อทีมให้ถูกต้อง' }).trim()
    .max(80, 'ชื่อทีมต้องไม่เกิน 80 อักขระ').optional().transform((value) => value || null),
});

function profileId(value) {
  const id = Number(value);
  if (!/^[1-9][0-9]{0,9}$/.test(value) || id > 4294967295) {
    throw new HttpError(404, 'ไม่พบโปรไฟล์เด็ก');
  }
  return id;
}

module.exports = { HttpError, validate, signup, login, parentProfile, profile, profileId };
