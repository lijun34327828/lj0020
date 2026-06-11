import { AlertTriangle, CheckCircle2, Loader2, Eye, ArrowRight } from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { useRuleEngine } from '../hooks/useRuleEngine';
import { cn } from '../lib/utils';

export function PreviewPanel() {
  const previewResults = useFileStore((s) => s.previewResults);
  const files = useFileStore((s) => s.files);
  const rules = useFileStore((s) => s.rules);
  const { isPreviewLoading } = useRuleEngine();

  const enabledRules = rules.filter((r) => r.enabled);
  const hasConflicts = previewResults.some((r) => r.conflict);
  const hasChanges = previewResults.some((r) => r.newName !== r.originalName);

  const uploadedFiles = files.filter((f) => f.status === 'uploaded');

  if (uploadedFiles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-500 bg-slate-800/30 rounded-xl border border-slate-700/50 h-full">
        <Eye className="w-10 h-10 mb-3 opacity-50" />
        <p className="text-sm">预览将在此处显示</p>
        <p className="text-xs mt-1">上传文件并添加规则后即可预览</p>
      </div>
    );
  }

  if (enabledRules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-slate-500 bg-slate-800/30 rounded-xl border border-slate-700/50 h-full">
        <Eye className="w-10 h-10 mb-3 opacity-50" />
        <p className="text-sm">请先添加命名规则</p>
        <p className="text-xs mt-1">添加规则后将实时显示预览效果</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">命名预览</h3>
        <div className="flex items-center gap-3">
          {isPreviewLoading && (
            <div className="flex items-center gap-1 text-xs text-slate-500">
              <Loader2 className="w-3 h-3 animate-spin" />
              正在计算...
            </div>
          )}
          {!isPreviewLoading && hasConflicts && (
            <div className="flex items-center gap-1 text-xs text-yellow-400">
              <AlertTriangle className="w-3 h-3" />
              检测到 {previewResults.filter((r) => r.conflict).length} 个命名冲突
            </div>
          )}
          {!isPreviewLoading && !hasConflicts && hasChanges && (
            <div className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 className="w-3 h-3" />
              规则验证通过
            </div>
          )}
        </div>
      </div>

      {hasConflicts && (
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-medium text-yellow-400">命名冲突警告</p>
              <p className="text-xs text-yellow-300/70">
                部分文件重命名后名称重复，已自动添加序号后缀
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
        {previewResults.map((result, index) => (
          <div
            key={index}
            className={cn(
              'group bg-slate-800/50 rounded-lg p-3 border transition-all',
              result.conflict
                ? 'border-yellow-500/30 hover:border-yellow-500/50'
                : 'border-slate-700/50 hover:border-slate-600'
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 w-6">#{index + 1}</span>
                  <p className="text-sm text-slate-400 truncate">{result.originalName}</p>
                </div>
                {result.conflict && (
                  <div className="flex items-center gap-1 mt-1 ml-8">
                    <AlertTriangle className="w-3 h-3 text-yellow-400" />
                    <span className="text-xs text-yellow-400">自动添加序号避免冲突</span>
                  </div>
                )}
              </div>
              <ArrowRight className="w-4 h-4 text-slate-600 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    'text-sm font-medium truncate',
                    result.conflict ? 'text-yellow-400' : 'text-green-400'
                  )}
                >
                  {result.newName}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-slate-700/50">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-lg font-semibold text-slate-200">{previewResults.length}</p>
            <p className="text-xs text-slate-500">文件总数</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-green-400">
              {previewResults.filter((r) => r.newName !== r.originalName && !r.conflict).length}
            </p>
            <p className="text-xs text-slate-500">正常重命名</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-yellow-400">
              {previewResults.filter((r) => r.conflict).length}
            </p>
            <p className="text-xs text-slate-500">冲突修正</p>
          </div>
        </div>
      </div>
    </div>
  );
}
