import { useState } from 'react';
import { Image, Settings, X, RefreshCw } from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { cn } from '../lib/utils';

const CONVERTIBLE_FORMATS = [
  { value: 'jpg', label: 'JPEG', description: '通用有损压缩格式' },
  { value: 'png', label: 'PNG', description: '无损压缩，支持透明' },
  { value: 'webp', label: 'WebP', description: '高效压缩格式' },
  { value: 'avif', label: 'AVIF', description: '新一代高效格式' },
];

export function FormatConverter() {
  const formatConvert = useFileStore((s) => s.formatConvert);
  const setFormatConvert = useFileStore((s) => s.setFormatConvert);
  const files = useFileStore((s) => s.files);

  const [showConfig, setShowConfig] = useState(false);

  const imageFiles = files.filter((f) => {
    const ext = f.originalName.split('.').pop()?.toLowerCase();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'bmp', 'tiff'].includes(ext || '');
  });

  const hasImageFiles = imageFiles.length > 0;

  const handleFormatSelect = (format: string) => {
    if (formatConvert?.targetFormat === format) {
      setFormatConvert(null);
    } else {
      setFormatConvert({
        targetFormat: format,
        quality: 80,
      });
    }
  };

  const handleQualityChange = (quality: number) => {
    if (formatConvert) {
      setFormatConvert({
        ...formatConvert,
        quality,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">格式转换</h3>
        {formatConvert && (
          <button
            onClick={() => setShowConfig(!showConfig)}
            className={cn(
              'p-1.5 rounded-lg transition-colors',
              showConfig ? 'bg-blue-500/20 text-blue-400' : 'text-slate-500 hover:text-slate-300'
            )}
          >
            <Settings className="w-4 h-4" />
          </button>
        )}
      </div>

      {!hasImageFiles ? (
        <div className="flex flex-col items-center justify-center py-8 text-slate-500 bg-slate-800/30 rounded-xl border border-slate-700/50">
          <Image className="w-8 h-8 mb-2 opacity-50" />
          <p className="text-sm">暂无可转换的图片文件</p>
          <p className="text-xs mt-1">上传图片文件后可进行格式转换</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Image className="w-3 h-3" />
            <span>检测到 {imageFiles.length} 个可转换的图片文件</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {CONVERTIBLE_FORMATS.map((format) => (
              <button
                key={format.value}
                onClick={() => handleFormatSelect(format.value)}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all',
                  formatConvert?.targetFormat === format.value
                    ? 'bg-blue-500/10 border-blue-500/50'
                    : 'bg-slate-800/50 border-slate-700 hover:border-slate-600'
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      'text-sm font-semibold uppercase',
                      formatConvert?.targetFormat === format.value
                        ? 'text-blue-400'
                        : 'text-slate-300'
                    )}
                  >
                    {format.label}
                  </span>
                  {formatConvert?.targetFormat === format.value && (
                    <X className="w-4 h-4 text-blue-400" />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{format.description}</p>
              </button>
            ))}
          </div>

          {formatConvert && showConfig && (
            <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">转换质量</span>
                <span className="text-xs font-mono text-slate-200">{formatConvert.quality}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={formatConvert.quality ?? 80}
                onChange={(e) => handleQualityChange(parseInt(e.target.value))}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="flex justify-between text-xs text-slate-600">
                <span>小文件</span>
                <span>高质量</span>
              </div>
            </div>
          )}

          {formatConvert && (
            <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-green-400" />
              <span className="text-xs text-green-400">
                将转换为 {formatConvert.targetFormat.toUpperCase()} 格式
                {formatConvert.quality && ` (质量 ${formatConvert.quality}%)`}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
