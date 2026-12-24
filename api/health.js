import { isPersistentKvEnabled } from './_store.js';

export default function handler(_req, res) {
  res.status(200).json({
    ok: true,
    service: 'slop-and-drop-acm-vercel',
    storage: isPersistentKvEnabled() ? 'upstash-redis' : 'serverless-tmp'
  });
}
