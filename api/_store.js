import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const DATA_DIR = path.join(process.cwd(), 'data');
const TMP_DIR = path.join(os.tmpdir(), 'slop-and-drop-acm');

// Auto-detect standard OR custom-prefixed Vercel KV / Upstash Redis REST env vars
function getRedisConfig() {
  const directPairs = [
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
  ];

  for (const [uKey, tKey] of directPairs) {
    if (process.env[uKey] && process.env[tKey]) {
      return {
        url: process.env[uKey].replace(/\/$/, ''),
        token: process.env[tKey],
        envSource: uKey,
      };
    }
  }

  // Fallback scan for any Vercel Storage custom prefix like MYDB_KV_REST_API_URL / SLOP_UPSTASH_REDIS_REST_URL
  for (const key of Object.keys(process.env)) {
    if (key.endsWith('_REST_API_URL') || key.endsWith('_REDIS_REST_URL')) {
      const tokenKey = key.replace(/_URL$/, '_TOKEN');
      if (process.env[key] && process.env[tokenKey]) {
        return {
          url: process.env[key].replace(/\/$/, ''),
          token: process.env[tokenKey],
          envSource: key,
        };
      }
    }
  }

  return null;
}

export function getStorageStatus() {
  const redis = getRedisConfig();
  if (redis) {
    return { storage: 'upstash-redis', persistent: true, envSource: redis.envSource };
  }
  const hasTcpRedisOnly = Boolean(
    process.env.REDIS_URL || Object.keys(process.env).some((k) => k.endsWith('_REDIS_URL'))
  );
  return {
    storage: 'ephemeral-tmp',
    persistent: false,
    hint: hasTcpRedisOnly
      ? 'Found REDIS_URL (TCP) instead of Upstash REST credentials. Connect Upstash Redis (REST) in Vercel Storage.'
      : 'No Upstash Redis / Vercel KV database connected yet — connect Upstash Redis under Vercel Dashboard -> Storage for permanent cross-user persistence.',
  };
}

export function sanitizeText(str, maxLen) {
  return String(str || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export async function readBundledData(filename, fallback) {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, filename), 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export async function readStore(key, seedFile, fallback) {
  const redis = getRedisConfig();
  if (redis) {
    try {
      const res = await fetch(redis.url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redis.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['GET', key]),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.result != null) {
          return typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
        }
      }
    } catch (err) {
      console.error('Redis GET failed:', err);
    }
    return readBundledData(seedFile, fallback);
  }

  // Fallback in OS tmp dir (shared within the same warm serverless container)
  const tmpFile = path.join(TMP_DIR, `${key}.json`);
  try {
    const raw = await fs.readFile(tmpFile, 'utf8');
    return JSON.parse(raw);
  } catch {
    return readBundledData(seedFile, fallback);
  }
}

export async function writeStore(key, value) {
  const redis = getRedisConfig();
  if (redis) {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', key, JSON.stringify(value)]),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`Redis SET failed (${res.status}): ${txt}`);
    }
    return;
  }

  await fs.mkdir(TMP_DIR, { recursive: true });
  const tmpFile = path.join(TMP_DIR, `${key}.json`);
  await fs.writeFile(tmpFile, JSON.stringify(value), 'utf8');
}
