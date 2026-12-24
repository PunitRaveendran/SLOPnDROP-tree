import { readStore, writeStore, sanitizeText } from '../_store.js';

const STATS_KEY = 'slop_drop_acm_stats_v1';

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

  const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
  const plays = { ...(stats?.plays || {}) };
  const ratings = { ...(stats?.ratings || {}) };
  plays[gameId] = (plays[gameId] || 0) + 1;

  await writeStore(STATS_KEY, { plays, ratings });
  const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
  return res.status(200).json({ gameId, count: plays[gameId], plays, totalPlays });
}
