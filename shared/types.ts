export interface FileItem {
  id: string;
  originalName: string;
  newName: string;
  size: number;
  type: string;
  uploadTime: number;
  status: 'pending' | 'uploading' | 'uploaded' | 'processing' | 'done' | 'error';
  uploadProgress: number;
  errorMessage?: string;
  chunks?: {
    total: number;
    uploaded: number;
  };
}

export type RuleType = 'prefix' | 'suffix' | 'sequence' | 'regex' | 'timestamp' | 'extension';

export interface RenameRule {
  id: string;
  type: RuleType;
  enabled: boolean;
  config: Record<string, any>;
}

export interface ProcessConfig {
  sessionId: string;
  files: string[];
  rules: RenameRule[];
  formatConvert?: {
    targetFormat: string;
    quality?: number;
  };
  sortBy?: 'name' | 'size' | 'date' | 'type';
  sortOrder?: 'asc' | 'desc';
}

export interface UploadChunkRequest {
  sessionId: string;
  fileId: string;
  chunkIndex: number;
  totalChunks: number;
  fileName: string;
  fileSize: number;
}

export interface UploadChunkResponse {
  success: boolean;
  message?: string;
  merged?: boolean;
}

export interface PreviewResultItem {
  originalName: string;
  newName: string;
  conflict: boolean;
  warning?: string;
}

export interface PreviewRequest {
  files: { originalName: string; size: number; type?: string; uploadTime?: number }[];
  rules: RenameRule[];
  sortBy?: 'name' | 'size' | 'date' | 'type';
  sortOrder?: 'asc' | 'desc';
  formatConvert?: { targetFormat: string; quality?: number };
}

export interface PreviewResponse {
  results: PreviewResultItem[];
  conflicts: string[];
  warnings: string[];
}

export interface ProcessRequest {
  sessionId: string;
  rules: RenameRule[];
  formatConvert?: { targetFormat: string; quality?: number };
  sortBy?: string;
  sortOrder?: string;
}

export interface ProcessResponse {
  success: boolean;
  downloadId: string;
  totalFiles: number;
  downloadUrl: string;
}

export interface SessionStatus {
  sessionId: string;
  createdAt: number;
  expiresAt: number;
  totalFiles: number;
  processedFiles: number;
  status: 'active' | 'processing' | 'completed' | 'expired';
}

export interface OperationLog {
  timestamp: number;
  type: 'upload' | 'process' | 'download' | 'error' | 'warning';
  message: string;
  details?: any;
}

export const CHUNK_SIZE = 2 * 1024 * 1024;
export const MAX_FILE_SIZE = 500 * 1024 * 1024;
export const MAX_FILES_PER_SESSION = 50;
export const SESSION_EXPIRE_HOURS = 24;

export const ALLOWED_IMAGE_FORMATS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp', 'tiff'];
export const ALLOWED_DOCUMENT_FORMATS = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv'];
export const ALLOWED_AUDIO_FORMATS = ['mp3', 'wav', 'flac', 'aac', 'ogg'];
export const ALLOWED_VIDEO_FORMATS = ['mp4', 'avi', 'mov', 'mkv', 'webm'];
export const ALLOWED_ARCHIVE_FORMATS = ['zip', 'rar', '7z', 'tar', 'gz'];

export const ALLOWED_EXTENSIONS = [
  ...ALLOWED_IMAGE_FORMATS,
  ...ALLOWED_DOCUMENT_FORMATS,
  ...ALLOWED_AUDIO_FORMATS,
  ...ALLOWED_VIDEO_FORMATS,
  ...ALLOWED_ARCHIVE_FORMATS,
];

export const CONVERTIBLE_FORMATS: Record<string, string[]> = {
  image: ['jpg', 'png', 'webp', 'avif'],
};
