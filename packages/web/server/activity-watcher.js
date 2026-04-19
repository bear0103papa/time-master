import path from 'node:path';
import { watch } from 'chokidar';
import { recordActivity, isActivityLogDataBasename } from './activity-log.js';

/**
 * @param {string} dataDir absolute data root (same as TM getDataDir)
 * @returns {import('chokidar').FSWatcher | null}
 */
export function startActivityWatcher(dataDir) {
  const watcher = watch(dataDir, {
    ignored: [
      /(^|[/\\])\../,
      '**/node_modules/**',
      (p) => isActivityLogDataBasename(path.basename(p)),
    ],
    persistent: true,
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 },
  });

  function onEvent(filePath, event) {
    const rel = path.relative(dataDir, filePath).split(path.sep).join('/');
    if (!rel || rel.startsWith('..')) return;
    const verb = event === 'add' ? '新增' : event === 'unlink' ? '刪除' : '變更';
    console.log(`[activity-watch] ${verb} ${rel}`);
    recordActivity(dataDir, {
      source: 'file_change',
      summary: `${verb} ${rel}`,
      payload: { path: rel, event },
    });
  }

  watcher.on('add', (fp) => onEvent(fp, 'add'));
  watcher.on('change', (fp) => onEvent(fp, 'change'));
  watcher.on('unlink', (fp) => onEvent(fp, 'unlink'));

  watcher.on('ready', () => {
    console.log(`[activity-watch] watching ${dataDir}`);
  });
  watcher.on('error', (err) => {
    console.error('[activity-watch] error:', err);
  });

  return watcher;
}
