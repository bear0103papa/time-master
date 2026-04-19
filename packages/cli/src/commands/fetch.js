import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import http from 'node:http';
import { CONFIG_DIR, dataPath, ensureDir } from '../lib/paths.js';
import { todayStr } from '../lib/time.js';
import { resolveLang, t } from '../lib/i18n.js';

/** Tiny YAML parser supporting only the shape used by config/sources.yaml:
 *   sources:
 *     - name: stratechery
 *       url: https://stratechery.com/feed/
 *     - name: hn
 *       url: https://hnrss.org/frontpage
 */
function parseYaml(text) {
  const out = { sources: [] };
  let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').replace(/\s+$/, '');
    if (!line.trim()) continue;
    if (/^sources:\s*$/.test(line)) continue;
    const m1 = line.match(/^\s*-\s+name:\s*(.+)$/);
    if (m1) {
      if (cur) out.sources.push(cur);
      cur = { name: m1[1].trim() };
      continue;
    }
    const m2 = line.match(/^\s+url:\s*(.+)$/);
    if (m2 && cur) {
      cur.url = m2[1].trim();
      continue;
    }
  }
  if (cur) out.sources.push(cur);
  return out;
}

function fetchUrl(url, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https://') ? https : http;
    const req = lib.get(url, { headers: { 'User-Agent': 'time-master/0.1' } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        if (res.headers.location) {
          resolve(fetchUrl(res.headers.location, timeout));
          return;
        }
      }
      if ((res.statusCode || 0) >= 400) {
        reject(new Error(`HTTP ${res.statusCode}`));
        return;
      }
      let buf = '';
      res.on('data', (c) => (buf += c));
      res.on('end', () => resolve(buf));
    });
    req.on('error', reject);
    req.setTimeout(timeout, () => req.destroy(new Error('timeout')));
  });
}

/** Extract <title> + <link> + <description> items from RSS/Atom (best effort). */
function extractItems(xml, max = 8) {
  const items = [];
  const itemRe = /<item[\s\S]*?<\/item>|<entry[\s\S]*?<\/entry>/g;
  let m;
  while ((m = itemRe.exec(xml)) && items.length < max) {
    const block = m[0];
    const title = (block.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1] || '';
    const link =
      (block.match(/<link[^>]*href="([^"]+)"/) || [])[1] ||
      (block.match(/<link[^>]*>([\s\S]*?)<\/link>/) || [])[1] ||
      '';
    items.push({
      title: stripCdata(title).trim(),
      link: stripCdata(link).trim(),
    });
  }
  return items;
}
function stripCdata(s) {
  return s.replace(/<!\[CDATA\[/g, '').replace(/\]\]>/g, '').replace(/<[^>]+>/g, '');
}

function pullDateArg(argv) {
  const args = [...argv];
  const i = args.indexOf('--date');
  if (i >= 0 && args[i + 1]) {
    const d = args[i + 1];
    args.splice(i, 2);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return { date: d, rest: args };
  }
  return { date: null, rest: args };
}

export default async function fetchCmd(argv = []) {
  const lang = resolveLang();
  const { date: dateOpt, rest } = pullDateArg(argv);
  if (rest.length) {
    console.error('Usage: tm fetch [--date YYYY-MM-DD]');
    process.exit(2);
  }
  const cfgFile = path.join(CONFIG_DIR, 'sources.yaml');
  if (!fs.existsSync(cfgFile)) {
    console.log(`! ${t('fetch.empty', lang)}`);
    return;
  }
  const cfg = parseYaml(fs.readFileSync(cfgFile, 'utf-8'));
  const date = dateOpt || todayStr();
  const out = dataPath('inbox', `${date}.md`);
  ensureDir(path.dirname(out));

  const lines = [`# Inbox — ${date}`, ''];

  for (const src of cfg.sources) {
    if (!src.url) continue;
    lines.push(`## ${src.name}`);
    lines.push('');
    try {
      const xml = await fetchUrl(src.url);
      const items = extractItems(xml);
      if (items.length === 0) {
        lines.push('_(no items extracted)_');
      } else {
        for (const it of items) {
          lines.push(`- [${it.title || '(no title)'}](${it.link})`);
        }
      }
    } catch (e) {
      lines.push(`_${t('fetch.skipFail', lang)} ${e?.message || e}_`);
    }
    lines.push('');
  }

  fs.writeFileSync(out, lines.join('\n'), 'utf-8');
  console.log(`✓ ${t('fetch.done', lang)} ${out}`);
}
