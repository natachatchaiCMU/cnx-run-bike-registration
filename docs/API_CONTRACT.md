# API Contract

เอกสารนี้อธิบาย API ที่ใช้งานจริงภายใต้ `/api` และแยก API อนาคตไว้ท้ายเอกสาร

## ข้อตกลงร่วม

- Frontend และ API ใช้ origin เดียวกัน
- JSON request ใช้ `Content-Type: application/json`
- Upload ใช้ `multipart/form-data`
- JSON body จำกัด 8 KB
- Response JSON ที่ผิดพลาดใช้รูปแบบ:

```json
{
  "error": "ข้อความภาษาไทยที่บอกสิ่งที่ต้องแก้"
}
```

- API response ตั้ง `Cache-Control: no-store`
- `POST` และ `PUT` ตรวจ `Origin` เมื่อ browser ส่ง header นี้
- Endpoint ที่ต้องเข้าสู่ระบบใช้ session cookie แบบ `HttpOnly`, `SameSite=Lax` และ `Secure` ใน production
- Cookie ชื่อ `cnx_session` ใน development และ `__Host-cnx_session` ใน production
- อีเมลถูก trim และเปลี่ยนเป็น lowercase ก่อนบันทึก

## Shared response types

### Account

```json
{
  "id": 1,
  "email": "parent@example.test",
  "firstName": "ผู้ปกครอง",
  "lastName": "ตัวอย่าง",
  "phone": "0812345678",
  "lineId": "parent-demo",
  "address": "ที่อยู่สมมติ",
  "hasPhoto": true,
  "photoVersion": 1735460000000
}
```

ค่าข้อมูลผู้ปกครองและ `photoVersion` อาจเป็น `null`

### AthleteProfile

```json
{
  "id": 10,
  "nickname": "เดโมหนึ่ง",
  "bibName": "น้องเดโม",
  "firstName": "สมมติ",
  "lastName": "ตัวอย่าง",
  "birthDate": "2022-02-28",
  "gender": "girl",
  "team": "ทีมสมมติ",
  "hasPhoto": true,
  "photoVersion": 1735460000000
}
```

`gender` รับเฉพาะ `boy` หรือ `girl`; `team` และ `photoVersion` อาจเป็น `null`; `bibName` เป็น `null` ได้เฉพาะโปรไฟล์ที่สร้างก่อน migration 004

## Authentication

### `POST /api/auth/signup`

สิทธิ์: Public  
Content-Type: JSON

```json
{
  "email": "parent@example.test",
  "password": "อย่างน้อย 12 อักขระ"
}
```

Response: `201`

```json
{
  "account": {}
}
```

ตั้ง session cookie และยังไม่บังคับข้อมูลผู้ปกครองใน request นี้

ข้อผิดพลาดสำคัญ:

- `400` ข้อมูลไม่ถูกต้อง
- `409` อีเมลซ้ำ
- `429` สมัครหรือเข้าสู่ระบบถี่เกินไป

### `POST /api/auth/login`

สิทธิ์: Public  
Content-Type: JSON

```json
{
  "email": "parent@example.test",
  "password": "password"
}
```

Response: `200` พร้อม `{ "account": Account }` และ session cookie

ข้อผิดพลาดสำคัญ:

- `401` อีเมลหรือรหัสผ่านไม่ถูกต้อง
- `429` คำขอถี่เกินไป

### `POST /api/auth/logout`

สิทธิ์: Public/Authenticated  
Content-Type: JSON  
Request body: `{}`

Response: `204 No Content` และลบ session ปัจจุบันถ้ามี

### `GET /api/me`

สิทธิ์: Authenticated

Response: `200`

```json
{
  "account": {}
}
```

Response `401` เมื่อไม่มี session หรือ session หมดอายุ

## Parent account profile

### `PUT /api/account`

สิทธิ์: Authenticated  
Content-Type: `multipart/form-data`

| Field | บังคับ | กติกา |
| --- | --- | --- |
| `firstName` | ใช่ | 1–80 อักขระ |
| `lastName` | ใช่ | 1–80 อักขระ |
| `phone` | ใช่ | 8–15 ตัวเลข; ใช้ช่องว่าง `+` และ `-` ได้ |
| `lineId` | ไม่ | สูงสุด 80 อักขระ |
| `address` | ไม่ | สูงสุด 500 อักขระ |
| `photo` | ไม่ | JPEG/PNG สูงสุด 5 MB |
| `removePhoto` | ไม่ | `true` เพื่อลบรูปเดิม |

ห้ามส่ง `photo` และ `removePhoto=true` พร้อมกัน

Response: `200` พร้อม `{ "account": Account }`

### `GET /api/account/photo`

สิทธิ์: Authenticated

- Response `200` เป็น binary `image/jpeg` หรือ `image/png`
- Response `404` เมื่อไม่มีรูป
- อ่านได้เฉพาะรูปของบัญชีจาก session

## Athlete profiles

ทุก endpoint ตรวจ `account_id` จาก session ไม่มี endpoint ใดอ่านโปรไฟล์ข้ามบัญชี

### `GET /api/profiles`

สิทธิ์: Authenticated

Response: `200`

```json
{
  "profiles": []
}
```

เรียงตาม `id` จากน้อยไปมาก

### `POST /api/profiles`

สิทธิ์: Authenticated  
Content-Type: `multipart/form-data`

| Field | บังคับ | กติกา |
| --- | --- | --- |
| `nickname` | ใช่ | 1–80 อักขระ |
| `bibName` | ใช่ | ไม่เกิน 12 ตัวอักษร ไม่นับสระบน–ล่างและวรรณยุกต์ไทย; ไทย อังกฤษ ตัวเลข ช่องว่าง `.` และ `-` |
| `firstName` | ใช่ | 1–80 อักขระ |
| `lastName` | ใช่ | 1–80 อักขระ |
| `birthDate` | ใช่ | ISO date และไม่เป็นอนาคตในเขตเวลาไทย |
| `gender` | ใช่ | `boy` หรือ `girl` |
| `team` | ไม่ | สูงสุด 80 อักขระ |
| `photo` | ใช่ | JPEG/PNG สูงสุด 5 MB |

Response: `201` พร้อม `{ "profile": AthleteProfile }`

### `GET /api/profiles/:id`

สิทธิ์: Authenticated

- Response `200` พร้อม `{ "profile": AthleteProfile }`
- Response `404` เมื่อ id ไม่ถูกต้อง ไม่มีโปรไฟล์ หรือเป็นของบัญชีอื่น

### `PUT /api/profiles/:id`

สิทธิ์: Authenticated  
Content-Type: `multipart/form-data`

ใช้ field เดียวกับ `POST /api/profiles`

- รูปไม่บังคับเมื่อโปรไฟล์มีรูปอยู่แล้ว
- รูปเป็นข้อมูลบังคับเมื่อโปรไฟล์เดิมยังไม่มีรูป
- Response `200` พร้อม `{ "profile": AthleteProfile }`
- Response `404` เมื่อโปรไฟล์ไม่ใช่ของบัญชีปัจจุบัน

### `GET /api/profiles/:id/photo`

สิทธิ์: Authenticated

- Response `200` เป็น binary JPEG/PNG
- Response `404` เมื่อไม่มีรูป ไม่มีโปรไฟล์ หรือเป็นของบัญชีอื่น

## Common errors

| Status | ความหมาย |
| --- | --- |
| `400` | Validation หรือรูปแบบข้อมูลไม่ถูกต้อง |
| `401` | ต้องเข้าสู่ระบบหรือข้อมูล login ผิด |
| `403` | Origin ไม่ได้รับอนุญาต |
| `404` | ไม่พบ endpoint หรือ resource ภายใต้สิทธิ์ปัจจุบัน |
| `409` | ข้อมูลขัดแย้ง เช่น อีเมลซ้ำ |
| `413` | Request ใหญ่เกินไป |
| `415` | Content-Type ไม่ถูกต้อง |
| `429` | สมัครหรือเข้าสู่ระบบถี่เกินไป |
| `500` | ระบบขัดข้องและบันทึก error ฝั่ง server |

## API ที่วางแผน แต่ยังไม่ใช่ contract

กลุ่มต่อไปนี้ยังไม่มี implementation และ URL อาจเปลี่ยนได้:

- `/api/organizer/teams`
- `/api/organizer/events`
- `/api/organizer/events/:id/images`
- `/api/organizer/events/:id/documents`
- `/api/organizer/events/:id/categories`
- `/api/events` สำหรับรายการที่เผยแพร่
- `/api/events/:id`
- `/api/events/:id/eligible-categories`
- `/api/applications`
- `/api/my/applications`
- `/api/public/events/:id/participants`

ก่อนสร้าง API เหล่านี้ต้องยืนยัน role ทีมงาน, วิธีนับอายุ, หลายรุ่น, payment และ storage ไฟล์ใน [DECISIONS.md](./DECISIONS.md)

