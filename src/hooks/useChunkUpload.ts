import { useState, useCallback } from 'react';
import { uploadFileWithChunks } from '../services/api';
import { useFileStore } from '../store/useFileStore';

interface UseChunkUploadOptions {
  concurrency?: number;
}

export function useChunkUpload(options: UseChunkUploadOptions = {}) {
  const { concurrency = 3 } = options;
  const [isUploading, setIsUploading] = useState(false);
  const sessionId = useFileStore((s) => s.sessionId);
  const updateFileProgress = useFileStore((s) => s.updateFileProgress);
  const updateFileStatus = useFileStore((s) => s.updateFileStatus);
  const addLog = useFileStore((s) => s.addLog);
  const addError = useFileStore((s) => s.addError);

  const uploadFile = useCallback(
    async (fileId: string, file: File): Promise<boolean> => {
      try {
        updateFileStatus(fileId, 'uploading');
        addLog('upload', `开始上传: ${file.name}`);

        await uploadFileWithChunks(sessionId, file, (progress) => {
          updateFileProgress(fileId, progress);
        });

        updateFileStatus(fileId, 'uploaded');
        addLog('upload', `上传完成: ${file.name}`);
        return true;
      } catch (e) {
        const error = e instanceof Error ? e.message : '上传失败';
        updateFileStatus(fileId, 'error', error);
        addError(`上传失败: ${file.name} - ${error}`);
        return false;
      }
    },
    [sessionId, updateFileProgress, updateFileStatus, addLog, addError]
  );

  const uploadFiles = useCallback(
    async (files: { id: string; file: File }[]): Promise<boolean[]> => {
      if (!sessionId) {
        addError('会话未初始化');
        return [];
      }

      setIsUploading(true);
      const results: boolean[] = [];

      for (let i = 0; i < files.length; i += concurrency) {
        const batch = files.slice(i, i + concurrency);
        const batchResults = await Promise.all(
          batch.map(({ id, file }) => uploadFile(id, file))
        );
        results.push(...batchResults);
      }

      setIsUploading(false);
      return results;
    },
    [sessionId, concurrency, uploadFile, addError]
  );

  return {
    isUploading,
    uploadFile,
    uploadFiles,
  };
}
