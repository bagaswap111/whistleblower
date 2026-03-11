import { Router, Response } from 'express';
import { query } from '../db';

const router = Router();

router.get('/', async (_req, res: Response) => {
  try {
    const result = await query('SELECT id, name, slug, color, icon FROM categories ORDER BY id');
    res.json({ categories: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
