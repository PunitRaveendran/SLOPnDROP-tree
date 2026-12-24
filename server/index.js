import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const DIST_DIR = path.join(ROOT, 'dist');
const PUBLIC_GAMES_DIR = path.join(ROOT, 'public', 'games');

const PORT = Number(process.env.PORT) || 4173;

const GAMES_FILE = path.join(DATA_DIR, 'games.json');
const WISHES_FILE = path.join(DATA_DIR, 'wishes.json');
const STATS_FILE = path.join(DATA_DIR, 'stats.json');

const app = express();
app.use(express.json({ limit: '64kb' }));

async function readJson(filePath, fallback) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJsonAtomic(filePath, data) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, filePath);
}

function sanitizeText(str, maxLen) {
  return String(str || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

// ---------- API Routes ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'slop-and-drop-acm-backend' });
});

app.get('/api/config', async (_req, res) => {
  const cfg = await readJson(GAMES_FILE, { event: {}, starFinale: {}, games: [] });
  res.json(cfg);
});

app.get('/api/wishes', async (req, res) => {
  const wishes = await readJson(WISHES_FILE, []);
  if (req.query?.format === 'csv') {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = ['Name,Wish,Timestamp', ...wishes.map((w) => [esc(w.name), esc(w.text), esc(w.createdAt)].join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="slop-and-drop-wishes.csv"');
    return res.send(rows.join('\n'));
  }
  res.json({ wishes });
});

app.post('/api/wishes', async (req, res) => {
  const name = sanitizeText(req.body?.name, 28) || 'Festive Guest';
  const text = sanitizeText(req.body?.text, 160);
  if (!text || text.length < 2) {
    return res.status(400).json({ error: 'Please write a short Christmas wish (at least 2 characters).' });
  }

  const wishes = await readJson(WISHES_FILE, []);
  const entry = {
    id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    text,
    createdAt: new Date().toISOString()
  };

  const next = [entry, ...wishes].slice(0, 100);
  await writeJsonAtomic(WISHES_FILE, next);
  res.status(201).json({ wish: entry, wishes: next });
});

app.get('/api/stats', async (_req, res) => {
  const stats = await readJson(STATS_FILE, { plays: {} });
  const totalPlays = Object.values(stats.plays || {}).reduce((a, b) => a + b, 0);
  res.json({ plays: stats.plays || {}, totalPlays });
});

app.post('/api/plays/:gameId', async (req, res) => {
  const gameId = sanitizeText(req.params.gameId, 48);
  if (!gameId) return res.status(400).json({ error: 'Invalid gameId' });

  const stats = await readJson(STATS_FILE, { plays: {} });
  if (!stats.plays) stats.plays = {};
  stats.plays[gameId] = (stats.plays[gameId] || 0) + 1;
  await writeJsonAtomic(STATS_FILE, stats);

  const totalPlays = Object.values(stats.plays).reduce((a, b) => a + b, 0);
  res.json({ gameId, count: stats.plays[gameId], plays: stats.plays, totalPlays });
});

// ---------- Static Assets & Built App ----------
app.use('/games', express.static(PUBLIC_GAMES_DIR));
app.use(express.static(DIST_DIR));

app.get('*', async (_req, res) => {
  try {
    await fs.access(path.join(DIST_DIR, 'index.html'));
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  } catch {
    res.status(503).send('Frontend not built yet. Run "npm run build" first.');
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`ACM Slop & Drop Server running at http://127.0.0.1:${PORT}`);
});
