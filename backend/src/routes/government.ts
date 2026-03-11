import { Router, Response } from 'express';
import { query } from '../db';
import { AuthRequest, authenticateGovernment, requireAdmin } from '../middleware/auth';
import { decrypt } from '../utils/crypto';
import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcryptjs';

const router = Router();

// Dashboard stats
router.get('/dashboard', authenticateGovernment, async (_req, res: Response) => {
  try {
    const [total, byStatus, byCategory, byProvince, recent, trending] = await Promise.all([
      query('SELECT COUNT(*) as total FROM reports'),
      query("SELECT status, COUNT(*) as count FROM reports GROUP BY status"),
      query(`SELECT c.name, c.color, c.slug, COUNT(r.id) as count 
             FROM categories c LEFT JOIN reports r ON r.category_id = c.id 
             GROUP BY c.id ORDER BY count DESC`),
      query(`SELECT location_province, COUNT(*) as count FROM reports 
             WHERE location_province IS NOT NULL GROUP BY location_province ORDER BY count DESC LIMIT 10`),
      query(`SELECT r.id, r.title, r.status, r.priority, r.created_at, c.name as category_name, c.color as category_color
             FROM reports r LEFT JOIN categories c ON r.category_id = c.id
             ORDER BY r.created_at DESC LIMIT 5`),
      query(`SELECT r.id, r.title, r.status, r.priority, r.view_count,
             (SELECT COUNT(*) FROM reactions rc WHERE rc.report_id = r.id AND rc.type = 'support') as support_count,
             c.name as category_name, c.color as category_color
             FROM reports r LEFT JOIN categories c ON r.category_id = c.id
             ORDER BY support_count DESC, r.view_count DESC LIMIT 5`)
    ]);
    
    res.json({
      total: Number(total.rows[0].total),
      byStatus: byStatus.rows,
      byCategory: byCategory.rows,
      byProvince: byProvince.rows,
      recentReports: recent.rows,
      trendingReports: trending.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all reports with full details
router.get('/reports', authenticateGovernment, async (req, res: Response) => {
  try {
    const { page = 1, limit = 20, status, category, province, city, search, priority } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = 'WHERE 1=1';
    const params: unknown[] = [];
    let idx = 1;
    
    if (status) { whereClause += ` AND r.status = $${idx++}`; params.push(status); }
    if (priority) { whereClause += ` AND r.priority = $${idx++}`; params.push(priority); }
    if (category) { whereClause += ` AND c.slug = $${idx++}`; params.push(category); }
    if (province) { whereClause += ` AND r.location_province ILIKE $${idx++}`; params.push(`%${province}%`); }
    if (city) { whereClause += ` AND r.location_city ILIKE $${idx++}`; params.push(`%${city}%`); }
    if (search) { whereClause += ` AND (r.title ILIKE $${idx} OR r.content ILIKE $${idx})`; params.push(`%${search}%`); idx++; }
    
    const sql = `
      SELECT r.id, r.title, r.content, r.location_province, r.location_city, r.location_detail,
             r.status, r.priority, r.view_count, r.created_at, r.updated_at,
             c.name as category_name, c.slug as category_slug, c.color as category_color,
             u.display_id as author_display_id, u.contact_hint,
             (SELECT COUNT(*) FROM comments cm WHERE cm.report_id = r.id) as comment_count,
             (SELECT COUNT(*) FROM reactions rc WHERE rc.report_id = r.id AND rc.type = 'support') as support_count
      FROM reports r
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN anonymous_users u ON r.user_id = u.id
      ${whereClause}
      ORDER BY 
        CASE r.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END,
        r.created_at DESC
      LIMIT $${idx++} OFFSET $${idx}
    `;
    params.push(Number(limit), offset);
    
    const countSql = `SELECT COUNT(*) FROM reports r LEFT JOIN categories c ON r.category_id = c.id ${whereClause}`;
    const [result, countResult] = await Promise.all([
      query(sql, params),
      query(countSql, params.slice(0, -2))
    ]);
    
    res.json({ reports: result.rows, total: Number(countResult.rows[0].count), page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Reveal contact (sensitive - logged action)
router.get('/reports/:id/contact', authenticateGovernment, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      'SELECT u.encrypted_contact, u.contact_hint, u.display_id FROM reports r JOIN anonymous_users u ON r.user_id = u.id WHERE r.id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Tidak ditemukan atau pengguna anonim' });
    
    const row = result.rows[0];
    let decryptedContact = null;
    if (row.encrypted_contact) {
      decryptedContact = decrypt(row.encrypted_contact);
    }
    
    res.json({ contact: decryptedContact, hint: row.contact_hint, displayId: row.display_id });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update report status
router.patch('/reports/:id/status', authenticateGovernment, async (req: AuthRequest, res: Response) => {
  try {
    const { status, priority, note } = req.body;
    const validStatuses = ['pending', 'verified', 'investigating', 'resolved', 'rejected'];
    if (status && !validStatuses.includes(status)) return res.status(400).json({ error: 'Status tidak valid' });
    
    const updates: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    if (status) { updates.push(`status = $${idx++}`); params.push(status); }
    if (priority) { updates.push(`priority = $${idx++}`); params.push(priority); }
    if (!updates.length) return res.status(400).json({ error: 'Tidak ada yang diupdate' });
    
    params.push(req.params.id);
    await query(`UPDATE reports SET ${updates.join(', ')} WHERE id = $${idx}`, params);
    
    if (note) {
      await query('INSERT INTO government_notes (id, report_id, official_id, note) VALUES ($1,$2,$3,$4)',
        [uuidv4(), req.params.id, req.user!.id, note]);
    }
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add government comment
router.post('/reports/:id/comments', authenticateGovernment, async (req: AuthRequest, res: Response) => {
  try {
    const { content, isPublic = true } = req.body;
    if (!content) return res.status(400).json({ error: 'Komentar tidak boleh kosong' });
    
    if (isPublic) {
      await query('INSERT INTO comments (id, report_id, content, is_government, government_id) VALUES ($1,$2,$3,true,$4)',
        [uuidv4(), req.params.id, content, req.user!.id]);
    } else {
      await query('INSERT INTO government_notes (id, report_id, official_id, note, is_private) VALUES ($1,$2,$3,$4,true)',
        [uuidv4(), req.params.id, req.user!.id, content]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get clusters
router.get('/clusters', authenticateGovernment, async (_req, res: Response) => {
  try {
    // Auto-cluster by category + province
    const clusters = await query(`
      SELECT 
        c.name as category_name, c.color, c.slug,
        r.location_province,
        COUNT(r.id) as report_count,
        ARRAY_AGG(r.id ORDER BY r.created_at DESC) as report_ids,
        MAX(r.created_at) as latest_report
      FROM reports r
      JOIN categories c ON r.category_id = c.id
      WHERE r.location_province IS NOT NULL
      GROUP BY c.name, c.color, c.slug, r.location_province
      HAVING COUNT(r.id) >= 1
      ORDER BY report_count DESC
      LIMIT 50
    `);
    
    const topicClusters = await query(`
      SELECT c.name as category_name, c.color, c.slug,
             COUNT(r.id) as count
      FROM reports r JOIN categories c ON r.category_id = c.id
      GROUP BY c.name, c.color, c.slug ORDER BY count DESC
    `);
    
    res.json({ locationClusters: clusters.rows, topicClusters: topicClusters.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get notes for a report
router.get('/reports/:id/notes', authenticateGovernment, async (_req, res: Response) => {
  try {
    const notes = await query(`
      SELECT gn.id, gn.note, gn.is_private, gn.created_at,
             go.full_name, go.agency
      FROM government_notes gn
      JOIN government_officials go ON gn.official_id = go.id
      WHERE gn.report_id = $1 ORDER BY gn.created_at DESC
    `, [_req.params.id]);
    res.json({ notes: notes.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});


// Admin: List all officials
router.get('/officials', requireAdmin, async (_req, res: Response) => {
  try {
    const result = await query(
      `SELECT id, username, full_name, agency, role, is_active, created_at, 0 as assigned_count
       FROM government_officials ORDER BY created_at DESC`
    );
    res.json({ officials: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Create official
router.post('/officials', requireAdmin, async (req, res: Response) => {
  try {
    const { username, password, fullName, agency, role = 'analyst' } = req.body;
    if (!username || !password || !fullName || !agency) {
      return res.status(400).json({ error: 'username, password, fullName, agency wajib diisi' });
    }
    const exists = await query('SELECT id FROM government_officials WHERE username = $1', [username]);
    if (exists.rows.length) return res.status(409).json({ error: 'Username sudah digunakan' });

    const hash = await bcrypt.hash(password, 10);
    const result = await query(
      'INSERT INTO government_officials (id, username, password_hash, full_name, agency, role) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, username, full_name, agency, role, is_active, created_at',
      [uuidv4(), username, hash, fullName, agency, role]
    );
    res.json({ official: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Update official
router.put('/officials/:id', requireAdmin, async (req, res: Response) => {
  try {
    const { fullName, agency, role, isActive } = req.body;
    const result = await query(
      `UPDATE government_officials 
       SET full_name = COALESCE($1, full_name),
           agency    = COALESCE($2, agency),
           role      = COALESCE($3, role),
           is_active = COALESCE($4, is_active)
       WHERE id = $5
       RETURNING id, username, full_name, agency, role, is_active, created_at`,
      [fullName || null, agency || null, role || null, isActive !== undefined ? isActive : null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Pejabat tidak ditemukan' });
    res.json({ official: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Reset password
router.post('/officials/:id/reset-password', requireAdmin, async (req, res: Response) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter' });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    const result = await query(
      'UPDATE government_officials SET password_hash = $1 WHERE id = $2 RETURNING id, username',
      [hash, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Pejabat tidak ditemukan' });
    res.json({ success: true, username: result.rows[0].username });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Delete official
router.delete('/officials/:id', requireAdmin, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user?.id === req.params.id) {
      return res.status(400).json({ error: 'Tidak bisa menghapus akun sendiri' });
    }
    await query('DELETE FROM government_officials WHERE id = $1', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get current official's own profile
router.get('/me', authenticateGovernment, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      'SELECT id, username, full_name, agency, role, is_active, created_at FROM government_officials WHERE id = $1',
      [req.user!.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Tidak ditemukan' });
    res.json({ official: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Change own password
router.post('/me/change-password', authenticateGovernment, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Password baru minimal 6 karakter' });
    }
    const result = await query('SELECT password_hash FROM government_officials WHERE id = $1', [req.user!.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Tidak ditemukan' });
    
    const valid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: 'Password lama salah' });

    const hash = await bcrypt.hash(newPassword, 10);
    await query('UPDATE government_officials SET password_hash = $1 WHERE id = $2', [hash, req.user!.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

