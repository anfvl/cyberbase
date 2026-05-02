import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

import { seedDemoData } from './data/seed.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import assetRoutes from './routes/assets.js';
import riskRoutes from './routes/risks.js';
import assessmentRoutes from './routes/assessments.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'cyber-cockpit-backend', time: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/risks', riskRoutes);
app.use('/api/assessments', assessmentRoutes);

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
});

app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(500).json({ message: err.message || 'Internal server error' });
});

(async () => {
  await seedDemoData();
  app.listen(PORT, () => {
    console.log('');
    console.log('  ╔════════════════════════════════════════════════════╗');
    console.log('  ║          CYBERCOCKPIT BACKEND — ONLINE             ║');
    console.log('  ╚════════════════════════════════════════════════════╝');
    console.log(`  → http://localhost:${PORT}/api/health`);
    console.log(`  → Demo accounts: ciso@acme.com / analyst@acme.com`);
    console.log(`  → Password: password123`);
    console.log('');
  });
})();
