# CNX Run Bike Registration

ระบบสมัครแข่งขันจักรยานขาไถภาษาไทยที่รองรับมือถือ แท็บเล็ต และคอมพิวเตอร์ โดยออกแบบให้ใช้งานบนมือถือได้สะดวก งานชุดแรกเปิดให้ผู้ปกครองสร้างบัญชีและใช้งานได้ทันทีโดยไม่ต้องยืนยันอีเมลหรือกรอก OTP บันทึกและแก้ไขชื่อ นามสกุล เบอร์โทรศัพท์ LINE ID ที่อยู่ และรูปผู้ปกครอง (ไม่บังคับ) เพื่อใช้ซ้ำ เพิ่มและแก้ไขโปรไฟล์นักแข่งได้หลายคนโดยบังคับรูปนักแข่ง และเลือกใช้โปรไฟล์จากการ์ด **รายการตัวอย่าง → สมัครนักแข่ง** โดยไม่ต้องกรอกข้อมูลซ้ำ การเลือกนักแข่งยังไม่สร้างใบสมัครหรือจองที่นั่ง

## เอกสารโครงการ

- [ข้อกำหนดระบบ](docs/REQUIREMENTS.md)
- [บันทึกการตัดสินใจ](docs/DECISIONS.md)
- [แบบจำลองข้อมูล](docs/DATA_MODEL.md)
- [API Contract](docs/API_CONTRACT.md)
- [แผนการทดสอบ](docs/TEST_PLAN.md)
- [แผนพัฒนา](docs/DEVELOPMENT_PLAN.md)
- [คู่มือทีมพัฒนา](docs/AGENTS.md)

ชุดเทคโนโลยีที่ยืนยันแล้วสำหรับงานนี้: Vue + Vite ใน `frontend/`, Express บน Node.js **24.24.0** ใน `backend/` และ MariaDB **10.11.19** ตามแพ็กเกจ HostAtom ผ่าน Plesk (ไม่ต้องใช้ Docker) Express ให้บริการเว็บและ API จากโดเมนเดียวกัน เดโมใน [`docs/prototype/`](docs/prototype/) ใช้อ้างอิงหน้าจอและขั้นตอนเท่านั้น

## เปิดระบบในเครื่องด้วย Docker

วิธีนี้ใช้ Docker เฉพาะการพัฒนาในเครื่อง การติดตั้งบน HostAtom/Plesk ยังใช้ Node.js และ MariaDB ของ Plesk โดยตรง

1. คัดลอก [`.env.docker.example`](.env.docker.example) เป็น `.env.docker` แล้วเปลี่ยน `DB_PASSWORD` เป็นรหัสผ่านสำหรับการพัฒนาในเครื่อง ไฟล์ `.env.docker` จะไม่ถูก commit
2. จากราก repo รัน:

   ```sh
   docker compose --env-file .env.docker up --build -d
   docker compose --env-file .env.docker ps
   ```

3. เปิด [http://localhost:3000](http://localhost:3000) ฐานข้อมูลจากเครื่องมือภายนอกเชื่อมต่อได้ที่ `127.0.0.1:3307` โดยใช้ database `cnx_run_bike`, username `cnx_app` และรหัสผ่านจาก `.env.docker` พอร์ต `3307` ช่วยไม่ให้ชนกับ MariaDB ที่ติดตั้งในเครื่อง
4. หยุดระบบด้วย `docker compose --env-file .env.docker down` ข้อมูลยังคงอยู่ใน Docker volume หากต้องการล้างข้อมูลสมมติทั้งหมดแล้วเริ่มใหม่ ให้ใช้ `docker compose --env-file .env.docker down --volumes`

## เปิดระบบในเครื่อง

1. ใช้ Node.js 24.24.0 พร้อม npm และ MariaDB 10.11 สร้างฐานข้อมูลสำหรับแอปด้วย `utf8mb4` และผู้ใช้ฐานข้อมูลที่เข้าถึงเฉพาะฐานข้อมูลนี้ได้
2. คัดลอก [`backend/.env.example`](backend/.env.example) เป็น `backend/.env` แล้วกรอก `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` ให้ตรงกับฐานข้อมูลในเครื่อง ไม่ commit ไฟล์ `.env` หรือรหัสผ่าน
3. จากราก repo รัน:

   ```sh
   npm --prefix backend ci
   npm --prefix frontend ci
   npm --prefix frontend run build
   npm --prefix backend run db:migrate
   npm --prefix backend start
   ```

4. เปิด [http://localhost:3000](http://localhost:3000) กด **เข้าสู่ระบบ → สมัครสมาชิก** หรือเริ่มจาก **สมัครนักแข่ง** ในการ์ดตัวอย่าง หากเปลี่ยนพอร์ตหรือชื่อโฮสต์ ให้ตั้ง `PORT` และ `APP_ORIGIN` ให้ตรงกับ URL ที่เปิดเว็บ

## ติดตั้งบน HostAtom / Plesk

ขั้นตอนนี้ใช้ Plesk บน Linux และ Node.js Toolkit ของแพ็กเกจที่ยืนยันไว้

1. เปิดใช้งาน SSL/TLS และตั้งค่า redirect จาก HTTP ไป HTTPS สำหรับโดเมนที่จะใช้จริง
2. ใน **Databases → Add Database** สร้างฐานข้อมูลและผู้ใช้ที่มีสิทธิ์เฉพาะฐานข้อมูลนี้ จด hostname และพอร์ตจาก Plesk แล้วเปิด **phpMyAdmin → Import** ในฐานข้อมูลนั้นเพื่อนำเข้าไฟล์ `.sql` ทุกไฟล์ใน [`backend/migrations/`](backend/migrations/) ตามลำดับชื่อไฟล์ หากใช้คำสั่ง npm จาก shell ที่ตั้งค่าฐานข้อมูลแล้ว ให้ใช้ `npm run db:migrate` แทน
3. รัน `npm --prefix frontend ci` และ `npm --prefix frontend run build` ในเครื่อง แล้วอัปโหลด **เนื้อหาของ** `backend/` รวม `public/` ที่ build แล้ว, `package.json`, `package-lock.json`, ไฟล์ `.js` และ `migrations/` ไปที่ไดเรกทอรีแอป เช่น `/cnx-app` ไม่อัปโหลด `node_modules/`, `.env`, ไฟล์ทดสอบ หรือโฟลเดอร์เดโม
4. ใน **Websites & Domains → Node.js** เลือกตั้งค่าเอง (ถ้าเจอ wizard ให้กด **Skip**) แล้วกำหนด:

   | ช่อง | ค่า |
   | --- | --- |
   | Node.js Version | `24.24.0` |
   | Package Manager | `npm` |
   | Application Mode | `production` |
   | Application Root | `/cnx-app` |
   | Document Root | `/cnx-app/public` |
   | Application Startup File | `app.js` |
   | Custom environment variables | `APP_ORIGIN=https://ชื่อโดเมนจริง` (ไม่มี `/` ต่อท้าย), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` |

   ให้ Plesk/Passenger จัดการพอร์ต ไม่ต้องตั้ง `PORT` เอง อย่าใช้ Application Root เป็น Document Root เพราะมีโค้ดและการตั้งค่าที่ไม่ควรเปิดให้เข้าถึงผ่านเว็บ
5. กด **Enable Node.js → NPM install → Restart App** แล้วเปิดเว็บผ่าน Application URL หากเริ่มไม่ได้ ให้ตรวจ **Logs**, ค่า environment และตรวจว่านำเข้า SQL แล้ว แอปจะไม่เริ่มหากยังไม่มีไฟล์เว็บที่ build แล้วหรือเข้าถึงตาราง session ไม่ได้

รูปโปรไฟล์รองรับ JPEG/PNG ไม่เกิน 5 MB และเก็บใน MariaDB ตรวจสอบว่า reverse proxy ของ Plesk อนุญาต request body มากกว่า 5 MB หากอัปโหลดไฟล์ที่ถูกต้องแล้วยังได้รับข้อผิดพลาดขนาดไฟล์ ให้ติดต่อ HostAtom เพื่อปรับขีดจำกัดของโดเมน โปรไฟล์นักแข่งเดิมที่สร้างก่อน migration รูปภาพยังดูได้ตามปกติ แต่ต้องเพิ่มรูปก่อนเลือกใช้สมัคร

ระบบใช้ scrypt สำหรับแฮชรหัสผ่าน เก็บ session ในฐานข้อมูลและใช้คุกกี้ `HttpOnly`/`SameSite=Lax` (`Secure` บน production) มีการจำกัดคำขอสมัครและเข้าสู่ระบบต่อ IP ในแต่ละ process หาก Plesk ส่งทุกคำขอจาก IP ของพร็อกซีเดียว ให้ตรวจสอบ IP/CIDR ของพร็อกซีกับ HostAtom ก่อนกำหนด `TRUST_PROXY` เป็นรายการที่เชื่อถือได้เท่านั้น อีเมลเป็นชื่อเข้าใช้ที่ยังไม่ยืนยัน ระบบไม่ส่งอีเมลหรือมีบริการกู้บัญชีในงานชุดนี้

อ้างอิง: [คู่มือ Node.js ของ HostAtom](https://kb.hostatom.com/content/6146/) · [คู่มือสร้างฐานข้อมูลของ HostAtom](https://kb.hostatom.com/content/6087/) · [คู่มือ Node.js ของ Plesk](https://docs.plesk.com/en/administrator-documentation/website-management/web-applications/hosting-nodejs-applications/)

## รันทดสอบ

สร้างฐานข้อมูลทดสอบแยกที่ชื่อลงท้ายด้วย `_test` (เช่น `cnx_run_bike_test`) คัดลอก [`backend/.env.example`](backend/.env.example) เป็น `backend/.env.test` และตั้งค่าฐานข้อมูลทดสอบในไฟล์นั้น จากนั้นรันจากราก repo หลังติดตั้งแพ็กเกจ:

```sh
npm --prefix backend test
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium webkit
npm --prefix frontend test
```

การทดสอบสร้างข้อมูลสมมติในฐานข้อมูลทดสอบเท่านั้น ชุด API ตรวจรูปผู้ปกครองและรูปนักแข่ง การบังคับรูปนักแข่ง ชนิดไฟล์จากเนื้อหาไฟล์ การคงอยู่หลังเข้าใช้ใหม่ และการป้องกันบัญชีอื่นดูหรือแก้ข้อมูลและรูปแม้รู้รหัสโปรไฟล์ ชุด Playwright ทดสอบอัปโหลดและแสดงรูป เพิ่มและแก้ข้อมูลผู้ปกครอง เพิ่มนักแข่งสองคน แก้คนเดียว ออกจากระบบแล้วเข้าใหม่ เลือกและสลับโปรไฟล์ รวมทั้งตรวจหน้า 320, 390, 768, 1024 และ 1440 พิกเซลกับมือถือแนวนอนโดยไม่มีแถบเลื่อนแนวนอน ผ่าน Chromium จำลอง Chrome บน Android, WebKit จำลอง Safari บน iPhone/iPad และ Chromiumเดสก์ท็อป การทดสอบนี้เป็นการจำลอง ไม่ใช่อุปกรณ์จริงหรือ Safari ตัวจริง

## ยังไม่ทำและต้องยืนยันกับผู้จัด

- ยังไม่ทำการสร้างรายการและรุ่นของทีมงาน แนบภาพหรือระเบียบ PDF ดูตัวอย่างก่อนเผยแพร่ สร้างและติดตามใบสมัคร ตรวจยอด ยอมรับกติกา และรายชื่อสาธารณะ รายการแข่งขันต้องกำหนดวันเวลาเริ่มรับสมัครและวันเวลาสิ้นสุดรับสมัคร เมื่อเพิ่มฟีเจอร์จัดการรายการจึงจะบันทึกค่าทั้งสองลงฐานข้อมูลได้ ปัจจุบันการ์ดตัวอย่างแสดงฟิลด์ดังกล่าวเป็น “ยังไม่กำหนดวันและเวลา” หากเพิ่มรายชื่อสาธารณะภายหลัง จะแสดงเฉพาะผู้ที่ยืนยันแล้วและอนุญาตให้เผยแพร่ โดยไม่แสดงวันเกิดหรือข้อมูลติดต่อ
- ยังไม่กำหนดวันตัดอายุ วิธีนับช่วงอายุ การลงหลายรุ่น ค่าสมัคร วิธีชำระเงิน หรือจังหวะยืนยันที่นั่ง จึงยังไม่คำนวณอายุเพื่อเลือกรุ่น เมื่อแสดงอายุให้ใช้ `ปี.เดือน` เช่น `3.10` คือ 3 ปี 10 เดือน ไม่ใช่ทศนิยม
