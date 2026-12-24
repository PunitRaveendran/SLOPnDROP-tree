import { readStore, writeStore, sanitizeText } from './_store.js';

const WISHES_KEY = 'slop_drop_acm_wishes_v1';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'GET') {
    const wishes = await readStore(WISHES_KEY, 'wishes.json', []);
    if (req.query?.format === 'csv') {
      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const rows = ['Name,Wish,Timestamp', ...wishes.map((w) => [esc(w.name), esc(w.text), esc(w.createdAt)].join(','))];
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="slop-and-drop-wishes.csv"');
      return res.status(200).send(rows.join('\n'));
    }
    return res.status(200).json({ wishes });
  }

  if (req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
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
      createdAt: new Date().toISOString()
    };

    const next = [entry, ...wishes].slice(0, 100);
    await writeStore(WISHES_KEY, next);
    return res.status(201).json({ wish: entry, wishes: next });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'Method not allowed' });
}
