import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import dns from 'node:dns';
import { dataPath, ensureDir } from './paths.js';
import { todayStr } from './time.js';

const TELEGRAM_HOST = 'api.telegram.org';
const TIMEOUT_MS = 25_000;
const MAX_LEN = 3800; // safe cap below Telegram's 4096

function getConfig() {
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
  return { token, chatId };
}

export function hasTelegram() {
  const c = getConfig();
  return Boolean(c.token && c.chatId);
}

export function splitMessage(text) {
  if (text.length <= MAX_LEN) return [text];
  const chunks = [];
  let remaining = text;
  while (remaining.length > MAX_LEN) {
    let cut = remaining.lastIndexOf('\n', MAX_LEN);
    if (cut < MAX_LEN * 0.5) cut = MAX_LEN;
    chunks.push(remaining.slice(0, cut).trimEnd());
    remaining = remaining.slice(cut).trimStart();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

async function resolveIPv4(host) {
  const { address } = await dns.promises.lookup(host, { family: 4 });
  return address;
}

function sendOnceTo(ipv4, token, chatId, text) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
    });
    const req = https.request(
      {
        host: ipv4,
        port: 443,
        path: `/bot${token}/sendMessage`,
        method: 'POST',
        servername: TELEGRAM_HOST,
        headers: {
          Host: TELEGRAM_HOST,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body, 'utf8'),
        },
        timeout: TIMEOUT_MS,
      },
      (res) => {
        let buf = '';
        res.on('data', (c) => (buf += c));
        res.on('end', () => {
          if ((res.statusCode || 0) < 300) resolve(buf);
          else reject(new Error(`Telegram HTTP ${res.statusCode}: ${buf}`));
        });
      },
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Telegram request timeout')));
    req.write(body);
    req.end();
  });
}

async function sendOnce(token, chatId, text) {
  const ipv4 = await resolveIPv4(TELEGRAM_HOST);
  return sendOnceTo(ipv4, token, chatId, text);
}

/**
 * Send a message via Telegram. If credentials missing, write to file fallback.
 * Returns { sent: boolean, fallbackPath?: string }.
 */
export async function notify(text) {
  const { token, chatId } = getConfig();
  if (!token || !chatId) {
    const dir = dataPath('notifications');
    ensureDir(dir);
    const file = path.join(dir, `${todayStr()}.md`);
    const stamp = new Date().toISOString();
    fs.appendFileSync(file, `\n## ${stamp}\n\n${text}\n`, 'utf-8');
    return { sent: false, fallbackPath: file };
  }
  const chunks = splitMessage(text);
  for (const chunk of chunks) {
    await sendOnce(token, chatId, chunk);
    if (chunks.length > 1) await new Promise((r) => setTimeout(r, 400));
  }
  return { sent: true };
}
