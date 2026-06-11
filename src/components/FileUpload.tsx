import { useState, useRef, useCallback } from 'react';
import { Upload, X, AlertTriangle, FileWarning, CheckCircle2 } from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { useChunkUpload } from '../hooks/useChunkUpload';
import { formatFileSize } from '../../shared/utils';
import { MAX_FILE_SIZE, MAX_FILES_PER_SESSION } from '../../shared/types';
import { cn } from '../lib/utils';

interface FileUploadProps {
  onFilesSelected?: (files: File[]) => void;
}

export function FileUpload({ onFilesSelected }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const addFiles = useFileStore((s) => s.addFiles);
  const files = useFileStore((s) => s.files);
  const errors = useFileStore((s) => s.errors);
  const clearErrors = useFileStore((s) => s.clearErrors);
  const { uploadFiles, isUploading } = useChunkUpload({ concurrency: 3 });

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      clearErrors();
      const filesArray = Array.from(fileList);
      const { validFiles, errors: validationErrors } = addFiles(filesArray);

      if (validFiles.length > 0) {
        const fileItems = useFileStore.getState().files.slice(-validFiles.length);
        const uploadList = fileItems.map((item, index) => ({
          id: item.id,
          file: validFiles[index],
        }));
        uploadFiles(uploadList);
      }

      onFilesSelected?.(validFiles);
      setPendingFiles([]);
    },
    [addFiles, uploadFiles, clearErrors, onFilesSelected]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (e.dataTransfer.files.length > 0) {
        processFiles(e.dataTransfer.files);
      }
    },
    [processFiles]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        processFiles(e.target.files);
        e.target.value = '';
      }
    },
    [processFiles]
  );

  const handleClick = () => {
    inputRef.current?.click();
  };

  const remainingSlots = MAX_FILES_PER_SESSION - files.length;

  return (
    <div className="space-y-4">
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300',
          isDragging
            ? 'border-blue-500 bg-blue-500/10 scale-[1.02] shadow-lg shadow-blue-500/20'
            : 'border-slate-700 hover:border-slate-600 bg-slate-800/50 hover:bg-slate-800'
        )}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleFileChange}
          disabled={isUploading || remainingSlots <= 0}
        />

        <div className="flex flex-col items-center gap-4">
          <div
            className={cn(
              'w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300',
              isDragging ? 'bg-blue-500/20 text-blue-400' : 'bg-slate-700 text-slate-400'
            )}
          >
            <Upload className="w-8 h-8" />
          </div>

          <div>
            <p className="text-lg font-semibold text-slate-200">
              {isDragging ? '释放以上传文件' : '拖拽文件到此处'}
            </p>
            <p className="text-sm text-slate-500 mt-1">
              或点击选择文件 · 剩余 {remainingSlots} / {MAX_FILES_PER_SESSION} 个名额
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span>单文件最大 {formatFileSize(MAX_FILE_SIZE)}</span>
            <span>·</span>
            <span>支持图片、文档、音视频、压缩包</span>
          </div>
        </div>

        {isDragging && (
          <div className="absolute inset-0 rounded-xl bg-blue-500/5 pointer-events-none animate-pulse" />
        )}
      </div>

      {errors.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-400 mb-1">文件校验失败</p>
              <ul className="text-sm text-red-300 space-y-1">
                {errors.map((error, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <FileWarning className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </li>
                ))}
              </ul>
            </div>
            <button
              onClick={clearErrors}
              className="text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm text-blue-300">正在上传文件...</span>
        </div>
      )}
    </div>
  );
}
