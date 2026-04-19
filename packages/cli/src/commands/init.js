import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, INTEGRATIONS_DIR, ensureDataDirs, writeConfig, readConfig } from '../lib/paths.js';
import { resolveLang, t, setLangOverride } from '../lib/i18n.js';

function parseArgs(args) {
  const out = { tool: 'none', lang: null };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--tool' && args[i + 1]) {
      out.tool = args[++i];
    } else if (a.startsWith('--tool=')) {
      out.tool = a.split('=')[1];
    } else if (a === '--lang' && args[i + 1]) {
      out.lang = args[++i];
    } else if (a.startsWith('--lang=')) {
      out.lang = a.split('=')[1];
    }
  }
  return out;
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return false;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
  return true;
}

function installTool(tool, cwd) {
  if (tool === 'none' || !tool) return;
  const tools = tool === 'all' ? ['cursor', 'claude-code', 'antigravity'] : [tool];
  for (const tName of tools) {
    const aliases = { claude: 'claude-code', anti: 'antigravity' };
    const name = aliases[tName] || tName;
    const src = path.join(INTEGRATIONS_DIR, name);
    if (!fs.existsSync(src)) {
      console.warn(`! integration not found: ${name}`);
      continue;
    }
    copyDir(src, cwd);
    console.log(`✓ ${t('init.toolInstalled')} ${name}`);
  }
}

export default async function init(args) {
  const opts = parseArgs(args);
  if (opts.lang) {
    setLangOverride(opts.lang);
    process.env.TM_LANG = opts.lang;
  }
  const lang = resolveLang();

  ensureDataDirs();
  console.log(`✓ ${t('init.created', lang)} data/`);

  // Persist lang in config
  const cfg = readConfig();
  if (opts.lang) cfg.lang = opts.lang;
  if (!cfg.createdAt) cfg.createdAt = new Date().toISOString();
  writeConfig(cfg);

  // Copy .env if missing
  const envExample = path.join(REPO_ROOT, '.env.example');
  const envFile = path.join(REPO_ROOT, '.env');
  if (!fs.existsSync(envFile) && fs.existsSync(envExample)) {
    fs.copyFileSync(envExample, envFile);
    console.log(`✓ ${t('init.envCopied', lang)}`);
  } else if (fs.existsSync(envFile)) {
    console.log(`• ${t('init.envExists', lang)}`);
  }

  // Install integration into cwd
  installTool(opts.tool, process.cwd());

  console.log('');
  console.log(t('init.done', lang));
}
