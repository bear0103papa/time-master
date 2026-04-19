import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Repo root: .../packages/cli/src/lib → up 4 */
export const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..');

/** Where prompts/templates/integrations live (within the repo) */
export const PACKAGE_ROOT = path.resolve(__dirname, '..', '..');
export const PROMPTS_DIR = path.join(PACKAGE_ROOT, 'src', 'prompts');
export const TEMPLATES_DIR = path.join(REPO_ROOT, 'templates');
export const INTEGRATIONS_DIR = path.join(REPO_ROOT, 'integrations');
export const CONFIG_DIR = path.join(REPO_ROOT, 'config');

/**
 * Data directory resolution:
 *   1. TM_DATA_DIR env (absolute or relative to cwd)
 *   2. ./data inside cwd if cwd has package.json with "time-master"
 *   3. ./data inside REPO_ROOT
 *   4. ~/.time-master/data
 */
export function getDataDir() {
  const env = process.env.TM_DATA_DIR;
  if (env && env.trim()) {
    return path.isAbsolute(env) ? env : path.resolve(process.cwd(), env);
  }
  const cwdData = path.join(process.cwd(), 'data');
  const cwdPkg = path.join(process.cwd(), 'package.json');
  if (fs.existsSync(cwdPkg)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(cwdPkg, 'utf-8'));
      if (pkg.name === 'time-master' || pkg.name?.includes('time-master')) {
        return cwdData;
      }
    } catch {}
  }
  const repoData = path.join(REPO_ROOT, 'data');
  if (fs.existsSync(REPO_ROOT)) return repoData;
  return path.join(os.homedir(), '.time-master', 'data');
}

export function dataPath(...segments) {
  return path.join(getDataDir(), ...segments);
}

export function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
  return p;
}

/** All standard data sub-directories. */
export const DATA_SUBDIRS = ['log', 'inbox', 'reports', 'okr', 'top5', 'notifications'];

export function ensureDataDirs() {
  const root = getDataDir();
  ensureDir(root);
  for (const sub of DATA_SUBDIRS) ensureDir(path.join(root, sub));
}

/** Read persisted user config (./data/config.json), returns {} if missing. */
export function readConfig() {
  const p = dataPath('config.json');
  if (!fs.existsSync(p)) return {};
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  } catch {
    return {};
  }
}

export function writeConfig(cfg) {
  ensureDataDirs();
  const p = dataPath('config.json');
  fs.writeFileSync(p, JSON.stringify(cfg, null, 2) + '\n', 'utf-8');
}
