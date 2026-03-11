import bcrypt from 'bcryptjs';
import { query } from './db';

export async function seedAdmin() {
  try {
    const existing = await query("SELECT id FROM government_officials WHERE username = 'admin'");
    
    if (existing.rows.length === 0) {
      const hash = await bcrypt.hash('Admin@123', 10);
      await query(
        "INSERT INTO government_officials (username, password_hash, full_name, agency, role) VALUES ($1,$2,$3,$4,$5)",
        ['admin', hash, 'Administrator', 'Pusat Pengelolaan Aduan', 'admin']
      );
      console.log('✓ Admin seeded: admin / Admin@123');
    } else if (existing.rows.length > 0) {
      // Fix broken hash from migration
      const admin = await query("SELECT password_hash FROM government_officials WHERE username = 'admin'");
      const hash = admin.rows[0]?.password_hash;
      if (!hash || hash === 'PLACEHOLDER_RUN_RESET_SCRIPT' || hash.length < 30) {
        const newHash = await bcrypt.hash('Admin@123', 10);
        await query("UPDATE government_officials SET password_hash = $1 WHERE username = 'admin'", [newHash]);
        console.log('✓ Admin password fixed: admin / Admin@123');
      }
    }
  } catch (err) {
    console.error('Seed error:', err);
  }
}
