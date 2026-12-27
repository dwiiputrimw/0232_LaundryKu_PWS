# LaundryKu API

Backend REST API manajemen laundry kiloan (UMKM) — alur:
daftar akun → login (JWT) → cari layanan → buat pesanan → admin proses pesanan & catat pembayaran.

**Tech stack**: Node.js · Express.js · Sequelize · PostgreSQL (Supabase) · JWT · bcrypt · Swagger/OpenAPI · Vercel (deploy)

---

## Fitur

C = Create, R = Read, U = Update, D = Delete, S = Search.

| No | Fitur | C | R | U | D | S | Akses |
|---|---|---|---|---|---|---|---|
| 1 | Kategori | v | v | v | v | v | CUD: admin. RS: semua user login |
| 2 | Layanan | v | v | v | v | v | CUD: admin. RS: semua user login |
| 3 | Pesanan dan detail | v | v | v | v | v | Customer: buat dan lihat pesanan sendiri. Admin: semua pesanan, ubah status, dan hapus |
| 4 | Pembayaran | v | v | v | v | v | Admin |
| 5 | User | v | v | v | v | v | Admin |

Fitur pendukung:
- Register dan login dengan JWT access token dan refresh token
- Role `admin` dan `customer` dengan middleware pembatasan akses
- Password di-hash dengan bcrypt
- Total harga pesanan dihitung otomatis oleh server
- Validasi input, HTTP status code, dan error handling
- Dokumentasi endpoint dengan Swagger (`/api-docs`)

`detail_pesanan` adalah tabel penghubung antara `pesanan` dan `layanan`.

## Alur Penggunaan

```mermaid
flowchart TD
    A[Customer register] --> B[Login: dapat access token dan refresh token]
    B --> C[Cari layanan]
    C --> D[Buat pesanan: pilih layanan dan berat]
    D --> E[Admin update status pesanan]
    E --> F[Admin mencatat pembayaran]
    F --> G[Customer melihat riwayat pesanan]
```

Status pesanan: `diterima` → `dicuci` → `selesai` → `diambil`.
Akun admin dibuat lewat seeder. Register publik hanya membuat akun customer.

## Progress Mingguan

| Minggu | Periode | Progress |
|---|---|---|
| 1 | 16-22 Des 2026 | Selesai: perencanaan (tema, alur, use case diagram, ERD, daftar fitur), setup project, koneksi database Supabase, 6 model dan relasi, migrasi dan seeder, autentikasi (register, login, refresh token dengan rotasi), middleware JWT dan role, serta error handler |
| 2 | 23-28 Des 2026 | Selesai: CRUDS kategori, layanan, user, pesanan (dengan detail, total harga otomatis, dan alur status), dan pembayaran; pengujian endpoint dengan Postman; dokumentasi Swagger di `/api-docs`; deploy ke Vercel; finalisasi README |

Tabel ini diperbarui setiap minggu mengikuti commit yang sudah di-push.

---

## 1. Struktur Project

```
0232_LaundryKu_PWS/
├── api/index.js           # entry point untuk Vercel (serverless)
├── app.js                 # Express app
├── server.js              # server lokal
├── config/
│   ├── database.js        # koneksi Sequelize ke PostgreSQL
│   └── swagger.js         # dokumentasi OpenAPI
├── controllers/           # auth, kategori, layanan, pesanan, pembayaran, user
├── middleware/
│   ├── authJwt.js         # verifikasi access token
│   ├── role.js            # pembatasan akses admin / customer
│   └── errorHandler.js    # penanganan error
├── models/                # users, kategori, layanan, pesanan, detail_pesanan, pembayaran
├── routes/                # definisi endpoint (docsRoutes.js untuk /api-docs)
├── scripts/
│   ├── migrate.js         # membuat tabel dari model
│   └── seed.js            # isi admin, kategori, dan layanan awal
├── utils/                 # helper token
├── docs/                  # ERD dan use case diagram
├── vercel.json
└── .env.example
```

## 2. Setup Database di Supabase (gratis)

1. Buat akun di https://supabase.com dan buat **New Project**.
2. Setelah project jadi, buka **Project Settings → Database → Connection string**,
   pilih mode **URI**, salin connection string-nya (format `postgresql://postgres:[PASSWORD]@...`).
3. Di local project, copy `.env.example` menjadi `.env`:
   ```bash
   cp .env.example .env
   ```
4. Isi `.env`:

   | Variabel | Keterangan |
   |---|---|
   | `PORT` | port server lokal, contoh `3000` |
   | `DATABASE_URL` | connection string dari Supabase |
   | `JWT_SECRET` | string acak untuk access token |
   | `JWT_REFRESH_SECRET` | string acak untuk refresh token |
   | `JWT_EXPIRES_IN` | masa berlaku access token, contoh `15m` |
   | `JWT_REFRESH_EXPIRES_IN` | masa berlaku refresh token, contoh `7d` |
   | `ADMIN_EMAIL` dan `ADMIN_PASSWORD` | akun admin yang dibuat oleh seeder |

   Contoh membuat string acak: `openssl rand -hex 32`. File `.env` tidak boleh di-commit.

   > Jika koneksi dari Vercel gagal, gunakan connection string **Pooler** (port 6543) dari Supabase untuk `DATABASE_URL`.

## 3. Install & Migrasi (jalankan lokal dulu)

```bash
npm install
npm run migrate   # membuat 6 tabel di database
npm run seed      # mengisi akun admin, kategori, dan layanan awal
```

## 4. Jalankan Lokal

```bash
npm run dev
# server jalan di http://localhost:3000
```

Tes cepat. Contoh memakai `curl` (Git Bash, WSL, atau Linux). Di PowerShell pakai
`curl.exe` atau Postman.

```bash
# 1. Register customer
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"nama":"Budi","email":"budi@mail.com","password":"rahasia123"}'

# 2. Login -> dapat accessToken dan refreshToken
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@mail.com","password":"rahasia123"}'

# 3. Lihat layanan (pakai accessToken dari langkah 2)
curl "http://localhost:3000/api/layanan?search=cuci" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

# 4. Buat pesanan (total dihitung server; layananId sesuai hasil langkah 3)
curl -X POST http://localhost:3000/api/pesanan \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"layananId":1,"beratKg":2},{"layananId":5,"beratKg":1}]}'

# 5. Token kedaluwarsa -> minta token baru
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<REFRESH_TOKEN>"}'
```

Setiap refresh menghasilkan access token dan refresh token baru; refresh token lama tidak berlaku lagi.

### Daftar endpoint

| Method | Endpoint | Akses |
|---|---|---|
| POST | `/api/auth/register` | Publik (membuat customer) |
| POST | `/api/auth/login` | Publik |
| POST | `/api/auth/refresh` | Publik (dengan refresh token) |
| GET | `/api/kategori`, `/api/kategori/:id` | Semua user login |
| POST, PUT, DELETE | `/api/kategori`, `/api/kategori/:id` | Admin |
| GET | `/api/layanan`, `/api/layanan/:id` | Semua user login |
| POST, PUT, DELETE | `/api/layanan`, `/api/layanan/:id` | Admin |
| POST | `/api/pesanan` | Customer |
| GET | `/api/pesanan`, `/api/pesanan/:id` | Customer (milik sendiri), Admin (semua) |
| PUT, DELETE | `/api/pesanan/:id` | Admin (ubah status, hapus) |
| GET, POST, PUT, DELETE | `/api/pembayaran`, `/api/pembayaran/:id` | Admin |
| GET, POST, PUT, DELETE | `/api/users`, `/api/users/:id` | Admin |

Endpoint yang butuh login mengembalikan `401` tanpa token yang valid, dan `403` jika role tidak berizin.
Search dan filter memakai query string, contoh: `/api/layanan?search=cuci`,
`/api/layanan?kategoriId=1`, `/api/pesanan?status=dicuci`, `/api/pesanan?search=<kode_pesanan>`.

## 5. Deploy ke Vercel

**Opsi A — lewat CLI**
```bash
npm i -g vercel
vercel login
vercel                # ikuti wizard, pilih "Link to existing project? No"
```
Tambahkan environment variable lewat prompt atau dashboard:
`DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `NODE_ENV`.

Deploy production:
```bash
vercel --prod
```

**Opsi B — lewat GitHub + Dashboard Vercel**
1. Push project ini ke repo GitHub.
2. Buka https://vercel.com/new, import repo tersebut.
3. Pada Application Preset pilih **Other**. Di step "Environment Variables", tambahkan variabel di atas.
4. Klik **Deploy**. Vercel otomatis mendeteksi `vercel.json` dan menjalankan
   `api/index.js` sebagai serverless function.

> Migrasi & seed (`npm run migrate` / `npm run seed`) dijalankan **dari komputer lokal**
> yang tersambung ke `DATABASE_URL` Supabase yang sama — cukup dilakukan sekali di awal,
> tidak perlu dijalankan lagi di Vercel.

Link deployment: https://0232-laundry-ku-pws.vercel.app

Swagger online: https://0232-laundry-ku-pws.vercel.app/api-docs

## 6. Dokumentasi

- Swagger UI: https://0232-laundry-ku-pws.vercel.app/api-docs (lokal: `http://localhost:3000/api-docs`). Dokumentasi mencakup parameter, body, response, status code, dan skema autentikasi Bearer Token. Cara pakai: login di `POST /api/auth/login`, salin `accessToken`, klik **Authorize**, tempel token tanpa kata Bearer.
- Spesifikasi OpenAPI (JSON): `/api-docs.json`
- Use case diagram: `docs/UseCase_LaundryKu.png`
- ERD: `docs/ERD_LaundryKu_final.png`
- Google Docs ERD: https://docs.google.com/document/d/1Eh7yzX6quW9DUK0y1K-R0cXB3jvDBS_yRxGVtHDbWEc/edit?usp=sharing
- Google Docs use case diagram: https://docs.google.com/document/d/1youh9MhR6Uaucuo_yypYtu_lT1lD0pJ0mDy0lprYsO8/edit?usp=sharing

![Use Case Diagram](docs/UseCase_LaundryKu.png)

![ERD](docs/ERD_LaundryKu_final.png)

Keterangan data:
- Kategori adalah kecepatan layanan, contoh Reguler dan Express.
- Layanan adalah jenis cucian per kilo, contoh Cuci Lipat, Cuci Setrika, dan Setrika Saja.
- `kode_pesanan` dibuat otomatis oleh server.
- `subtotal` dan `total_harga` dihitung oleh server, bukan dari input user.
- Status pesanan: `diterima`, `dicuci`, `selesai`, `diambil`. Status pembayaran: `pending`, `lunas`.