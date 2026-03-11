# 🛡️ SuaraRakyat — Platform Whistleblower Anonim

Aplikasi pelaporan anonim berbasis Next.js TypeScript + Express TypeScript + PostgreSQL, dideploy dengan Docker.

## Arsitektur

```
nginx:80  →  frontend:3000  (Next.js - Publik & Pemerintah)
          →  backend:4000   (Express API)
          →  postgres:5432  (PostgreSQL)
```

## Fitur

### 🌐 Sisi Publik (Masyarakat)
- Feed laporan mirip Twitter/X — anonim, real-time
- Daftar akun anonim (ID: `WB-2024-XXXXXX`)
- Kontak opsional terenkripsi AES
- Filter berdasarkan kategori & provinsi
- Reaksi: Dukung / Penting / Ragukan
- Komentar publik anonim

### 🏛️ Portal Pemerintah
- Dashboard statistik real-time
- Manajemen seluruh laporan + filter
- Kluster laporan berdasarkan topik & lokasi
- Ungkap kontak pelapor secara rahasia (terenkripsi)
- Update status & prioritas laporan
- Catatan internal tersembunyi dari publik
- Respon resmi ke laporan

## Cara Menjalankan

```bash
# 1. Clone & masuk direktori
cd whistleblower

# 2. Copy environment
cp .env.example .env

# 3. Edit .env sesuai kebutuhan (terutama password & secret key)
nano .env

# 4. Jalankan semua service
docker compose up -d --build

# 5. Tunggu ~60 detik untuk inisialisasi DB
# 6. Akses aplikasi:
#    Publik:      http://localhost
#    API:         http://localhost/api/
#    DB (lokal):  localhost:5432
```

## Akun Default

### Portal Pemerintah
- URL: `http://localhost/government/login`
- Username: `admin`
- Password: `Admin@123`

> ⚠️ Ganti password di produksi!

## Struktur Proyek

```
whistleblower/
├── docker-compose.yml
├── .env.example
├── database/
│   └── migrations/001_init.sql     # Schema & seed data
├── backend/                         # Express TypeScript API
│   ├── src/
│   │   ├── routes/                  # auth, reports, government
│   │   ├── middleware/auth.ts       # JWT middleware
│   │   ├── utils/crypto.ts          # AES encryption
│   │   └── index.ts
│   └── Dockerfile
├── frontend/                        # Next.js TypeScript
│   ├── src/
│   │   ├── app/
│   │   │   ├── public/              # Halaman publik
│   │   │   └── government/          # Portal pemerintah
│   │   ├── store/auth.ts            # Zustand state
│   │   ├── types/                   # TypeScript types
│   │   └── lib/api.ts               # Axios client
│   └── Dockerfile
└── nginx/
    └── nginx.conf                   # Reverse proxy
```

## Keamanan
- Password di-hash dengan bcrypt (cost 12)
- Kontak pelapor dienkripsi AES-256
- JWT authentication
- Rate limiting pada semua endpoint
- Helmet.js security headers
- Data kontak hanya bisa diungkap oleh pejabat terverifikasi
