import OpenAI from 'openai';

const DEFAULT_MODEL = 'minimax/minimax-m2.7';
const DEFAULT_FALLBACK = 'google/gemma-4-31b-it';

function getKey() {
  return (process.env.OPENROUTER_API_KEY || '').trim();
}

export function hasOpenRouterKey() {
  return getKey().length > 0;
}

export function getDefaultModel() {
  return (process.env.OPENROUTER_MODEL || '').trim() || DEFAULT_MODEL;
}

export function getFallbackModel() {
  return (process.env.OPENROUTER_FALLBACK_MODEL || '').trim() || DEFAULT_FALLBACK;
}

function client() {
  return new OpenAI({
    apiKey: getKey(),
    baseURL: 'https://openrouter.ai/api/v1',
    defaultHeaders: {
      'HTTP-Referer': 'https://github.com/time-master',
      'X-Title': 'time-master',
    },
  });
}

/**
 * Call OpenRouter chat completion. Returns {text, model, usage}.
 * Tries primary model first; on empty content / error, retries with fallback.
 */
export async function complete({ system, user, maxTokens = 4096, temperature = 0.7 }) {
  if (!hasOpenRouterKey()) {
    throw new Error('OPENROUTER_API_KEY not set');
  }
  const oai = client();
  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: user });

  const chain = [getDefaultModel(), getFallbackModel()].filter(
    (m, i, arr) => m && arr.indexOf(m) === i,
  );

  let lastErr = null;
  for (let i = 0; i < chain.length; i++) {
    const model = chain[i];
    try {
      const res = await oai.chat.completions.create({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      });
      const text = (res.choices?.[0]?.message?.content || '').trim();
      if (text) {
        return { text, model, usage: res.usage };
      }
      lastErr = new Error(`${model} returned empty content`);
      if (i < chain.length - 1) {
        console.warn(`[openrouter] ${model} empty; trying fallback ${chain[i + 1]}`);
      }
    } catch (e) {
      lastErr = e;
      const msg = e?.message || String(e);
      if (i < chain.length - 1) {
        console.warn(`[openrouter] ${model} failed: ${msg} — trying ${chain[i + 1]}`);
      }
    }
  }
  throw lastErr || new Error('OpenRouter: all models failed');
}
