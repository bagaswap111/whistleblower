#!/bin/bash
# Run this script to reset the admin password
# Usage: ./reset-admin-password.sh [new-password]
# Default password: Admin@123

PASSWORD=${1:-"Admin@123"}

echo "Resetting admin password..."

# Run a Node.js one-liner inside the backend container to hash and update
docker exec whistleblower_backend node -e "
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const hash = bcrypt.hashSync('$PASSWORD', 10);
pool.query(\"UPDATE government_officials SET password_hash = \\\$1 WHERE username = 'admin'\", [hash])
  .then(r => { console.log('✓ Password reset to: $PASSWORD'); pool.end(); })
  .catch(e => { console.error('Error:', e.message); pool.end(); });
"
