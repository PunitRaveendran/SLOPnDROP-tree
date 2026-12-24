import { readStore } from './_store.js';

const STATS_KEY = 'slop_drop_acm_stats_v1';

export default async function handler(_req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const stats = await readStore(STATS_KEY, 'stats.json', { plays: {} });
  const plays = stats?.plays || {};
  const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
  res.status(200).json({ plays, totalPlays });
}
