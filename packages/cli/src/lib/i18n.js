import { readConfig } from './paths.js';

const DICT = {
  en: {
    'cli.help.usage': 'Usage: tm <command> [args]',
    'cli.help.commands': 'Commands:',
    'cli.help.intro': 'time-master — your personal OS in plain text.',
    'cli.lang.set': 'Language set to:',
    'doctor.dataDir': 'Data dir',
    'doctor.envFile': '.env file',
    'doctor.envFile.found': 'found',
    'doctor.envFile.missing': 'missing (run: cp .env.example .env)',
    'doctor.openrouter.set': 'OpenRouter key set — model:',
    'doctor.openrouter.missing': 'OpenRouter key NOT set — digest/drucker/top5 generate/okr review will be skipped',
    'doctor.telegram.set': 'Telegram bot + chat id set',
    'doctor.telegram.missing': 'Telegram NOT set — notify will write to data/notifications/ instead',
    'doctor.lang': 'Language',
    'doctor.tz': 'Timezone',
    'doctor.dirs.ok': 'Data sub-dirs OK',
    'doctor.summary.ok': 'time-master is ready.',
    'log.logged': 'logged',
    'log.appended': 'appended to',
    'init.created': 'created',
    'init.envCopied': '.env created from .env.example',
    'init.envExists': '.env already exists, leaving as-is',
    'init.toolInstalled': 'installed integration:',
    'init.done': 'time-master initialized.',
    'fetch.done': 'inbox written:',
    'fetch.empty': 'no sources configured (edit config/sources.yaml)',
    'fetch.skipFail': 'skipped (fetch failed):',
    'digest.no_inbox': 'no inbox file for today',
    'digest.no_key': 'OPENROUTER_API_KEY not set; skipping digest',
    'digest.done': 'digest written into',
    'weekly.done': 'weekly report written:',
    'weekly.no_logs': 'no log entries this week — wrote a stub',
    'drucker.no_weekly': 'no weekly report; run `tm weekly` first',
    'drucker.no_key': 'OPENROUTER_API_KEY not set; skipping drucker',
    'drucker.done': 'drucker report written:',
    'top5.set': 'Top 5 saved for',
    'top5.show.empty': 'No Top 5 set for',
    'top5.notify.sent': 'pushed Top 5 via Telegram',
    'top5.notify.fallback': 'Telegram not configured; wrote to',
    'top5.generate.done': 'AI Top 5 written:',
    'top5.generate.no_input': 'no time log and no inbox for that day — cannot generate Top 5',
    'top5.generate.no_key': 'OPENROUTER_API_KEY not set; skipping Top 5 generation',
    'top5.generate.parse_failed': 'model output could not be parsed as 5 items',
    'okr.created': 'OKR file created:',
    'okr.exists': 'OKR file already exists, leaving as-is:',
    'okr.review.no_key': 'OPENROUTER_API_KEY not set; skipping OKR review',
    'okr.review.done': 'OKR review written:',
    'okr.review.no_file': 'No OKR file found at',
    'notify.sent': 'sent via Telegram',
    'notify.fallback': 'Telegram not set; wrote to',
    'web.starting': 'Starting web dashboard at',
  },
  zh: {
    'cli.help.usage': '用法: tm <指令> [參數]',
    'cli.help.commands': '指令：',
    'cli.help.intro': 'time-master — 你的純文字個人作業系統。',
    'cli.lang.set': '語言已設定為：',
    'doctor.dataDir': '資料目錄',
    'doctor.envFile': '.env 檔案',
    'doctor.envFile.found': '已找到',
    'doctor.envFile.missing': '不存在（請執行：cp .env.example .env）',
    'doctor.openrouter.set': 'OpenRouter key 已設定 — 模型：',
    'doctor.openrouter.missing': '未設 OpenRouter key — digest/drucker/top5 generate/okr review 會被略過',
    'doctor.telegram.set': 'Telegram bot + chat id 已設定',
    'doctor.telegram.missing': '未設 Telegram — notify 會改寫到 data/notifications/',
    'doctor.lang': '語言',
    'doctor.tz': '時區',
    'doctor.dirs.ok': '資料子目錄 OK',
    'doctor.summary.ok': 'time-master 已就緒。',
    'log.logged': '已記錄',
    'log.appended': '已寫入：',
    'init.created': '已建立',
    'init.envCopied': '已從 .env.example 複製 .env',
    'init.envExists': '.env 已存在，未覆蓋',
    'init.toolInstalled': '已安裝整合：',
    'init.done': 'time-master 初始化完成。',
    'fetch.done': '已寫入 inbox：',
    'fetch.empty': '尚未設定來源（請編輯 config/sources.yaml）',
    'fetch.skipFail': '略過（抓取失敗）：',
    'digest.no_inbox': '今日無 inbox 檔案',
    'digest.no_key': '未設 OPENROUTER_API_KEY，略過 digest',
    'digest.done': 'digest 已寫入',
    'weekly.done': '週報已寫入：',
    'weekly.no_logs': '本週無 log — 已寫入空白週報',
    'drucker.no_weekly': '未找到週報，請先執行 `tm weekly`',
    'drucker.no_key': '未設 OPENROUTER_API_KEY，略過 drucker',
    'drucker.done': '杜拉克週報已寫入：',
    'top5.set': 'Top 5 已儲存於',
    'top5.show.empty': '此日尚無 Top 5：',
    'top5.notify.sent': '已透過 Telegram 推送 Top 5',
    'top5.notify.fallback': 'Telegram 未設定，改寫入：',
    'top5.generate.done': 'AI Top 5 已寫入：',
    'top5.generate.no_input': '該日尚無時間紀錄且無 Inbox，無法產生 Top 5',
    'top5.generate.no_key': '未設 OPENROUTER_API_KEY，略過 Top 5 產生',
    'top5.generate.parse_failed': '模型輸出無法解析為五條清單',
    'okr.created': '已建立 OKR 檔案：',
    'okr.exists': 'OKR 檔案已存在，未覆蓋：',
    'okr.review.no_key': '未設 OPENROUTER_API_KEY，略過 OKR review',
    'okr.review.done': 'OKR 檢核已寫入：',
    'okr.review.no_file': '找不到 OKR 檔案：',
    'notify.sent': '已透過 Telegram 送出',
    'notify.fallback': '未設定 Telegram，改寫入：',
    'web.starting': '啟動 Web Dashboard：',
  },
};

let cachedLang = null;

export function resolveLang(override) {
  if (override === 'en' || override === 'zh') return override;
  if (cachedLang) return cachedLang;
  const cfg = readConfig();
  const env = process.env.TM_LANG;
  const v = (cfg.lang || env || 'en').toLowerCase();
  cachedLang = v === 'zh' || v === 'zh-hant' || v === 'zh-tw' ? 'zh' : 'en';
  return cachedLang;
}

export function setLangOverride(lang) {
  if (lang === 'en' || lang === 'zh') cachedLang = lang;
}

export function t(key, lang) {
  const l = resolveLang(lang);
  return DICT[l]?.[key] ?? DICT.en[key] ?? key;
}
