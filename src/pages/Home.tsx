import { useEffect, useState } from 'react';
import { Play, Download, RefreshCw, Trash2, Files, Loader2, CheckCircle2 } from 'lucide-react';
import { FileUpload } from '../components/FileUpload';
import { FileList } from '../components/FileList';
import { RuleConfig } from '../components/RuleConfig';
import { PreviewPanel } from '../components/PreviewPanel';
import { FormatConverter } from '../components/FormatConverter';
import { OperationLog } from '../components/OperationLog';
import { SortGroup } from '../components/SortGroup';
import { useFileStore } from '../store/useFileStore';
import { process as processApi, getDownloadUrl } from '../services/api';
import { cn } from '../lib/utils';

export function Home() {
  const sessionId = useFileStore((s) => s.sessionId);
  const files = useFileStore((s) => s.files);
  const rules = useFileStore((s) => s.rules);
  const formatConvert = useFileStore((s) => s.formatConvert);
  const sortBy = useFileStore((s) => s.sortBy);
  const sortOrder = useFileStore((s) => s.sortOrder);
  const isProcessing = useFileStore((s) => s.isProcessing);
  const downloadId = useFileStore((s) => s.downloadId);
  const addError = useFileStore((s) => s.addError);
  const addLog = useFileStore((s) => s.addLog);
  const setIsProcessing = useFileStore((s) => s.setIsProcessing);
  const setDownloadId = useFileStore((s) => s.setDownloadId);
  const initSession = useFileStore((s) => s.initSession);
  const reset = useFileStore((s) => s.reset);
  const clearFiles = useFileStore((s) => s.clearFiles);

  const [, setProcessingProgress] = useState(0);
  const [activeTab, setActiveTab] = useState<'rules' | 'convert' | 'sort'>('rules');

  useEffect(() => {
    if (!sessionId) {
      initSession();
    }
  }, [sessionId, initSession]);

  const uploadedFiles = files.filter((f) => f.status === 'uploaded');
  const canProcess = uploadedFiles.length > 0 && rules.filter((r) => r.enabled).length > 0;

  const handleProcess = async () => {
    if (!canProcess || isProcessing) return;

    setIsProcessing(true);
    addLog('process', '开始处理文件...');

    try {
      const result = await processApi(
        sessionId,
        rules,
        formatConvert || undefined,
        sortBy || undefined,
        sortOrder
      );

      setDownloadId(result.downloadId);
      addLog('process', `处理完成，共 ${result.totalFiles} 个文件`);
    } catch (e) {
      const error = e instanceof Error ? e.message : '处理失败';
      addError(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = () => {
    if (downloadId) {
      const url = getDownloadUrl(sessionId, downloadId);
      window.open(url, '_blank');
      addLog('download', '开始下载处理结果');
    }
  };

  const handleReset = () => {
    reset();
    setDownloadId(null);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <Files className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">文件批量处理工具</h1>
                <p className="text-xs text-slate-400">高效批量重命名 · 格式转换 · 智能排序</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs text-slate-500">会话ID</span>
                <p className="text-xs font-mono text-slate-400">{sessionId.slice(0, 12)}...</p>
              </div>
              <button
                onClick={handleReset}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg transition-colors flex items-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                重置
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1800px] mx-auto px-6 py-6">
        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-4 space-y-6">
            <FileUpload />
            <FileList />
            <OperationLog />
          </div>

          <div className="col-span-4 space-y-6">
            <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 p-1">
              <div className="flex gap-1 p-1">
                {[
                  { key: 'rules', label: '命名规则' },
                  { key: 'convert', label: '格式转换' },
                  { key: 'sort', label: '排序分组' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key as typeof activeTab)}
                    className={cn(
                      'flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all',
                      activeTab === tab.key
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-5">
              {activeTab === 'rules' && <RuleConfig />}
              {activeTab === 'convert' && <FormatConverter />}
              {activeTab === 'sort' && <SortGroup />}
            </div>
          </div>

          <div className="col-span-4 space-y-6">
            <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-5 h-[500px]">
              <PreviewPanel />
            </div>
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 z-50">
        <div className="max-w-[1800px] mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="text-sm">
                <span className="text-slate-500">已上传文件：</span>
                <span className="text-slate-200 font-medium">{uploadedFiles.length}</span>
              </div>
              <div className="text-sm">
                <span className="text-slate-500">已启用规则：</span>
                <span className="text-slate-200 font-medium">
                  {rules.filter((r) => r.enabled).length}
                </span>
              </div>
              {formatConvert && (
                <div className="text-sm">
                  <span className="text-slate-500">格式转换：</span>
                  <span className="text-green-400 font-medium uppercase">
                    {formatConvert.targetFormat}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={clearFiles}
                disabled={files.length === 0 || isProcessing}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-300 text-sm rounded-lg transition-colors flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                清空文件
              </button>

              {downloadId ? (
                <button
                  onClick={handleDownload}
                  className="px-6 py-2.5 bg-green-600 hover:bg-green-500 text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-green-500/20"
                >
                  <Download className="w-4 h-4" />
                  下载结果
                </button>
              ) : (
                <button
                  onClick={handleProcess}
                  disabled={!canProcess || isProcessing}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 disabled:from-slate-700 disabled:to-slate-700 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-all flex items-center gap-2 shadow-lg shadow-blue-500/20"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      处理中...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      开始处理
                    </>
                  )}
                </button>
              )}

              {downloadId && (
                <button
                  onClick={handleReset}
                  className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg transition-colors flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  处理完成
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
