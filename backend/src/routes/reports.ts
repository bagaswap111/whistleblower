import { Router, Response } from 'express';
import { query } from '../db';
import { AuthRequest, authenticateUser } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// Get public feed
router.get('/', async (req, res: Response) => {
  try {
    const { page = 1, limit = 20, category, province, city, search, status } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
    
    let whereClause = "WHERE r.status != 'rejected'";
    const params: unknown[] = [];
    let paramIdx = 1;
    
    if (category) { whereClause += ` AND c.slug = $${paramIdx++}`; params.push(category); }
    if (province) { whereClause += ` AND r.location_province ILIKE $${paramIdx++}`; params.push(`%${province}%`); }
    if (city) { whereClause += ` AND r.location_city ILIKE $${paramIdx++}`; params.push(`%${city}%`); }
    if (status) { whereClause += ` AND r.status = $${paramIdx++}`; params.push(status); }
    if (search) {
      whereClause += ` AND (r.title ILIKE $${paramIdx} OR r.content ILIKE $${paramIdx})`;
      params.push(`%${search}%`); paramIdx++;
    }
    
    const sql = `
      SELECT r.id, r.title, r.content, r.location_province, r.location_city,
             r.status, r.priority, r.view_count, r.created_at, r.updated_at,
             c.name as category_name, c.slug as category_slug, c.color as category_color, c.icon as category_icon,
             u.display_id as author_display_id,
             (SELECT COUNT(*) FROM comments cm WHERE cm.report_id = r.id) as comment_count,
             (SELECT COUNT(*) FROM reactions rc WHERE rc.report_id = r.id AND rc.type = 'support') as support_count,
             (SELECT COUNT(*) FROM reactions rc WHERE rc.report_id = r.id AND rc.type = 'important') as important_count
      FROM reports r
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN anonymous_users u ON r.user_id = u.id
      ${whereClause}
      ORDER BY r.created_at DESC
      LIMIT $${paramIdx++} OFFSET $${paramIdx}
    `;
    params.push(Number(limit), offset);
    
    const countSql = `SELECT COUNT(*) FROM reports r LEFT JOIN categories c ON r.category_id = c.id ${whereClause}`;
    const [result, countResult] = await Promise.all([
      query(sql, params),
      query(countSql, params.slice(0, -2))
    ]);
    
    res.json({ reports: result.rows, total: Number(countResult.rows[0].count), page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single report
router.get('/:id', async (req, res: Response) => {
  try {
    await query('UPDATE reports SET view_count = view_count + 1 WHERE id = $1', [req.params.id]);
    const result = await query(`
      SELECT r.*, c.name as category_name, c.slug as category_slug, c.color as category_color, c.icon as category_icon,
             u.display_id as author_display_id
      FROM reports r
      LEFT JOIN categories c ON r.category_id = c.id
      LEFT JOIN anonymous_users u ON r.user_id = u.id
      WHERE r.id = $1
    `, [req.params.id]);
    
    if (!result.rows.length) return res.status(404).json({ error: 'Laporan tidak ditemukan' });
    
    const comments = await query(`
      SELECT cm.id, cm.content, cm.is_government, cm.created_at,
             u.display_id as author_display_id,
             go.full_name as gov_name, go.agency as gov_agency
      FROM comments cm
      LEFT JOIN anonymous_users u ON cm.user_id = u.id
      LEFT JOIN government_officials go ON cm.government_id = go.id
      WHERE cm.report_id = $1 ORDER BY cm.created_at ASC
    `, [req.params.id]);
    
    const reactions = await query(`
      SELECT type, COUNT(*) as count FROM reactions WHERE report_id = $1 GROUP BY type
    `, [req.params.id]);
    
    res.json({ report: result.rows[0], comments: comments.rows, reactions: reactions.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create report (authenticated user)
router.post('/', authenticateUser, async (req: AuthRequest, res: Response) => {
  try {
    const { title, content, locationProvince, locationCity, locationDetail, categoryId } = req.body;
    if (!title || !content) return res.status(400).json({ error: 'Judul dan isi laporan wajib diisi' });
    
    const result = await query(
      'INSERT INTO reports (id, user_id, title, content, location_province, location_city, location_detail, category_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [uuidv4(), req.user!.id, title, content, locationProvince, locationCity, locationDetail, categoryId || null]
    );
    
    res.status(201).json({ report: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add comment
router.post('/:id/comments', authenticateUser, async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: 'Komentar tidak boleh kosong' });
    
    const result = await query(
      'INSERT INTO comments (id, report_id, user_id, content) VALUES ($1,$2,$3,$4) RETURNING id, content, created_at',
      [uuidv4(), req.params.id, req.user!.id, content]
    );
    
    res.json({ comment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// React to report
router.post('/:id/reactions', authenticateUser, async (req: AuthRequest, res: Response) => {
  try {
    const { type } = req.body;
    if (!['support', 'important', 'doubt'].includes(type)) return res.status(400).json({ error: 'Invalid reaction' });
    
    try {
      await query('INSERT INTO reactions (id, report_id, user_id, type) VALUES ($1,$2,$3,$4)', [uuidv4(), req.params.id, req.user!.id, type]);
      res.json({ added: true });
    } catch {
      await query('DELETE FROM reactions WHERE report_id=$1 AND user_id=$2 AND type=$3', [req.params.id, req.user!.id, type]);
      res.json({ added: false });
    }
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
