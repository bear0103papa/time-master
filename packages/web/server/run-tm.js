import { spawn } from 'node:child_process';
import path from 'node:path';

/**
 * Run the repo `tm` CLI with TM_DATA_DIR set (child env copy; no parent mutation).
 * @param {{ repoRoot: string; dataDir: string; argv: string[]; timeoutMs?: number }} opts
 * @returns {Promise<{ ok: true; output: string } | { ok: false; error: string }>}
 */
export function runTmCli(opts) {
  const { repoRoot, dataDir, argv } = opts;
  const timeoutMs = opts.timeoutMs ?? 120_000;
  const tmBin = path.join(repoRoot, 'packages', 'cli', 'bin', 'tm.js');

  return new Promise((resolve) => {
    const child = spawn(process.execPath, [tmBin, ...argv], {
      cwd: repoRoot,
      env: { ...process.env, TM_DATA_DIR: dataDir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      try {
        child.kill('SIGTERM');
      } catch {}
      settled = true;
      resolve({ ok: false, error: 'timeout' });
    }, timeoutMs);

    child.stdout.on('data', (d) => {
      out += d;
    });
    child.stderr.on('data', (d) => {
      err += d;
    });
    child.on('error', (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, error: e?.message || String(e) });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const merged = (out + err).trim();
      if (code === 0) resolve({ ok: true, output: merged });
      else resolve({ ok: false, error: merged || `exit ${code}` });
    });
  });
}
