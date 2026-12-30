# แบบจำลองข้อมูล

เอกสารนี้แยก **schema ที่ใช้งานแล้ว** ออกจาก **แบบจำลองที่วางแผน** แบบจำลองที่วางแผนยังไม่ใช่ migration และต้องตรวจ [DECISIONS.md](./DECISIONS.md) ก่อนลงมือ

## Schema ปัจจุบัน

Migration:

- [`001_accounts_and_profiles.sql`](../backend/migrations/001_accounts_and_profiles.sql)
- [`002_parent_profiles.sql`](../backend/migrations/002_parent_profiles.sql)
- [`003_profile_photos.sql`](../backend/migrations/003_profile_photos.sql)
- [`004_profile_bib_name.sql`](../backend/migrations/004_profile_bib_name.sql)

```mermaid
erDiagram
    accounts ||--o{ sessions : has
    accounts ||--o{ profiles : owns

    accounts {
        INT_UNSIGNED id PK
        VARCHAR_254 email UK
        VARCHAR_200 password_hash
        VARCHAR_80 parent_first_name
        VARCHAR_80 parent_last_name
        VARCHAR_32 parent_phone
        VARCHAR_80 parent_line_id
        VARCHAR_500 parent_address
        MEDIUMBLOB parent_photo
        VARCHAR_10 parent_photo_mime
        DATETIME_3 parent_photo_updated_at
    }

    sessions {
        BINARY_32 token_hash PK
        INT_UNSIGNED account_id FK
        DATETIME expires_at
    }

    profiles {
        INT_UNSIGNED id PK
        INT_UNSIGNED account_id FK
        VARCHAR_80 nickname
        VARCHAR_40 bib_name
        VARCHAR_80 first_name
        VARCHAR_80 last_name
        DATE birth_date
        ENUM gender
        VARCHAR_80 team
        MEDIUMBLOB photo
        VARCHAR_10 photo_mime
        DATETIME_3 photo_updated_at
    }
```

### `accounts`

- `email` ใช้ `ascii_bin` และ unique
- ข้อมูลผู้ปกครองอยู่ในบัญชีเดียวกันในงานชุดปัจจุบัน
- รูปผู้ปกครองเก็บเป็น `MEDIUMBLOB`
- ชื่อ นามสกุล และโทรศัพท์ nullable ในฐานข้อมูล เพราะสร้างบัญชีก่อนกรอกข้อมูลผู้ปกครองได้

### `sessions`

- เก็บ SHA-256 hash ของ session token ไม่เก็บ token จริง
- Session มีอายุ 7 วัน
- ลบบัญชีแล้ว session ถูกลบด้วย `ON DELETE CASCADE`

### `profiles`

- ทุก query ต้อง scope ด้วย `account_id`
- ลบบัญชีแล้วโปรไฟล์ถูกลบด้วย `ON DELETE CASCADE`
- รูปนักแข่งเก็บเป็น `MEDIUMBLOB`
- `bib_name` nullable สำหรับโปรไฟล์เดิม แต่ API บังคับเมื่อเพิ่มหรือแก้ไข
- Database enum เดิมมี `girl`, `boy`, `unspecified` แต่ API ปัจจุบันรับเฉพาะ `boy` และ `girl`
- ห้ามสร้างข้อมูลใหม่ด้วย `unspecified`; ควรออก migration ลบค่า legacy เมื่อยืนยันว่าไม่มีข้อมูลเดิมใช้ค่านี้

## Ownership invariants

- `accounts.id` เป็นขอบเขตข้อมูลผู้ปกครอง
- `profiles.account_id` ต้องตรงกับบัญชีจาก session ทุกครั้ง
- การรู้ `profiles.id` อย่างเดียวไม่ให้สิทธิ์อ่าน แก้ หรือดูรูป
- URL รูปต้องตรวจ ownership เช่นเดียวกับข้อมูล JSON

## แบบจำลองที่วางแผน

```mermaid
erDiagram
    accounts ||--o{ profiles : owns
    accounts ||--o{ organizer_members : participates
    organizer_teams ||--o{ organizer_members : has
    organizer_teams ||--o{ events : owns
    events ||--o{ event_images : has
    events ||--o{ event_documents : has
    events ||--o{ race_categories : defines
    accounts ||--o{ applications : submits
    profiles ||--o{ applications : snapshot_source
    events ||--o{ applications : receives
    race_categories ||--o{ application_categories : selected
    applications ||--o{ application_categories : contains
    applications ||--o{ payment_records : may_have

    organizer_teams {
        BIGINT id PK
        VARCHAR name
    }

    organizer_members {
        BIGINT team_id FK
        INT_UNSIGNED account_id FK
        VARCHAR role
    }

    events {
        BIGINT id PK
        BIGINT organizer_team_id FK
        VARCHAR name
        VARCHAR status
        DATETIME registration_opens_at
        DATETIME registration_closes_at
        DATETIME race_starts_at
        DATE age_cutoff_date
        VARCHAR location
        TEXT details
        TEXT rules
    }

    event_images {
        BIGINT id PK
        BIGINT event_id FK
        VARCHAR kind
        INT sort_order
    }

    event_documents {
        BIGINT id PK
        BIGINT event_id FK
        VARCHAR kind
        VARCHAR mime_type
    }

    race_categories {
        BIGINT id PK
        BIGINT event_id FK
        VARCHAR name
        INT capacity
        DECIMAL fee
    }

    applications {
        BIGINT id PK
        BIGINT event_id FK
        INT_UNSIGNED account_id FK
        INT_UNSIGNED profile_id FK
        VARCHAR status
        JSON athlete_snapshot
        JSON event_snapshot
        BOOLEAN public_consent
        DATETIME submitted_at
    }

    application_categories {
        BIGINT application_id FK
        BIGINT race_category_id FK
        DECIMAL fee_snapshot
    }

    payment_records {
        BIGINT id PK
        BIGINT application_id FK
        VARCHAR status
        DECIMAL amount
    }
```

## Invariants สำหรับ schema อนาคต

- Event ต้องมี `registration_opens_at < registration_closes_at`
- Event ที่เผยแพร่ต้องมีรูปปก วันแข่ง สถานที่ และอย่างน้อยหนึ่งรุ่น
- Event draft ไม่แสดงใน public API
- รุ่นต้องเป็นของ event เดียวกับใบสมัคร
- จำนวนรับต้องตรวจใน transaction ตอนสร้างหรือยืนยันใบสมัคร
- ใบสมัครเก็บ snapshot เพื่อไม่ให้การแก้โปรไฟล์หรือราคาเปลี่ยนประวัติ
- รายชื่อสาธารณะอ่านจากใบสมัครที่ยืนยันแล้วและ `public_consent = true`
- วิธีเก็บรูป/PDF รายการยังรอยืนยัน ห้ามสร้าง column blob หรือ external URL ก่อนข้อสรุป
- `application_categories` จำเป็นเมื่ออนุญาตหลายรุ่น; หากไม่อนุญาตอาจใช้ `race_category_id` ใน `applications`

## แนวทาง migration

- ตั้งชื่อไฟล์ด้วยเลขลำดับสามหลัก เช่น `004_events.sql`
- Migration ต้องรันซ้ำได้เท่าที่ MariaDB รองรับ
- ห้ามแก้ migration ที่ใช้งานไปแล้ว ให้เพิ่มไฟล์ใหม่
- Foreign key และ index ต้องรองรับ ownership query
- ใช้ `utf8mb4` สำหรับข้อความภาษาไทย
- เก็บเวลาใน UTC และแปลงเป็น `Asia/Bangkok` ตอนแสดงผล

