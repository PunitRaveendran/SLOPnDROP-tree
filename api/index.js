import { getStorageStatus, readBundledData, readStore, writeStore, sanitizeText } from './_store.js';

const WISHES_KEY = 'slop_drop_acm_wishes_v1';
const STATS_KEY = 'slop_drop_acm_stats_v1';

function formatRatings(rawRatings = {}) {
  const out = {};
  for (const [id, r] of Object.entries(rawRatings)) {
    const sum = Number(r?.sum) || 0;
    const count = Number(r?.count) || 0;
    out[id] = {
      sum,
      count,
      average: count > 0 ? Math.round((sum / count) * 10) / 10 : 0,
    };
  }
  return out;
}

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  // Fallback raw stream read in case runtime didn't pre-parse body
  try {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname.replace(/\/+$/, '') || '/';
  const method = (req.method || 'GET').toUpperCase();

  try {
    // 1. GET /api/health
    if (pathname === '/api/health') {
      return res.status(200).json({
        ok: true,
        service: 'slop-and-drop-acm-vercel',
        ...getStorageStatus(),
      });
    }

    // 2. GET /api/config
    if (pathname === '/api/config') {
      const cfg = await readBundledData('games.json', { event: {}, starFinale: {}, games: [] });
      return res.status(200).json(cfg);
    }

    // 3. GET / POST /api/wishes
    if (pathname === '/api/wishes') {
      if (method === 'GET') {
        const wishes = await readStore(WISHES_KEY, 'wishes.json', []);
        if (urlObj.searchParams.get('format') === 'csv') {
          const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
          const rows = ['Name,Wish,Timestamp', ...wishes.map((w) => [esc(w.name), esc(w.text), esc(w.createdAt)].join(','))];
          res.setHeader('Content-Type', 'text/csv; charset=utf-8');
          res.setHeader('Content-Disposition', 'attachment; filename="slop-and-drop-wishes.csv"');
          return res.status(200).send(rows.join('\n'));
        }
        return res.status(200).json({ wishes, ...getStorageStatus() });
      }

      if (method === 'POST') {
        const body = await parseJsonBody(req);
        const name = sanitizeText(body.name, 28) || 'Festive Guest';
        const text = sanitizeText(body.text, 160);
        if (!text || text.length < 2) {
          return res.status(400).json({ error: 'Please write a short Christmas wish (at least 2 characters).' });
        }
        const wishes = await readStore(WISHES_KEY, 'wishes.json', []);
        const entry = {
          id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name,
          text,
          createdAt: new Date().toISOString(),
        };
        const next = [entry, ...wishes].slice(0, 100);
        await writeStore(WISHES_KEY, next);
        return res.status(201).json({ wish: entry, wishes: next, ...getStorageStatus() });
      }
      return res.status(405).json({ error: 'Method not allowed' });
    }

    // 4. GET /api/stats
    if (pathname === '/api/stats') {
      const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
      const plays = stats?.plays || {};
      const ratings = formatRatings(stats?.ratings || {});
      const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
      return res.status(200).json({ plays, ratings, totalPlays, ...getStorageStatus() });
    }

    // 5. POST /api/plays/:gameId
    const playMatch = pathname.match(/^\/api\/plays\/([^/]+)$/);
    if (playMatch) {
      if (method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
      const gameId = sanitizeText(decodeURIComponent(playMatch[1]), 48);
      if (!gameId) return res.status(400).json({ error: 'Invalid gameId' });

      const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
      const plays = { ...(stats?.plays || {}) };
      const ratingsRaw = { ...(stats?.ratings || {}) };
      plays[gameId] = (plays[gameId] || 0) + 1;

      await writeStore(STATS_KEY, { plays, ratings: ratingsRaw });
      const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
      return res.status(200).json({
        gameId,
        count: plays[gameId],
        plays,
        ratings: formatRatings(ratingsRaw),
        totalPlays,
        ...getStorageStatus(),
      });
    }

    // 6. POST /api/ratings/:gameId
    const rateMatch = pathname.match(/^\/api\/ratings\/([^/]+)$/);
    if (rateMatch) {
      if (method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
      const gameId = sanitizeText(decodeURIComponent(rateMatch[1]), 48);
      if (!gameId) return res.status(400).json({ error: 'Invalid gameId' });

      const body = await parseJsonBody(req);
      const rating = Math.round(Number(body.rating));
      const prevRaw = body.previousRating != null ? Math.round(Number(body.previousRating)) : null;
      const previousRating = prevRaw && prevRaw >= 1 && prevRaw <= 5 ? prevRaw : null;

      if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
      }

      const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
      const plays = { ...(stats?.plays || {}) };
      const ratingsRaw = { ...(stats?.ratings || {}) };
      const cur = ratingsRaw[gameId] || { sum: 0, count: 0 };

      if (previousRating && cur.count > 0) {
        ratingsRaw[gameId] = {
          sum: Math.max(1, cur.sum - previousRating + rating),
          count: cur.count,
        };
      } else {
        ratingsRaw[gameId] = {
          sum: cur.sum + rating,
          count: cur.count + 1,
        };
      }

      await writeStore(STATS_KEY, { plays, ratings: ratingsRaw });
      const ratings = formatRatings(ratingsRaw);
      const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
      return res.status(200).json({
        gameId,
        rating: ratings[gameId],
        ratings,
        plays,
        totalPlays,
        ...getStorageStatus(),
      });
    }

    return res.status(404).json({ error: `Unknown API route: ${pathname}` });
  } catch (err) {
    console.error('API handler error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
