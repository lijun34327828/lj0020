import { ScrollText, Upload, Settings, Download, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { OperationLog as OperationLogType } from '../../shared/types';
import { cn } from '../lib/utils';
import { useState } from 'react';

export function OperationLog() {
  const logs = useFileStore((s) => s.logs);
  const [expanded, setExpanded] = useState(false);

  const getLogIcon = (type: OperationLogType['type']) => {
    switch (type) {
      case 'upload':
        return <Upload className="w-3 h-3" />;
      case 'process':
        return <Settings className="w-3 h-3" />;
      case 'download':
        return <Download className="w-3 h-3" />;
      case 'error':
        return <AlertCircle className="w-3 h-3" />;
      case 'warning':
        return <AlertCircle className="w-3 h-3" />;
      default:
        return <ScrollText className="w-3 h-3" />;
    }
  };

  const getLogColor = (type: OperationLogType['type']) => {
    switch (type) {
      case 'upload':
        return 'text-blue-400 bg-blue-500/20';
      case 'process':
        return 'text-purple-400 bg-purple-500/20';
      case 'download':
        return 'text-green-400 bg-green-500/20';
      case 'error':
        return 'text-red-400 bg-red-500/20';
      case 'warning':
        return 'text-yellow-400 bg-yellow-500/20';
      default:
        return 'text-slate-400 bg-slate-500/20';
    }
  };

  const displayLogs = expanded ? logs : logs.slice(0, 5);

  if (logs.length === 0) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200">操作日志</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-slate-500 bg-slate-800/30 rounded-xl border border-slate-700/50">
          <ScrollText className="w-8 h-8 mb-2 opacity-50" />
          <p className="text-sm">暂无操作记录</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-200">操作日志</h3>
        </div>
        <span className="text-xs text-slate-500">{logs.length} 条记录</span>
      </div>

      <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
        <div className="max-h-64 overflow-y-auto">
          {displayLogs.map((log, index) => (
            <div
              key={index}
              className="flex items-start gap-3 px-4 py-3 border-b border-slate-700/30 last:border-0 hover:bg-slate-700/20 transition-colors"
            >
              <div
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5',
                  getLogColor(log.type)
                )}
              >
                {getLogIcon(log.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-300 break-words">{log.message}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {new Date(log.timestamp).toLocaleString('zh-CN', {
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>

        {logs.length > 5 && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full px-4 py-2 text-xs text-slate-500 hover:text-slate-300 hover:bg-slate-700/30 transition-colors flex items-center justify-center gap-1 border-t border-slate-700/50"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3 h-3" />
                收起
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                查看全部 {logs.length} 条记录
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
