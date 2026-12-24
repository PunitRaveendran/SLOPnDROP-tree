import { readBundledData } from './_store.js';

export default async function handler(_req, res) {
  const cfg = await readBundledData('games.json', { event: {}, starFinale: {}, games: [] });
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json(cfg);
}
