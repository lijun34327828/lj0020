import { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  saveChunk,
  mergeChunks,
  processFiles,
  getDownloadPath,
  cleanupSession,
  getFileMetadata,
} from '../services/fileService.js';
import { generatePreview } from '../services/ruleService.js';
import { writeLog } from '../utils/logger.js';
import { MAX_FILES_PER_SESSION, MAX_FILE_SIZE, CHUNK_SIZE } from '../../shared/types.js';
import { generateId, getFileExtension } from '../../shared/utils.js';

const sessionFileMap = new Map<string, Map<string, { originalName: string; totalChunks: number; uploadedChunks: Set<number> }>>();

export async function uploadChunk(req: Request, res: Response) {
  try {
    const { sessionId, fileId, chunkIndex, totalChunks, fileName, fileSize } = req.body;

    if (!sessionId || !fileId || chunkIndex === undefined || !totalChunks || !fileName) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    if (parseInt(fileSize) > MAX_FILE_SIZE) {
      return res.status(400).json({ success: false, error: '文件大小超过限制' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, error: '没有上传文件块' });
    }

    await saveChunk(sessionId, fileId, parseInt(chunkIndex), req.file.buffer);

    if (!sessionFileMap.has(sessionId)) {
      sessionFileMap.set(sessionId, new Map());
    }

    const fileMap = sessionFileMap.get(sessionId)!;
    if (!fileMap.has(fileId)) {
      fileMap.set(fileId, {
        originalName: fileName,
        totalChunks: parseInt(totalChunks),
        uploadedChunks: new Set(),
      });
    }

    const fileInfo = fileMap.get(fileId)!;
    fileInfo.uploadedChunks.add(parseInt(chunkIndex));

    const allUploaded = fileInfo.uploadedChunks.size === fileInfo.totalChunks;
    let merged = false;

    if (allUploaded) {
      await mergeChunks(sessionId, fileId, fileInfo.originalName, fileInfo.totalChunks);
      fileMap.delete(fileId);
      merged = true;
    }

    res.json({
      success: true,
      merged,
      message: merged ? '文件上传完成' : '分片上传成功',
    });
  } catch (e) {
    console.error('Upload chunk error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export async function preview(req: Request, res: Response) {
  try {
    const { files, rules, sortBy, sortOrder, formatConvert } = req.body;

    if (!files || !rules) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    if (files.length > MAX_FILES_PER_SESSION) {
      return res.status(400).json({ success: false, error: `最多只能处理 ${MAX_FILES_PER_SESSION} 个文件` });
    }

    const result = generatePreview(files, rules, sortBy, sortOrder, formatConvert);

    res.json({
      success: true,
      ...result,
    });
  } catch (e) {
    console.error('Preview error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export async function processRequest(req: Request, res: Response) {
  try {
    const { sessionId, rules, formatConvert, sortBy, sortOrder } = req.body;

    if (!sessionId || !rules) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    const sessionDir = path.resolve(process.cwd(), 'temp', sessionId, 'original');
    if (!fs.existsSync(sessionDir)) {
      return res.status(404).json({ success: false, error: '会话不存在或已过期' });
    }

    const metadata = getFileMetadata(sessionId);
    const files = await fs.promises.readdir(sessionDir);
    const fileInfoList = files
      .filter((f) => !f.startsWith('.'))
      .map((f) => {
        const filePath = path.join(sessionDir, f);
        const stats = fs.statSync(filePath);
        const fileId = f.replace(/\.[^.]+$/, '');
        const fileMeta = metadata[fileId];
        const originalName = fileMeta?.originalName || f;
        const uploadTime = fileMeta?.uploadTime || stats.mtimeMs;
        return {
          fileId,
          originalName,
          size: stats.size,
          uploadTime,
          ext: getFileExtension(originalName),
        };
      });

    if (fileInfoList.length === 0) {
      return res.status(400).json({ success: false, error: '没有可处理的文件' });
    }

    const sortedFiles = [...fileInfoList];
    if (sortBy) {
      const order = sortOrder === 'desc' ? -1 : 1;
      sortedFiles.sort((a, b) => {
        if (sortBy === 'name') return a.originalName.localeCompare(b.originalName) * order;
        if (sortBy === 'size') return (a.size - b.size) * order;
        if (sortBy === 'date') return (a.uploadTime - b.uploadTime) * order;
        if (sortBy === 'type') return a.ext.localeCompare(b.ext) * order;
        return 0;
      });
    }

    const processFilesList = sortedFiles.map((f) => ({
      fileId: f.fileId,
      originalName: f.originalName,
    }));

    const result = await processFiles(
      sessionId,
      processFilesList,
      rules,
      formatConvert
    );

    res.json({
      success: true,
      downloadId: result.downloadId,
      totalFiles: result.totalFiles,
      downloadUrl: `/api/download/${sessionId}/${result.downloadId}`,
    });
  } catch (e) {
    console.error('Process error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export async function download(req: Request, res: Response) {
  try {
    const { sessionId, downloadId } = req.params;

    if (!sessionId || !downloadId) {
      return res.status(400).json({ success: false, error: '缺少必要参数' });
    }

    const downloadPath = getDownloadPath(sessionId, downloadId);

    if (!downloadPath) {
      return res.status(404).json({ success: false, error: '下载文件不存在或已过期' });
    }

    const stats = fs.statSync(downloadPath);
    const fileName = `processed_files_${Date.now()}.zip`;

    writeLog(sessionId, 'download', `文件下载: ${fileName}`, { downloadId, size: stats.size });

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', stats.size);

    const stream = fs.createReadStream(downloadPath);
    stream.pipe(res);
  } catch (e) {
    console.error('Download error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export async function getSession(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ success: false, error: '缺少会话ID' });
    }

    const sessionDir = path.resolve(process.cwd(), 'temp', sessionId);
    if (!fs.existsSync(sessionDir)) {
      return res.status(404).json({ success: false, error: '会话不存在' });
    }

    const stats = fs.statSync(sessionDir);
    const originalDir = path.join(sessionDir, 'original');
    let totalFiles = 0;
    let totalSize = 0;

    if (fs.existsSync(originalDir)) {
      const files = await fs.promises.readdir(originalDir);
      totalFiles = files.filter((f) => !f.startsWith('.')).length;
      for (const file of files) {
        if (!file.startsWith('.')) {
          const filePath = path.join(originalDir, file);
          const fileStats = fs.statSync(filePath);
          totalSize += fileStats.size;
        }
      }
    }

    res.json({
      success: true,
      sessionId,
      createdAt: stats.birthtimeMs,
      expiresAt: stats.birthtimeMs + 24 * 60 * 60 * 1000,
      totalFiles,
      totalSize,
      status: 'active',
    });
  } catch (e) {
    console.error('Get session error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export async function deleteSession(req: Request, res: Response) {
  try {
    const { sessionId } = req.params;

    if (!sessionId) {
      return res.status(400).json({ success: false, error: '缺少会话ID' });
    }

    await cleanupSession(sessionId);
    sessionFileMap.delete(sessionId);

    res.json({ success: true, message: '会话已清理' });
  } catch (e) {
    console.error('Delete session error:', e);
    res.status(500).json({ success: false, error: (e as Error).message });
  }
}

export function getConfig(req: Request, res: Response) {
  res.json({
    success: true,
    config: {
      maxFileSize: MAX_FILE_SIZE,
      maxFilesPerSession: MAX_FILES_PER_SESSION,
      chunkSize: CHUNK_SIZE,
      sessionExpireHours: 24,
    },
  });
}
