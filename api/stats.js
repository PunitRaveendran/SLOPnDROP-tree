import { readStore } from './_store.js';

const STATS_KEY = 'slop_drop_acm_stats_v1';

export default async function handler(_req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const stats = await readStore(STATS_KEY, 'stats.json', { plays: {}, ratings: {} });
  const plays = stats?.plays || {};
  const rawRatings = stats?.ratings || {};
  const ratings = {};

  for (const [id, r] of Object.entries(rawRatings)) {
    const sum = Number(r?.sum) || 0;
    const count = Number(r?.count) || 0;
    ratings[id] = {
      sum,
      count,
      average: count > 0 ? Math.round((sum / count) * 10) / 10 : 0
    };
  }

  const totalPlays = Object.values(plays).reduce((a, b) => a + b, 0);
  res.status(200).json({ plays, ratings, totalPlays });
}
