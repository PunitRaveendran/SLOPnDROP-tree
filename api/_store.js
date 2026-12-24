import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';

const DATA_DIR = path.join(process.cwd(), 'data');
const TMP_DIR = path.join(os.tmpdir(), 'slop-and-drop-acm');

function getRedisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

export function isPersistentKvEnabled() {
  return Boolean(getRedisConfig());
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
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(['GET', key])
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.result) {
          return typeof json.result === 'string' ? JSON.parse(json.result) : json.result;
        }
      }
    } catch { /* fall through to bundled seed */ }
    return readBundledData(seedFile, fallback);
  }

  // Zero-config serverless fallback in OS tmp dir (seeded from bundled data/)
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
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(['SET', key, JSON.stringify(value)])
    });
    if (!res.ok) {
      throw new Error(`KV write failed: ${res.status}`);
    }
    return;
  }

  await fs.mkdir(TMP_DIR, { recursive: true });
  const tmpFile = path.join(TMP_DIR, `${key}.json`);
  await fs.writeFile(tmpFile, JSON.stringify(value), 'utf8');
}
