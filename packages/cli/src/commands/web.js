import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO_ROOT } from '../lib/paths.js';
import { resolveLang, t } from '../lib/i18n.js';

function parseArgs(args) {
  const out = { port: 5173, write: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--port' && args[i + 1]) out.port = parseInt(args[++i], 10);
    else if (a.startsWith('--port=')) out.port = parseInt(a.split('=')[1], 10);
    else if (a === '--write') out.write = true;
  }
  return out;
}

export default async function webCmd(args) {
  const opts = parseArgs(args);
  const lang = resolveLang();
  const webDir = path.join(REPO_ROOT, 'packages', 'web');

  console.log(`✓ ${t('web.starting', lang)} http://localhost:${opts.port}`);
  console.log(`  data dir: ${process.env.TM_DATA_DIR || '(default)'}`);
  if (opts.write) console.log('  TM_WEB_WRITE=1 — log POST endpoint enabled');

  const env = { ...process.env, TM_WEB_PORT: String(opts.port) };
  if (opts.write) env.TM_WEB_WRITE = '1';

  const child = spawn('npm', ['run', 'dev'], {
    cwd: webDir,
    env,
    stdio: 'inherit',
  });
  child.on('exit', (code) => process.exit(code || 0));
}
