# SuaraRakyat — Platform Pelaporan Anonim

## Stack
- **Frontend**: Next.js 14 → port internal `3100`
- **Backend**: Express TypeScript → port internal `4100`
- **Database**: PostgreSQL 16 (internal only)
- **SSL/Proxy**: Caddy (yang sudah berjalan di server)
- **DNS**: DuckDNS auto-update

---

## 🚀 Deploy (Server sudah pakai Caddy)

### Prasyarat
- Docker & Docker Compose terinstall
- Caddy sudah berjalan (handle port 80/443)
- Port 80 & 443 sudah dibuka di firewall/router

### Langkah

```bash
cd whistleblower

# 1. Salin dan edit environment
cp .env.example .env
nano .env   # ubah password, JWT_SECRET, ENCRYPTION_KEY

# 2. Jalankan containers SuaraRakyat
docker compose up -d

# 3. Tambahkan config ke Caddyfile
#    Lihat isi Caddyfile.snippet lalu tambahkan ke Caddyfile yang ada:
cat Caddyfile.snippet

# Contoh jika Caddy jalan sebagai container:
docker exec caddy sh -c 'cat >> /etc/caddy/Caddyfile' < Caddyfile.snippet
docker exec caddy caddy reload --config /etc/caddy/Caddyfile

# Atau jika Caddy jalan sebagai systemd service:
cat Caddyfile.snippet >> /etc/caddy/Caddyfile
systemctl reload caddy
```

Akses di: **https://suararakyat.duckdns.org**
Caddy otomatis urus SSL dari Let's Encrypt.

---

## 🔄 Update Aplikasi

```bash
docker compose build --no-cache
docker compose up -d
# Tidak perlu sentuh Caddy
```

---

## 📌 Port yang Digunakan

| Service  | Port Host         | Keterangan              |
|----------|-------------------|-------------------------|
| Frontend | 127.0.0.1:**3100** | Hanya dari localhost    |
| Backend  | 127.0.0.1:**4100** | Hanya dari localhost    |
| Postgres | -                 | Internal Docker saja    |

Port 80/443 **tidak disentuh** — tetap milik Caddy yang sudah ada.

---

## 👤 Login Default Portal Pejabat

| Username | Password  | Role  |
|----------|-----------|-------|
| admin    | Admin@123 | Admin |

> **Ganti password setelah login pertama!**

---

## 🛠️ Perintah Berguna

```bash
# Lihat log
docker compose logs -f backend
docker compose logs -f frontend

# Reset password admin
./reset-admin-password.sh

# Reload Caddy setelah edit Caddyfile
docker exec caddy caddy reload --config /etc/caddy/Caddyfile

# Stop semua (Caddy tidak terpengaruh)
docker compose down
```
