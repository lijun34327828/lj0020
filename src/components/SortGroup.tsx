import { ArrowUpDown, ArrowDownAZ, ArrowUpAZ, FileText, Calendar, FileType } from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { cn } from '../lib/utils';

type SortField = 'name' | 'size' | 'date' | 'type';

export function SortGroup() {
  const sortBy = useFileStore((s) => s.sortBy);
  const sortOrder = useFileStore((s) => s.sortOrder);
  const setSortBy = useFileStore((s) => s.setSortBy);
  const setSortOrder = useFileStore((s) => s.setSortOrder);
  const files = useFileStore((s) => s.files);
  const uploadedFiles = files.filter((f) => f.status === 'uploaded');

  const sortOptions: { field: SortField; label: string; icon: React.ReactNode }[] = [
    { field: 'name', label: '名称', icon: <FileText className="w-4 h-4" /> },
    { field: 'size', label: '大小', icon: <ArrowUpDown className="w-4 h-4" /> },
    { field: 'date', label: '时间', icon: <Calendar className="w-4 h-4" /> },
    { field: 'type', label: '类型', icon: <FileType className="w-4 h-4" /> },
  ];

  if (uploadedFiles.length === 0) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <ArrowUpDown className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-200">排序方式</h3>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-3">
        <div className="flex gap-2 mb-3">
          {sortOptions.map((option) => (
            <button
              key={option.field}
              onClick={() => {
                if (sortBy === option.field) {
                  setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                } else {
                  setSortBy(option.field);
                  setSortOrder('asc');
                }
              }}
              className={cn(
                'flex-1 flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all',
                sortBy === option.field
                  ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                  : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700 hover:text-slate-300 border border-transparent'
              )}
            >
              {option.icon}
              <span className="text-xs">{option.label}</span>
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setSortOrder('asc')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs transition-all',
              sortOrder === 'asc'
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
            )}
          >
            <ArrowDownAZ className="w-3 h-3" />
            升序
          </button>
          <button
            onClick={() => setSortOrder('desc')}
            className={cn(
              'flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg text-xs transition-all',
              sortOrder === 'desc'
                ? 'bg-blue-500/20 text-blue-400'
                : 'bg-slate-700/50 text-slate-400 hover:bg-slate-700 hover:text-slate-300'
            )}
          >
            <ArrowUpAZ className="w-3 h-3" />
            降序
          </button>
        </div>
      </div>
    </div>
  );
}
