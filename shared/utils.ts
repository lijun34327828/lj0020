import { ALLOWED_EXTENSIONS, MAX_FILE_SIZE, MAX_FILES_PER_SESSION, RenameRule } from './types';

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

export function getFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return '';
  return filename.slice(lastDot + 1).toLowerCase();
}

export function getFileNameWithoutExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot === -1) return filename;
  return filename.slice(0, lastDot);
}

export function sanitizeFilename(filename: string): string {
  let result = filename.replace(/[\\/:*?"<>|]/g, '_');
  result = result.replace(/\.\./g, '_');
  result = result.replace(/^\.+/, '');
  if (result.length > 255) {
    const ext = getFileExtension(result);
    const name = getFileNameWithoutExtension(result);
    result = name.slice(0, 255 - ext.length - 1) + '.' + ext;
  }
  return result || 'unnamed_file';
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `文件 "${file.name}" 超过最大限制 ${formatFileSize(MAX_FILE_SIZE)}`,
    };
  }

  const ext = getFileExtension(file.name);
  if (ext && !ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `文件 "${file.name}" 格式不支持`,
    };
  }

  return { valid: true };
}

export function validateFiles(files: File[]): {
  valid: boolean;
  errors: string[];
  validFiles: File[];
} {
  const errors: string[] = [];
  const validFiles: File[] = [];

  if (files.length > MAX_FILES_PER_SESSION) {
    errors.push(`最多只能上传 ${MAX_FILES_PER_SESSION} 个文件`);
    return { valid: false, errors, validFiles };
  }

  for (const file of files) {
    const result = validateFile(file);
    if (result.valid) {
      validFiles.push(file);
    } else if (result.error) {
      errors.push(result.error);
    }
  }

  return { valid: errors.length === 0, errors, validFiles };
}

export function handleDuplicateFilenames(filenames: string[]): string[] {
  const result: string[] = [];
  const countMap = new Map<string, number>();

  for (const filename of filenames) {
    const ext = getFileExtension(filename);
    const name = getFileNameWithoutExtension(filename);

    let newName = filename;
    let count = countMap.get(filename) || 0;

    while (result.includes(newName)) {
      count++;
      newName = ext ? `${name} (${count}).${ext}` : `${name} (${count})`;
    }

    countMap.set(filename, count);
    result.push(newName);
  }

  return result;
}

export function padZero(num: number, length: number): string {
  return num.toString().padStart(length, '0');
}

export function formatDate(date: Date, format: string): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return format
    .replace('YYYY', date.getFullYear().toString())
    .replace('MM', pad(date.getMonth() + 1))
    .replace('DD', pad(date.getDate()))
    .replace('HH', pad(date.getHours()))
    .replace('mm', pad(date.getMinutes()))
    .replace('ss', pad(date.getSeconds()));
}

export function createDefaultRule(type: RenameRule['type']): RenameRule {
  const base = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    enabled: true,
  };

  switch (type) {
    case 'prefix':
      return { ...base, type, config: { value: '' } };
    case 'suffix':
      return { ...base, type, config: { value: '' } };
    case 'sequence':
      return {
        ...base,
        type,
        config: {
          start: 1,
          step: 1,
          padLength: 3,
          position: 'suffix',
          separator: '_',
        },
      };
    case 'regex':
      return {
        ...base,
        type,
        config: {
          pattern: '',
          replacement: '',
          flags: 'g',
        },
      };
    case 'timestamp':
      return {
        ...base,
        type,
        config: {
          format: 'YYYYMMDD_HHmmss',
          position: 'prefix',
          separator: '_',
        },
      };
    case 'extension':
      return { ...base, type, config: { value: '' } };
  }
}
