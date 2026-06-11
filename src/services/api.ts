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
): Promise<{ success: boolean; merged?: boolean; message?: string }> {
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

  return res.json();
}

export async function preview(
  files: { originalName: string; size: number; type?: string }[],
  rules: RenameRule[]
): Promise<PreviewResponse> {
  const res = await fetch(`${API_BASE}/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files, rules }),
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

export async function uploadFileWithChunks(
  sessionId: string,
  file: File,
  onProgress: (progress: number) => void
): Promise<boolean> {
  const fileId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, file.size);
    const chunk = file.slice(start, end);

    const result = await uploadChunk(
      sessionId,
      fileId,
      i,
      totalChunks,
      file.name,
      file.size,
      chunk
    );

    const progress = Math.round(((i + 1) / totalChunks) * 100);
    onProgress(progress);

    if (!result.success) {
      throw new Error(result.message || '上传失败');
    }

    if (result.merged) {
      return true;
    }
  }

  return true;
}

export function getDownloadUrl(sessionId: string, downloadId: string): string {
  return `${API_BASE}/download/${sessionId}/${downloadId}`;
}
