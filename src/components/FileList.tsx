import { useMemo } from 'react';
import {
  File,
  FileImage,
  FileText,
  FileAudio,
  FileVideo,
  FileArchive,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Clock,
  ArrowUpDown,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { formatFileSize } from '../../shared/utils';
import { cn } from '../lib/utils';
import { FileItem } from '../../shared/types';

type SortField = 'name' | 'size' | 'date' | 'type';

export function FileList() {
  const files = useFileStore((s) => s.files);
  const selectedFiles = useFileStore((s) => s.selectedFiles);
  const removeFile = useFileStore((s) => s.removeFile);
  const removeSelectedFiles = useFileStore((s) => s.removeSelectedFiles);
  const toggleSelectFile = useFileStore((s) => s.toggleSelectFile);
  const selectAll = useFileStore((s) => s.selectAll);
  const selectNone = useFileStore((s) => s.selectNone);
  const previewResults = useFileStore((s) => s.previewResults);
  const storeSortBy = useFileStore((s) => s.sortBy);
  const storeSortOrder = useFileStore((s) => s.sortOrder);
  const setSortBy = useFileStore((s) => s.setSortBy);
  const setSortOrder = useFileStore((s) => s.setSortOrder);

  const sortField: SortField = storeSortBy || 'date';
  const sortOrder = storeSortBy ? storeSortOrder : 'desc';

  const getFileIcon = (file: FileItem) => {
    const ext = file.originalName.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp', 'tiff'].includes(ext || '')) {
      return <FileImage className="w-5 h-5 text-purple-400" />;
    }
    if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'md', 'csv'].includes(ext || '')) {
      return <FileText className="w-5 h-5 text-blue-400" />;
    }
    if (['mp3', 'wav', 'flac', 'aac', 'ogg'].includes(ext || '')) {
      return <FileAudio className="w-5 h-5 text-green-400" />;
    }
    if (['mp4', 'avi', 'mov', 'mkv', 'webm'].includes(ext || '')) {
      return <FileVideo className="w-5 h-5 text-orange-400" />;
    }
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext || '')) {
      return <FileArchive className="w-5 h-5 text-yellow-400" />;
    }
    return <File className="w-5 h-5 text-slate-400" />;
  };

  const getStatusIcon = (status: FileItem['status']) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-4 h-4 text-slate-500" />;
      case 'uploading':
        return <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />;
      case 'uploaded':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'processing':
        return <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />;
      case 'done':
        return <CheckCircle2 className="w-4 h-4 text-green-400" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-400" />;
      default:
        return null;
    }
  };

  const getStatusText = (status: FileItem['status']) => {
    const map: Record<FileItem['status'], string> = {
      pending: '等待上传',
      uploading: '上传中',
      uploaded: '已上传',
      processing: '处理中',
      done: '已完成',
      error: '错误',
    };
    return map[status];
  };

  const sortedFiles = useMemo(() => {
    const result = [...files];
    const order = sortOrder === 'asc' ? 1 : -1;

    result.sort((a, b) => {
      if (sortField === 'name') return a.originalName.localeCompare(b.originalName) * order;
      if (sortField === 'size') return (a.size - b.size) * order;
      if (sortField === 'date') return (a.uploadTime - b.uploadTime) * order;
      if (sortField === 'type') {
        const extA = a.originalName.split('.').pop() || '';
        const extB = b.originalName.split('.').pop() || '';
        return extA.localeCompare(extB) * order;
      }
      return 0;
    });

    return result;
  }, [files, sortField, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
  };

  const SortHeader = ({ field, label }: { field: SortField; label: string }) => (
    <button
      onClick={() => handleSort(field)}
      className="flex items-center gap-1 hover:text-slate-200 transition-colors group"
    >
      {label}
      <ArrowUpDown
        className={cn(
          'w-3 h-3 transition-opacity',
          sortField === field ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'
        )}
      />
      {sortField === field &&
        (sortOrder === 'asc' ? (
          <ChevronUp className="w-3 h-3" />
        ) : (
          <ChevronDown className="w-3 h-3" />
        ))}
    </button>
  );

  const uploadedCount = files.filter((f) => f.status === 'uploaded').length;
  const allSelected = uploadedCount > 0 && selectedFiles.size === uploadedCount;

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-500">
        <File className="w-12 h-12 mb-3 opacity-50" />
        <p>暂无文件</p>
        <p className="text-sm">请先上传文件</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm text-slate-400">
            共 {files.length} 个文件 · 已上传 {uploadedCount} 个
          </span>
          {selectedFiles.size > 0 && (
            <span className="text-sm text-blue-400">已选择 {selectedFiles.size} 个</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={allSelected ? selectNone : selectAll}
            className="text-sm text-slate-400 hover:text-slate-200 transition-colors"
          >
            {allSelected ? '取消全选' : '全选已上传'}
          </button>
          {selectedFiles.size > 0 && (
            <button
              onClick={removeSelectedFiles}
              className="text-sm text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              删除选中
            </button>
          )}
        </div>
      </div>

      <div className="bg-slate-800/50 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-700 text-left text-xs text-slate-400">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={allSelected ? selectNone : selectAll}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-blue-500"
                  />
                </th>
                <th className="px-4 py-3">
                  <SortHeader field="name" label="文件名" />
                </th>
                <th className="px-4 py-3 w-28">
                  <SortHeader field="size" label="大小" />
                </th>
                <th className="px-4 py-3 w-28">
                  <SortHeader field="type" label="类型" />
                </th>
                <th className="px-4 py-3 w-28">
                  <SortHeader field="date" label="时间" />
                </th>
                <th className="px-4 py-3 w-28">状态</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {sortedFiles.map((file) => {
                const preview = previewResults.find((p) => p.originalName === file.originalName);
                return (
                  <tr
                    key={file.id}
                    className={cn(
                      'group transition-colors',
                      selectedFiles.has(file.id) ? 'bg-blue-500/10' : 'hover:bg-slate-700/30',
                      file.status === 'uploaded' ? 'cursor-pointer' : ''
                    )}
                    onClick={() => file.status === 'uploaded' && toggleSelectFile(file.id)}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedFiles.has(file.id)}
                        onChange={() => toggleSelectFile(file.id)}
                        onClick={(e) => e.stopPropagation()}
                        disabled={file.status !== 'uploaded'}
                        className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-blue-500 disabled:opacity-50"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {getFileIcon(file)}
                        <div className="min-w-0">
                          <p className="text-sm text-slate-200 truncate max-w-[200px]">
                            {file.originalName}
                          </p>
                          {preview && preview.newName !== preview.originalName && (
                            <p
                              className={cn(
                                'text-xs truncate max-w-[200px]',
                                preview.conflict ? 'text-yellow-400' : 'text-green-400'
                              )}
                            >
                              → {preview.newName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-400">
                      {formatFileSize(file.size)}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-400 uppercase">
                      {file.originalName.split('.').pop()}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-400">
                      {new Date(file.uploadTime).toLocaleTimeString('zh-CN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(file.status)}
                        <span
                          className={cn(
                            'text-xs',
                            file.status === 'error' ? 'text-red-400' : 'text-slate-400'
                          )}
                        >
                          {getStatusText(file.status)}
                        </span>
                      </div>
                      {file.status === 'uploading' && (
                        <div className="mt-1 h-1 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 transition-all duration-300"
                            style={{ width: `${file.uploadProgress}%` }}
                          />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile(file.id);
                        }}
                        className="p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
