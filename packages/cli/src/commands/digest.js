import fs from 'node:fs';
import path from 'node:path';
import { dataPath, getDataDir, PROMPTS_DIR } from '../lib/paths.js';
import { okrLlmBlockForYmd } from '../lib/okr-for-prompt.js';
import { todayStr } from '../lib/time.js';
import { complete, hasOpenRouterKey } from '../lib/openrouter.js';
import { resolveLang, t } from '../lib/i18n.js';

export default async function digestCmd() {
  const lang = resolveLang();
  const date = todayStr();
  const inboxPath = dataPath('inbox', `${date}.md`);
  if (!fs.existsSync(inboxPath)) {
    console.log(`! ${t('digest.no_inbox', lang)}: ${inboxPath}`);
    return;
  }
  if (!hasOpenRouterKey()) {
    console.log(`! ${t('digest.no_key', lang)}`);
    return;
  }

  const inbox = fs.readFileSync(inboxPath, 'utf-8');
  const okrBlock = okrLlmBlockForYmd(getDataDir(), date, lang);
  const promptFile = path.join(PROMPTS_DIR, `digest.${lang}.md`);
  const prompt = fs.readFileSync(promptFile, 'utf-8').replace('{{OKR}}', okrBlock).replace('{{INBOX}}', inbox);

  const { text, model } = await complete({
    system:
      lang === 'zh'
        ? '你是高效率的研究助理；精華取捨須對齊所附 OKR，以利後續檢核。'
        : 'You are a sharp research assistant; highlights must align with the OKRs provided for review.',
    user: prompt,
    maxTokens: 2048,
    temperature: 0.4,
  });

  const sectionTitle = lang === 'zh' ? '## 今日精華' : "## Today's Highlights";
  const cleaned = text.replace(/^```[\w-]*\n|\n```$/g, '').trim();

  // Drop any pre-existing highlights block, keep the rest of the inbox body.
  const headerMatch = inbox.match(/^#\s+.+\n+/);
  const head = headerMatch ? headerMatch[0] : `# Inbox — ${date}\n\n`;
  let body = inbox.slice(head.length);
  body = body.replace(/^##\s+(?:Today's Highlights|今日精華)[\s\S]*?(?=\n##\s|$)/, '').trimStart();

  const highlightsBlock = cleaned.startsWith('##') ? cleaned : `${sectionTitle}\n\n${cleaned}`;
  const out = `${head}${highlightsBlock}\n\n${body}`.trimEnd() + '\n';

  fs.writeFileSync(inboxPath, out, 'utf-8');
  console.log(`✓ ${t('digest.done', lang)} ${inboxPath}  (model: ${model})`);
}
