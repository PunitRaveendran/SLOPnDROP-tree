import { readStore, writeStore, sanitizeText } from '../_store.js';

const STATS_KEY = 'slop_drop_acm_stats_v1';

function computeSummary(rawRatings = {}) {
  const summary = {};
  for (const [id, r] of Object.entries(rawRatings)) {
    const sum = Number(r?.sum) || 0;
    const count = Number(r?.count) || 0;
    summary[id] = {
      sum,
      count,
      average: count > 0 ? Math.round((sum / count) * 10) / 10 : 0
    };
  }
  return summary;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const gameId = sanitizeText(req.query?.gameId, 48);
  if (!gameId) {
    return res.status(400).json({ error: 'Invalid gameId' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const rating = Math.round(Number(body.rating));
  const prevRaw = body.previousRating != null ? Math.round(Number(body.previousRating)) : null;
  const previousRating = prevRaw && prevRaw >= 1 && prevRaw <= 5 ? prevRaw : null;

  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be an integer between 1 and 5.' });
  }

  const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
  const plays = { ...(stats?.plays || {}) };
  const ratings = { ...(stats?.ratings || {}) };
  const cur = ratings[gameId] || { sum: 0, count: 0 };

  if (previousRating && cur.count > 0) {
    ratings[gameId] = {
      sum: Math.max(1, cur.sum - previousRating + rating),
      count: cur.count
    };
  } else {
    ratings[gameId] = {
      sum: cur.sum + rating,
      count: cur.count + 1
    };
  }

  await writeStore(STATS_KEY, { plays, ratings });

  const summary = computeSummary(ratings);
  const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
  return res.status(200).json({
    gameId,
    rating: summary[gameId],
    ratings: summary,
    plays,
    totalPlays
  });
}
