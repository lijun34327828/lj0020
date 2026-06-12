import {
  FileItem,
  RenameRule,
  PreviewResponse,
  ProcessResponse,
  SessionStatus,
  CHUNK_SIZE,
} from '../../shared/types';

const API_BASE = '/api';

export async function getConfig(): Promise<{
  maxFileSize: number;
  maxFilesPerSession: number;
  chunkSize: number;
  sessionExpireHours: number;
}> {
  const res = await fetch(`${API_BASE}/config`);
  const data = await res.json();
  return data.config;
}

export async function uploadChunk(
  sessionId: string,
  fileId: string,
  chunkIndex: number,
  totalChunks: number,
  fileName: string,
  fileSize: number,
  chunk: Blob
): Promise<{ success: boolean; merged?: boolean; message?: string; rateLimited?: boolean; statusCode?: number }> {
  const formData = new FormData();
  formData.append('sessionId', sessionId);
  formData.append('fileId', fileId);
  formData.append('chunkIndex', chunkIndex.toString());
  formData.append('totalChunks', totalChunks.toString());
  formData.append('fileName', fileName);
  formData.append('fileSize', fileSize.toString());
  formData.append('chunk', chunk);

  const res = await fetch(`${API_BASE}/upload/chunk`, {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  return {
    ...data,
    rateLimited: res.status === 429,
    statusCode: res.status,
  };
}

export async function preview(
  files: { originalName: string; size: number; type?: string; uploadTime?: number }[],
  rules: RenameRule[],
  sortBy?: 'name' | 'size' | 'date' | 'type',
  sortOrder?: 'asc' | 'desc',
  formatConvert?: { targetFormat: string; quality?: number }
): Promise<PreviewResponse> {
  const res = await fetch(`${API_BASE}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files, rules, sortBy, sortOrder, formatConvert }),
  });

  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '预览失败');
  }
  return data;
}

export async function process(
  sessionId: string,
  rules: RenameRule[],
  formatConvert?: { targetFormat: string; quality?: number },
  sortBy?: string,
  sortOrder?: string
): Promise<ProcessResponse> {
  const res = await fetch(`${API_BASE}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, rules, formatConvert, sortBy, sortOrder }),
  });

  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '处理失败');
  }
  return data;
}

export async function getSession(sessionId: string): Promise<SessionStatus> {
  const res = await fetch(`${API_BASE}/session/${sessionId}`);
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '获取会话失败');
  }
  return data;
}

export async function deleteSession(sessionId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/session/${sessionId}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!data.success) {
    throw new Error(data.error || '删除会话失败');
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function uploadFileWithChunks(
  sessionId: string,
  file: File,
  onProgress: (progress: number) => void
): Promise<boolean> {
  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  const MAX_RETRIES = 10;
  const CHUNK_INTERVAL_MS = 15;

  let uploadedChunks = 0;

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);

    let retries = 0;
    let success = false;

    while (retries < MAX_RETRIES) {
      try {
        const result = await uploadChunk(
          sessionId,
          fileId,
          i,
          totalChunks,
          file.name,
          file.size,
          chunk
        );

        if (result.success) {
          uploadedChunks++;
          const progress = Math.round((uploadedChunks / totalChunks) * 100);
          onProgress(progress);

          if (result.merged) {
            return true;
          }

          success = true;
          break;
        } else if (result.rateLimited) {
          retries++;
          const backoff = Math.min(200 * Math.pow(2, retries), 5000);
          await sleep(backoff);
        } else {
          retries++;
          const backoff = Math.min(300 * retries, 3000);
          await sleep(backoff);
        }
      } catch (e) {
        retries++;
        const backoff = Math.min(300 * retries, 3000);
        await sleep(backoff);
      }
    }

    if (!success) {
      throw new Error(`分片 ${i + 1}/${totalChunks} 上传失败，已重试 ${MAX_RETRIES} 次`);
    }

    if (i < totalChunks - 1) {
      await sleep(CHUNK_INTERVAL_MS);
    }
  }

  return true;
}

export function getDownloadUrl(sessionId: string, downloadId: string): string {
  return `${API_BASE}/download/${sessionId}/${downloadId}`;
}
