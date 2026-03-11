import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db';
import { encrypt, maskContact, generateDisplayId } from '../utils/crypto';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';
// Use number (seconds) — valid across ALL @types/jsonwebtoken versions
const JWT_OPTS = { expiresIn: 604800 as number }; // 7 days

// Register anonymous user
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { password, contact } = req.body;
    if (!password || password.length < 6) return res.status(400).json({ error: 'Password minimal 6 karakter' });
    
    const hash = await bcrypt.hash(password, 12);
    const displayId = generateDisplayId();
    const encryptedContact = contact ? encrypt(contact) : null;
    const contactHint = contact ? maskContact(contact) : null;
    
    const result = await query(
      'INSERT INTO anonymous_users (display_id, password_hash, encrypted_contact, contact_hint) VALUES ($1, $2, $3, $4) RETURNING id, display_id, contact_hint, created_at',
      [displayId, hash, encryptedContact, contactHint]
    );
    
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, type: 'user', role: 'user' }, JWT_SECRET, JWT_OPTS);
    
    res.json({ token, user: { id: user.id, displayId: user.display_id, contactHint: user.contact_hint } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login anonymous user
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { displayId, password } = req.body;
    const result = await query('SELECT * FROM anonymous_users WHERE display_id = $1', [displayId]);
    if (!result.rows.length) return res.status(401).json({ error: 'ID atau password salah' });
    
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'ID atau password salah' });
    
    await query('UPDATE anonymous_users SET last_seen = NOW() WHERE id = $1', [user.id]);
    const token = jwt.sign({ id: user.id, type: 'user', role: 'user' }, JWT_SECRET, JWT_OPTS);
    
    res.json({ token, user: { id: user.id, displayId: user.display_id, contactHint: user.contact_hint } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Government login
router.post('/gov/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    const result = await query('SELECT * FROM government_officials WHERE username = $1 AND is_active = true', [username]);
    if (!result.rows.length) return res.status(401).json({ error: 'Username atau password salah' });
    
    const official = result.rows[0];
    const valid = await bcrypt.compare(password, official.password_hash);
    if (!valid) return res.status(401).json({ error: 'Username atau password salah' });
    
    const token = jwt.sign({ id: official.id, type: 'government', role: official.role }, JWT_SECRET, JWT_OPTS);
    
    res.json({ token, official: { id: official.id, username: official.username, fullName: official.full_name, agency: official.agency, role: official.role } });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
