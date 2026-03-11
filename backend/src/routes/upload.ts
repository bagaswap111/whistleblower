import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { AuthRequest, authenticateUser, authenticateGovernment } from '../middleware/auth';
import { query } from '../db';

const router = Router();

// Ensure upload directory exists
const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, uuidv4() + ext);
  }
});

const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error('Hanya file gambar yang diizinkan (JPG, PNG, GIF, WEBP)'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 } // 5MB per file, max 5 files
});

// Upload images for a report (public user)
router.post('/report/:reportId', authenticateUser, upload.array('images', 5), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) return res.status(400).json({ error: 'Tidak ada file yang diupload' });

    // Verify report belongs to user
    const reportCheck = await query('SELECT id FROM reports WHERE id = $1 AND user_id = $2', [req.params.reportId, req.user!.id]);
    if (!reportCheck.rows.length) return res.status(403).json({ error: 'Tidak diizinkan' });

    const saved = [];
    for (const file of files) {
      const url = `/uploads/${file.filename}`;
      await query(
        'INSERT INTO report_media (id, report_id, file_url, file_type) VALUES ($1, $2, $3, $4)',
        [uuidv4(), req.params.reportId, url, 'image']
      );
      saved.push({ url, filename: file.filename, originalName: file.originalname, size: file.size });
    }

    res.json({ uploaded: saved });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Upload gagal' });
  }
});

// Upload images by government official (e.g. evidence photo)
router.post('/gov/report/:reportId', authenticateGovernment, upload.array('images', 5), async (req: AuthRequest, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) return res.status(400).json({ error: 'Tidak ada file yang diupload' });

    const saved = [];
    for (const file of files) {
      const url = `/uploads/${file.filename}`;
      await query(
        'INSERT INTO report_media (id, report_id, file_url, file_type) VALUES ($1, $2, $3, $4)',
        [uuidv4(), req.params.reportId, url, 'image']
      );
      saved.push({ url, filename: file.filename, originalName: file.originalname, size: file.size });
    }

    res.json({ uploaded: saved });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Upload gagal' });
  }
});

// Get media for a report
router.get('/report/:reportId', async (req, res: Response) => {
  try {
    const result = await query(
      'SELECT id, file_url, file_type, created_at FROM report_media WHERE report_id = $1 ORDER BY created_at ASC',
      [req.params.reportId]
    );
    res.json({ media: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a media file
router.delete('/:mediaId', authenticateUser, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      'SELECT rm.id, rm.file_url, r.user_id FROM report_media rm JOIN reports r ON rm.report_id = r.id WHERE rm.id = $1',
      [req.params.mediaId]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'File tidak ditemukan' });
    const media = result.rows[0];
    
    // Only owner can delete
    if (media.user_id !== req.user!.id && req.user!.type !== 'government') {
      return res.status(403).json({ error: 'Tidak diizinkan' });
    }

    // Delete physical file
    const filePath = path.join(UPLOAD_DIR, path.basename(media.file_url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await query('DELETE FROM report_media WHERE id = $1', [req.params.mediaId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export { UPLOAD_DIR };
export default router;
