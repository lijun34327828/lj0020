import fs from 'node:fs';
import path from 'node:path';
import { SESSION_EXPIRE_HOURS } from '../../shared/types.js';

const TEMP_DIR = path.resolve(process.cwd(), 'temp');

export async function cleanupExpiredFiles(): Promise<{ deleted: number; freedSpace: number }> {
  let deletedCount = 0;
  let freedSpace = 0;
  const now = Date.now();
  const expireMs = SESSION_EXPIRE_HOURS * 60 * 60 * 1000;

  if (!fs.existsSync(TEMP_DIR)) {
    return { deleted: 0, freedSpace: 0 };
  }

  const entries = await fs.promises.readdir(TEMP_DIR, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(TEMP_DIR, entry.name);

    try {
      const stats = await fs.promises.stat(entryPath);
      const age = now - stats.mtimeMs;

      if (age > expireMs) {
        if (entry.isDirectory()) {
          const dirSize = await calculateDirectorySize(entryPath);
          await fs.promises.rm(entryPath, { recursive: true });
          deletedCount++;
          freedSpace += dirSize;
        } else if (entry.isFile() && entry.name.endsWith('.zip')) {
          freedSpace += stats.size;
          await fs.promises.unlink(entryPath);
          deletedCount++;
        }
      }
    } catch (e) {
      console.error(`Failed to cleanup ${entryPath}:`, e);
    }
  }

  console.log(
    `[Cleanup] Deleted ${deletedCount} items, freed ${formatBytes(freedSpace)} at ${new Date().toISOString()}`
  );

  return { deleted: deletedCount, freedSpace };
}

async function calculateDirectorySize(dirPath: string): Promise<number> {
  let total = 0;
  const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(dirPath, entry.name);
    const stats = await fs.promises.stat(entryPath);

    if (entry.isDirectory()) {
      total += await calculateDirectorySize(entryPath);
    } else {
      total += stats.size;
    }
  }

  return total;
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function startCleanupScheduler(intervalMs: number = 60 * 60 * 1000): NodeJS.Timeout {
  console.log(`[Cleanup] Scheduler started, running every ${intervalMs / 1000 / 60} minutes`);

  return setInterval(() => {
    cleanupExpiredFiles().catch((e) => {
      console.error('[Cleanup] Scheduled cleanup failed:', e);
    });
  }, intervalMs);
}
