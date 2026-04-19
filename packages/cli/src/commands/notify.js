import { notify } from '../lib/telegram.js';
import { resolveLang, t } from '../lib/i18n.js';

export default async function notifyCmd(args) {
  const lang = resolveLang();
  const text = args.join(' ').trim();
  if (!text) {
    console.error('Usage: tm notify "<message>"');
    process.exit(2);
  }
  const res = await notify(text);
  if (res.sent) console.log(`✓ ${t('notify.sent', lang)}`);
  else console.log(`• ${t('notify.fallback', lang)} ${res.fallbackPath}`);
}
