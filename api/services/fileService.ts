import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import archiver from 'archiver';
import { RenameRule } from '../../shared/types.js';
import { generateId, getFileExtension, getFileNameWithoutExtension, sanitizeFilename } from '../../shared/utils.js';
import { applyRenameRules } from './ruleService.js';
import { writeLog } from '../utils/logger.js';

const TEMP_DIR = path.resolve(process.cwd(), 'temp');
const LOGS_DIR = path.resolve(process.cwd(), 'logs');

export function ensureSessionDir(sessionId: string): {
  originalDir: string;
  chunksDir: string;
  processedDir: string;
} {
  const sessionDir = path.join(TEMP_DIR, sessionId);
  const originalDir = path.join(sessionDir, 'original');
  const chunksDir = path.join(sessionDir, 'chunks');
  const processedDir = path.join(sessionDir, 'processed');

  [sessionDir, originalDir, chunksDir, processedDir, TEMP_DIR, LOGS_DIR].forEach((dir) => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });

  return { originalDir, chunksDir, processedDir };
}

export async function saveChunk(
  sessionId: string,
  fileId: string,
  chunkIndex: number,
  buffer: Buffer
): Promise<void> {
  const { chunksDir } = ensureSessionDir(sessionId);
  const fileChunksDir = path.join(chunksDir, fileId);

  if (!fs.existsSync(fileChunksDir)) {
    fs.mkdirSync(fileChunksDir, { recursive: true });
  }

  const chunkPath = path.join(fileChunksDir, `${chunkIndex}.part`);
  await fs.promises.writeFile(chunkPath, buffer);
}

export async function mergeChunks(
  sessionId: string,
  fileId: string,
  originalName: string,
  totalChunks: number
): Promise<{ storedName: string; filePath: string }> {
  const { originalDir, chunksDir } = ensureSessionDir(sessionId);
  const fileChunksDir = path.join(chunksDir, fileId);
  const ext = getFileExtension(originalName);
  const storedName = `${fileId}.${ext || 'bin'}`;
  const outputPath = path.join(originalDir, storedName);

  const writeStream = fs.createWriteStream(outputPath);

  for (let i = 0; i < totalChunks; i++) {
    const chunkPath = path.join(fileChunksDir, `${i}.part`);
    const chunkBuffer = await fs.promises.readFile(chunkPath);
    writeStream.write(chunkBuffer);
    await fs.promises.unlink(chunkPath);
  }

  writeStream.end();

  await new Promise<void>((resolve, reject) => {
    writeStream.on('finish', () => resolve());
    writeStream.on('error', reject);
  });

  try {
    await fs.promises.rm(fileChunksDir, { recursive: true });
  } catch (e) {
    // ignore
  }

  const sessionDir = path.join(TEMP_DIR, sessionId);
  const metadataPath = path.join(sessionDir, 'metadata.json');
  let metadata: Record<string, { originalName: string; uploadTime: number }> = {};
  if (fs.existsSync(metadataPath)) {
    try {
      metadata = JSON.parse(await fs.promises.readFile(metadataPath, 'utf-8'));
    } catch (e) {
      // ignore
    }
  }
  metadata[fileId] = { originalName, uploadTime: Date.now() };
  await fs.promises.writeFile(metadataPath, JSON.stringify(metadata, null, 2));

  writeLog(sessionId, 'upload', `文件合并完成: ${originalName}`, { fileId, storedName });

  return { storedName, filePath: outputPath };
}

export function getFileMetadata(sessionId: string): Record<string, { originalName: string; uploadTime: number }> {
  const sessionDir = path.join(TEMP_DIR, sessionId);
  const metadataPath = path.join(sessionDir, 'metadata.json');
  if (fs.existsSync(metadataPath)) {
    try {
      return JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
    } catch (e) {
      return {};
    }
  }
  return {};
}

export async function processFiles(
  sessionId: string,
  files: { fileId: string; originalName: string }[],
  rules: RenameRule[],
  formatConvert?: { targetFormat: string; quality?: number }
): Promise<{ downloadId: string; downloadPath: string; totalFiles: number }> {
  const { originalDir, processedDir } = ensureSessionDir(sessionId);
  const downloadId = generateId();
  const zipPath = path.join(TEMP_DIR, `${sessionId}-${downloadId}.zip`);

  writeLog(sessionId, 'process', `开始处理 ${files.length} 个文件`, {
    ruleCount: rules.length,
    formatConvert,
  });

  const sortedFiles = [...files];
  const newNames: string[] = [];

  for (let i = 0; i < sortedFiles.length; i++) {
    const file = sortedFiles[i];
    const { newName } = applyRenameRules(file.originalName, rules, i, sortedFiles.length);
    newNames.push(newName);
  }

  const output = fs.createWriteStream(zipPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  archive.pipe(output);

  const streamDone = new Promise<void>((resolve, reject) => {
    output.on('close', () => resolve());
    output.on('finish', () => resolve());
    output.on('error', (err) => reject(err));
    archive.on('error', (err) => reject(err));
  });

  let archivedCount = 0;

  for (let i = 0; i < sortedFiles.length; i++) {
    const file = sortedFiles[i];
    const ext = getFileExtension(file.originalName);
    const srcPath = path.join(originalDir, `${file.fileId}.${ext || 'bin'}`);

    if (!fs.existsSync(srcPath)) {
      writeLog(sessionId, 'warning', `处理时跳过不存在的源文件: ${file.originalName}`, {
        fileId: file.fileId,
        expectedPath: srcPath,
      });
      continue;
    }

    let finalPath = srcPath;
    let finalName = newNames[i];

    if (formatConvert && formatConvert.targetFormat) {
      const targetExt = formatConvert.targetFormat.toLowerCase();
      const srcExt = getFileExtension(file.originalName).toLowerCase();

      if (['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(srcExt)) {
        try {
          const processedName = sanitizeFilename(
            `${getFileNameWithoutExtension(finalName)}.${targetExt}`
          );
          const processedPath = path.join(processedDir, `${file.fileId}.${targetExt}`);

          let sharpInstance = sharp(srcPath);

          if (targetExt === 'jpg' || targetExt === 'jpeg') {
            sharpInstance = sharpInstance.jpeg({ quality: formatConvert.quality || 80 });
          } else if (targetExt === 'png') {
            sharpInstance = sharpInstance.png({ quality: formatConvert.quality || 80 });
          } else if (targetExt === 'webp') {
            sharpInstance = sharpInstance.webp({ quality: formatConvert.quality || 80 });
          } else if (targetExt === 'avif') {
            sharpInstance = sharpInstance.avif({ quality: formatConvert.quality || 60 });
          }

          await sharpInstance.toFile(processedPath);
          finalPath = processedPath;
          finalName = processedName;
        } catch (e) {
          writeLog(sessionId, 'error', `格式转换失败: ${file.originalName}`, {
            error: (e as Error).message,
          });
        }
      }
    }

    archive.file(finalPath, { name: finalName });
    archivedCount++;
  }

  await archive.finalize();
  await streamDone;

  writeLog(sessionId, 'process', `处理完成，共 ${archivedCount}/${files.length} 个文件`, {
    downloadId,
    zipPath,
    archivedCount,
  });

  return {
    downloadId,
    downloadPath: zipPath,
    totalFiles: archivedCount,
  };
}

export function getDownloadPath(sessionId: string, downloadId: string): string | null {
  const zipPath = path.join(TEMP_DIR, `${sessionId}-${downloadId}.zip`);
  return fs.existsSync(zipPath) ? zipPath : null;
}

export async function cleanupSession(sessionId: string): Promise<void> {
  const sessionDir = path.join(TEMP_DIR, sessionId);
  const zipPattern = new RegExp(`^${sessionId}-.*\\.zip$`);

  try {
    if (fs.existsSync(sessionDir)) {
      await fs.promises.rm(sessionDir, { recursive: true });
    }

    const files = await fs.promises.readdir(TEMP_DIR);
    for (const file of files) {
      if (zipPattern.test(file)) {
        await fs.promises.unlink(path.join(TEMP_DIR, file));
      }
    }

    writeLog(sessionId, 'process', `会话文件已清理`);
  } catch (e) {
    writeLog(sessionId, 'error', `清理会话失败`, { error: (e as Error).message });
  }
}


