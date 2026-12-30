# แผนการทดสอบ

## เป้าหมาย

- ป้องกันข้อมูลข้ามบัญชี
- ตรวจว่าข้อมูลคงอยู่จริงใน MariaDB
- ตรวจ flow หลักบนทุกขนาดหน้าจอ
- ตรวจเงื่อนไขธุรกิจที่ backend ไม่ใช่เฉพาะ UI
- ใช้ข้อมูลสมมติเท่านั้น

## คำสั่งปัจจุบัน

เตรียมฐานข้อมูลทดสอบที่ชื่อลงท้ายด้วย `_test` และตั้งค่า `backend/.env.test`

```sh
npm --prefix backend test
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium webkit
npm --prefix frontend test
```

ห้ามใช้ฐานข้อมูล production หรือข้อมูลบุคคลจริงในการทดสอบ

เมื่อรัน backend tests และ Docker ในงานเดียวกัน ต้องใช้คนละ shell หรือ clear `DB_PASSWORD` ก่อนรัน Compose เพราะ environment ของ shell มีลำดับสูงกว่า `.env.docker`

## ชุดทดสอบที่มีแล้ว

### Backend API

ไฟล์ [`backend/test/profiles.test.js`](../backend/test/profiles.test.js)

- สมัครบัญชีและสร้าง session
- บันทึกและแก้ข้อมูลผู้ปกครอง
- รูปผู้ปกครองไม่บังคับ
- รูปนักแข่งบังคับ
- ตรวจ JPEG/PNG จาก MIME และ file signature
- เพิ่มนักแข่งสองโปรไฟล์
- แก้โปรไฟล์หนึ่งโดยไม่เปลี่ยนอีกโปรไฟล์
- ออกจากระบบและเข้าใหม่แล้วข้อมูลยังอยู่
- ป้องกันอีกบัญชีอ่านและแก้ข้อมูล
- ป้องกันอีกบัญชีเปิด URL รูป

### Frontend end-to-end

| ไฟล์ | ขอบเขต |
| --- | --- |
| [`parent-flow.spec.js`](../frontend/tests/parent-flow.spec.js) | สมัครบัญชี ข้อมูลผู้ปกครอง รูป นักแข่งสองคน persistence และเลือก/สลับนักแข่ง |
| [`responsive.spec.js`](../frontend/tests/responsive.spec.js) | การ์ดรายการ หน้ารายละเอียด แกลเลอรี คีย์บอร์ด และ horizontal overflow |
| [`save-feedback.spec.js`](../frontend/tests/save-feedback.spec.js) | Validation, slow request, duplicate submit, overlay, toast, failure และ retry |
| [`fonts.spec.js`](../frontend/tests/fonts.spec.js) | Kanit/Sarabun การตัดบรรทัด และภาษาไทยที่ 320px |

## Browser matrix

| Project | การใช้งาน |
| --- | --- |
| Chromium จำลอง Chrome Android | Mobile Chrome behavior |
| WebKit จำลอง Safari iPhone | Mobile Safari behavior |
| WebKit จำลอง Safari iPad | Tablet Safari behavior |
| Chromium Desktop | Desktop browser behavior |

Viewport บังคับ:

- 320 × 720
- 390 × 844
- 768 × 1024
- 1024 × 768
- 1440 × 900
- 844 × 390

ชุดอัตโนมัติเป็น browser/device simulation ไม่ใช่อุปกรณ์จริง ควรตรวจ iPhone, iPad และ Android จริงก่อน production

## Acceptance ปัจจุบัน

### Authentication

- สมัครด้วยอีเมลใหม่สำเร็จและเข้าใช้ทันที
- อีเมลซ้ำไม่สร้างบัญชีเพิ่ม
- รหัสผ่านสั้นกว่า 12 อักขระถูกปฏิเสธ
- Login ผิดไม่เปิดเผยว่าอีเมลมีอยู่หรือไม่
- Logout ทำให้ session เดิมใช้ไม่ได้

### Parent/Athlete ownership

- บัญชีเดียวเพิ่มนักแข่งอย่างน้อยสองคนได้
- ข้อมูลยังอยู่หลัง login ใหม่
- แก้คนหนึ่งไม่เปลี่ยนอีกคน
- บัญชีอื่นได้ `404` เมื่อใช้ id โดยตรง
- บัญชีอื่นอ่านรูปไม่ได้

### Upload

- JPEG และ PNG ที่ถูกต้องผ่าน
- MIME ถูกแต่ signature ผิดถูกปฏิเสธ
- ไฟล์เกิน 5 MB ถูกปฏิเสธ
- รูปผู้ปกครองลบได้
- นักแข่งไม่มีรูปไม่สามารถบันทึกหรือเลือกสมัคร

### Save feedback

- Form ไม่ผ่าน validation ไม่เปิด overlay และไม่ส่ง request
- Request ช้าแสดง `กำลังบันทึก…`
- Submit ซ้ำส่ง request ครั้งเดียว
- สำเร็จแล้ว overlay ปิดและ toast หายภายในประมาณ 3 วินาที
- API failure ปิด overlay เก็บค่าเดิม และ retry ได้

### Responsive/accessibility

- ไม่มี horizontal overflow ทุก viewport
- ปุ่มสำคัญใช้ keyboard ได้
- Focus indicator มองเห็น
- Toast และ loading ประกาศผ่าน live region โดยไม่ย้าย focus
- รูปมี alt text ที่เหมาะสม
- รายละเอียดรายการเปิดหน้าแยกและย้อนกลับได้

## ชุดทดสอบที่ต้องเพิ่มในระยะทีมงาน

- สมาชิกทีมอื่นเปิด event ที่ไม่มีสิทธิ์ไม่ได้
- Draft ไม่ปรากฏใน public endpoint
- Publish ไม่ผ่านเมื่อขาดปก วันแข่ง เวลาเปิด/ปิด หรือรุ่น
- `registrationOpens < registrationCloses`
- เรียงแกลเลอรีและลบรูปไม่กระทบรายการอื่น
- Preview แสดงข้อมูลเดียวกับที่จะ publish
- PDF ผิดชนิดหรือเกินขนาดถูกปฏิเสธ
- แก้ event หนึ่งไม่เปลี่ยน event อื่น

## ชุดทดสอบที่ต้องเพิ่มในระยะใบสมัคร

- อายุอยู่ก่อน ตรง และหลังขอบช่วง
- แสดงอายุ `ปี.เดือน` ถูกต้อง
- รุ่นเต็มถูกปฏิเสธที่ backend
- สอง request แย่งที่นั่งสุดท้ายสำเร็จเพียงหนึ่งรายการ
- ป้องกันสมัครซ้ำ
- Snapshot ไม่เปลี่ยนเมื่อแก้โปรไฟล์หรือราคา
- กติกาเวอร์ชันที่ยอมรับถูกเก็บ
- Public list ไม่แสดงผู้ที่ยังไม่ยืนยันหรือไม่ยินยอม
- Public list ไม่มีวันเกิดหรือข้อมูลติดต่อ

## ชุดทดสอบการชำระเงิน

ยังไม่กำหนดจนกว่าจะยืนยัน payment flow จากนั้นต้องครอบคลุม:

- ชำระสำเร็จ/ไม่สำเร็จ
- Callback ซ้ำ
- ยอดไม่ตรง
- หลักฐานผิดประเภท
- หมดเวลาชำระและคืนที่นั่ง
- ยืนยัน/ปฏิเสธโดยทีมงานพร้อม audit log

## ก่อน deploy production

- Backend tests ผ่าน
- Frontend build ผ่าน
- Playwright suite ผ่านทุก project
- Migration ทดสอบกับสำเนาฐานข้อมูล
- ตรวจ HTTPS, Secure cookie และ CSP
- ทดสอบ backup/restore
- ตรวจบนอุปกรณ์จริง
- ตรวจว่าไม่มี secret หรือข้อมูลจริงใน repository

