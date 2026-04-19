import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { REPO_ROOT } from './lib/paths.js';
import { setLangOverride } from './lib/i18n.js';

// Load .env from repo root (silent if missing)
const envPath = path.join(REPO_ROOT, '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const COMMANDS = {
  doctor: () => import('./commands/doctor.js'),
  init: () => import('./commands/init.js'),
  log: () => import('./commands/log.js'),
  fetch: () => import('./commands/fetch.js'),
  digest: () => import('./commands/digest.js'),
  weekly: () => import('./commands/weekly.js'),
  drucker: () => import('./commands/drucker.js'),
  top5: () => import('./commands/top5.js'),
  okr: () => import('./commands/okr.js'),
  notify: () => import('./commands/notify.js'),
  web: () => import('./commands/web.js'),
};

function printHelp() {
  console.log(`
time-master — your personal OS in plain text.

Usage:
  tm <command> [args]

Commands:
  doctor                       Check env, data dir, keys
  init [--tool TOOL] [--lang]  Create data dirs, copy .env, install AI tool skills
                               TOOL = cursor | claude | antigravity | all | none
  log "<note>" [--type T] [--tag X[,Y]]
                               Append one entry to today's jsonl
  fetch [--date YYYY-MM-DD]     Pull RSS/Nitter sources into data/inbox/<date>.md
  digest                       LLM-tag today's inbox, prepend "Today's Highlights"
  weekly [--week YYYY-Www]     Aggregate logs for that ISO week → data/reports/<W>.md
  drucker [--notify]           Drucker 4-question coaching on this week's report
  top5 set "<a>" "<b>" ...     Set today's Top 5 Things
  top5 show [DATE]             Show Top 5 for a date (default today)
  top5 generate [DATE]         LLM Top 5 from today's log + inbox + OKR (alias: gen)
  top5 notify [DATE]           Push Top 5 via Telegram (or write to notifications/)
  okr quarter init             Create this quarter's OKR file from template
  okr quarter show [PERIOD]    Print quarter OKR (PERIOD like 2026-Q2)
  okr quarter review [--notify]
                               LLM review this quarter's OKR vs weekly reports
  okr year   init|show|review  Same as above for the annual OKR
  notify "<text>"              Send arbitrary text via Telegram
  web [--port N] [--write]     Boot the web dashboard (Vite + Express read-API)

Global options:
  --lang en|zh                 Force language for this run (default: TM_LANG or 'en')

Get started:
  tm doctor
  tm init --tool none
  tm log "first entry" --type code --tag smoke
  tm weekly
  tm web

Docs: ./docs/quickstart.md
`);
}

function parseGlobalLang(args) {
  const idx = args.indexOf('--lang');
  if (idx >= 0 && args[idx + 1]) {
    const v = args[idx + 1];
    args.splice(idx, 2);
    if (v === 'en' || v === 'zh') {
      setLangOverride(v);
      process.env.TM_LANG = v;
    }
  }
}

export async function run(argv) {
  const args = [...argv];
  parseGlobalLang(args);

  const cmd = args.shift();
  if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
    printHelp();
    return;
  }
  if (cmd === '-v' || cmd === '--version' || cmd === 'version') {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, 'packages', 'cli', 'package.json'), 'utf-8'),
    );
    console.log(`time-master v${pkg.version}`);
    return;
  }
  if (!COMMANDS[cmd]) {
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(2);
  }
  const mod = await COMMANDS[cmd]();
  await mod.default(args);
}
