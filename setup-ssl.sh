#!/bin/bash
# =============================================================
# SuaraRakyat - Setup dengan Caddy (port 80/443 sudah dipakai)
# Domain: suararakyat.duckdns.org
# =============================================================

set -e

CADDYFILE_PATH="${CADDYFILE_PATH:-/etc/caddy/Caddyfile}"
DOMAIN="suararakyat.duckdns.org"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║   SuaraRakyat - Integrasi ke Caddy yang ada     ║"
echo "╚══════════════════════════════════════════════════╝"
echo ""

# ── Step 1: Start SuaraRakyat containers ──────────────────────
echo "▶ Menjalankan SuaraRakyat containers..."
docker compose up -d
echo "  Menunggu containers siap (15 detik)..."
sleep 15

# ── Step 2: Cek apakah domain sudah ada di Caddyfile ─────────
if grep -q "$DOMAIN" "$CADDYFILE_PATH" 2>/dev/null; then
  echo "  ⚠ Domain $DOMAIN sudah ada di Caddyfile, skip penambahan."
else
  echo "▶ Menambahkan config SuaraRakyat ke Caddyfile ($CADDYFILE_PATH)..."
  
  cat >> "$CADDYFILE_PATH" << 'CADDY'

# ── SuaraRakyat Whistleblower ──────────────────────────────────
suararakyat.duckdns.org {
  # API & uploads ke backend
  handle /api/* {
    reverse_proxy localhost:4100
  }
  handle /uploads/* {
    reverse_proxy localhost:4100
  }
  # Semua lain ke frontend
  handle {
    reverse_proxy localhost:3100
  }
}
CADDY

  echo "  ✓ Config ditambahkan ke Caddyfile"
fi

# ── Step 3: Reload Caddy ───────────────────────────────────────
echo ""
echo "▶ Reload Caddy..."
docker exec caddy caddy reload --config /etc/caddy/Caddyfile 2>/dev/null || \
  caddy reload --config "$CADDYFILE_PATH" 2>/dev/null || \
  systemctl reload caddy 2>/dev/null || \
  echo "  ⚠ Reload Caddy gagal — lakukan manual: docker exec caddy caddy reload --config /etc/caddy/Caddyfile"

echo ""
echo "╔══════════════════════════════════════════════════╗"
echo "║  ✓ Selesai! Akses di:                            ║"
echo "║  https://suararakyat.duckdns.org                 ║"
echo "║                                                  ║"
echo "║  Caddy otomatis urus SSL Let's Encrypt.          ║"
echo "╚══════════════════════════════════════════════════╝"
