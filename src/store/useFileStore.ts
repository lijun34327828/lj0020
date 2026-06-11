import { create } from 'zustand';
import { FileItem, RenameRule, OperationLog, PreviewResultItem } from '../../shared/types';
import { generateId, validateFiles } from '../../shared/utils';

interface FileStore {
  sessionId: string;
  files: FileItem[];
  selectedFiles: Set<string>;
  rules: RenameRule[];
  previewResults: PreviewResultItem[];
  formatConvert: { targetFormat: string; quality?: number } | null;
  sortBy: 'name' | 'size' | 'date' | 'type' | null;
  sortOrder: 'asc' | 'desc';
  logs: OperationLog[];
  isProcessing: boolean;
  downloadId: string | null;
  errors: string[];

  initSession: () => void;
  addFiles: (newFiles: File[]) => { validFiles: File[]; errors: string[] };
  removeFile: (fileId: string) => void;
  removeSelectedFiles: () => void;
  clearFiles: () => void;
  toggleSelectFile: (fileId: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  updateFileProgress: (fileId: string, progress: number) => void;
  updateFileStatus: (fileId: string, status: FileItem['status'], errorMessage?: string) => void;
  addRule: (rule: RenameRule) => void;
  updateRule: (ruleId: string, updates: Partial<RenameRule>) => void;
  removeRule: (ruleId: string) => void;
  reorderRules: (rules: RenameRule[]) => void;
  setPreviewResults: (results: PreviewResultItem[]) => void;
  setFormatConvert: (config: { targetFormat: string; quality?: number } | null) => void;
  setSortBy: (sortBy: 'name' | 'size' | 'date' | 'type' | null) => void;
  setSortOrder: (sortOrder: 'asc' | 'desc') => void;
  addLog: (type: OperationLog['type'], message: string, details?: any) => void;
  setIsProcessing: (isProcessing: boolean) => void;
  setDownloadId: (downloadId: string | null) => void;
  addError: (error: string) => void;
  clearErrors: () => void;
  reset: () => void;
}

export const useFileStore = create<FileStore>((set, get) => ({
  sessionId: '',
  files: [],
  selectedFiles: new Set(),
  rules: [],
  previewResults: [],
  formatConvert: null,
  sortBy: null,
  sortOrder: 'asc',
  logs: [],
  isProcessing: false,
  downloadId: null,
  errors: [],

  initSession: () => {
    const sessionId = generateId();
    set({ sessionId });
    get().addLog('upload', `会话已创建: ${sessionId}`);
  },

  addFiles: (newFiles: File[]) => {
    const { valid, validFiles, errors } = validateFiles(newFiles);

    if (!valid && errors.length > 0) {
      errors.forEach((e) => get().addError(e));
    }

    const fileItems: FileItem[] = validFiles.map((file) => ({
      id: generateId(),
      originalName: file.name,
      newName: file.name,
      size: file.size,
      type: file.type,
      uploadTime: Date.now(),
      status: 'pending',
      uploadProgress: 0,
    }));

    set((state) => ({
      files: [...state.files, ...fileItems],
    }));

    fileItems.forEach((f) => {
      get().addLog('upload', `文件已添加: ${f.originalName} (${(f.size / 1024 / 1024).toFixed(2)} MB)`);
    });

    return { validFiles, errors };
  },

  removeFile: (fileId: string) => {
    set((state) => {
      const file = state.files.find((f) => f.id === fileId);
      const newSelected = new Set(state.selectedFiles);
      newSelected.delete(fileId);
      return {
        files: state.files.filter((f) => f.id !== fileId),
        selectedFiles: newSelected,
      };
    });
  },

  removeSelectedFiles: () => {
    const { selectedFiles } = get();
    set((state) => ({
      files: state.files.filter((f) => !selectedFiles.has(f.id)),
      selectedFiles: new Set(),
    }));
  },

  clearFiles: () => {
    set({ files: [], selectedFiles: new Set(), previewResults: [] });
  },

  toggleSelectFile: (fileId: string) => {
    set((state) => {
      const newSelected = new Set(state.selectedFiles);
      if (newSelected.has(fileId)) {
        newSelected.delete(fileId);
      } else {
        newSelected.add(fileId);
      }
      return { selectedFiles: newSelected };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedFiles: new Set(state.files.filter((f) => f.status === 'uploaded').map((f) => f.id)),
    }));
  },

  selectNone: () => {
    set({ selectedFiles: new Set() });
  },

  updateFileProgress: (fileId: string, progress: number) => {
    set((state) => ({
      files: state.files.map((f) =>
        f.id === fileId ? { ...f, uploadProgress: progress, status: 'uploading' } : f
      ),
    }));
  },

  updateFileStatus: (fileId: string, status: FileItem['status'], errorMessage?: string) => {
    set((state) => ({
      files: state.files.map((f) =>
        f.id === fileId ? { ...f, status, errorMessage, uploadProgress: status === 'uploaded' ? 100 : f.uploadProgress } : f
      ),
    }));
  },

  addRule: (rule: RenameRule) => {
    set((state) => ({ rules: [...state.rules, rule] }));
  },

  updateRule: (ruleId: string, updates: Partial<RenameRule>) => {
    set((state) => ({
      rules: state.rules.map((r) => (r.id === ruleId ? { ...r, ...updates } : r)),
    }));
  },

  removeRule: (ruleId: string) => {
    set((state) => ({
      rules: state.rules.filter((r) => r.id !== ruleId),
    }));
  },

  reorderRules: (rules: RenameRule[]) => {
    set({ rules });
  },

  setPreviewResults: (results: PreviewResultItem[]) => {
    set({ previewResults: results });
  },

  setFormatConvert: (config: { targetFormat: string; quality?: number } | null) => {
    set({ formatConvert: config });
  },

  setSortBy: (sortBy: 'name' | 'size' | 'date' | 'type' | null) => {
    set({ sortBy });
  },

  setSortOrder: (sortOrder: 'asc' | 'desc') => {
    set({ sortOrder });
  },

  addLog: (type: OperationLog['type'], message: string, details?: any) => {
    set((state) => ({
      logs: [
        {
          timestamp: Date.now(),
          type,
          message,
          details,
        },
        ...state.logs.slice(0, 99),
      ],
    }));
  },

  setIsProcessing: (isProcessing: boolean) => {
    set({ isProcessing });
  },

  setDownloadId: (downloadId: string | null) => {
    set({ downloadId });
  },

  addError: (error: string) => {
    set((state) => ({ errors: [...state.errors, error] }));
    get().addLog('error', error);
  },

  clearErrors: () => {
    set({ errors: [] });
  },

  reset: () => {
    set({
      files: [],
      selectedFiles: new Set(),
      rules: [],
      previewResults: [],
      formatConvert: null,
      sortBy: null,
      sortOrder: 'asc',
      isProcessing: false,
      downloadId: null,
      errors: [],
    });
    get().initSession();
  },
}));
