import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, getDataDir, DATA_SUBDIRS } from '../lib/paths.js';
import { hasOpenRouterKey, getDefaultModel } from '../lib/openrouter.js';
import { hasTelegram } from '../lib/telegram.js';
import { resolveLang, t } from '../lib/i18n.js';

export default async function doctor() {
  const lang = resolveLang();
  const checks = [];
  const ok = (msg) => checks.push({ ok: true, msg });
  const warn = (msg) => checks.push({ ok: false, msg });

  const dataDir = getDataDir();
  ok(`${t('doctor.dataDir', lang)}: ${dataDir}`);

  const missing = DATA_SUBDIRS.filter((s) => !fs.existsSync(path.join(dataDir, s)));
  if (missing.length === 0) ok(t('doctor.dirs.ok', lang));
  else warn(`${t('doctor.dirs.ok', lang)} — missing: ${missing.join(', ')} (run: tm init --tool none)`);

  const envFile = path.join(REPO_ROOT, '.env');
  if (fs.existsSync(envFile)) ok(`${t('doctor.envFile', lang)}: ${t('doctor.envFile.found', lang)}`);
  else warn(`${t('doctor.envFile', lang)}: ${t('doctor.envFile.missing', lang)}`);

  if (hasOpenRouterKey()) {
    ok(`${t('doctor.openrouter.set', lang)} ${getDefaultModel()}`);
  } else {
    warn(t('doctor.openrouter.missing', lang));
  }

  if (hasTelegram()) ok(t('doctor.telegram.set', lang));
  else warn(t('doctor.telegram.missing', lang));

  ok(`${t('doctor.lang', lang)}: ${lang}  |  ${t('doctor.tz', lang)}: ${process.env.TM_TZ || 'UTC'}`);

  console.log('time-master doctor');
  console.log('==================');
  for (const c of checks) {
    console.log(`${c.ok ? '✓' : '!'} ${c.msg}`);
  }
  const anyHard = checks.some((c) => !c.ok && c.msg.includes('missing:'));
  if (!anyHard) {
    console.log('');
    console.log(t('doctor.summary.ok', lang));
  }
}
