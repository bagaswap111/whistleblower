import uploadRoutes from './routes/upload';
import path from 'path';
import express from 'express';
import { seedAdmin } from './seed';

import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/auth';
import reportsRoutes from './routes/reports';
import governmentRoutes from './routes/government';
import categoriesRoutes from './routes/categories';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '10mb' }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100, standardHeaders: true, legacyHeaders: false });
app.use('/api', limiter);

const authLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 10 });
app.use('/api/auth', authLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/government', governmentRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.listen(PORT, async () => {
  console.log(`Backend running on port ${PORT}`);
  await seedAdmin();
});

export default app;
