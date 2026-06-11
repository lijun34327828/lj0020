import { useState } from 'react';
import {
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  GripVertical,
  ArrowRight,
  Hash,
  Clock,
  FileText,
  Diff,
} from 'lucide-react';
import { useFileStore } from '../store/useFileStore';
import { useRuleEngine } from '../hooks/useRuleEngine';
import { RenameRule, RuleType } from '../../shared/types';
import { cn } from '../lib/utils';

const RULE_TYPES: { type: RuleType; label: string; icon: React.ReactNode; description: string }[] = [
  { type: 'prefix', label: '添加前缀', icon: <ArrowRight className="w-4 h-4" />, description: '在文件名前添加固定文本' },
  { type: 'suffix', label: '添加后缀', icon: <ArrowRight className="w-4 h-4 rotate-180" />, description: '在文件名后添加固定文本' },
  { type: 'sequence', label: '序号编号', icon: <Hash className="w-4 h-4" />, description: '按顺序添加数字序号' },
  { type: 'regex', label: '正则替换', icon: <Diff className="w-4 h-4" />, description: '使用正则表达式替换' },
  { type: 'timestamp', label: '时间戳', icon: <Clock className="w-4 h-4" />, description: '添加当前时间戳' },
  { type: 'extension', label: '修改扩展名', icon: <FileText className="w-4 h-4" />, description: '统一修改文件扩展名' },
];

export function RuleConfig() {
  const rules = useFileStore((s) => s.rules);
  const { addNewRule, updateRuleConfig, toggleRule, removeRule } = useRuleEngine();
  const [showAddMenu, setShowAddMenu] = useState(false);

  const handleAddRule = (type: RuleType) => {
    addNewRule(type);
    setShowAddMenu(false);
  };

  const renderRuleConfig = (rule: RenameRule) => {
    const config = rule.config;

    switch (rule.type) {
      case 'prefix':
      case 'suffix':
        return (
          <div className="space-y-2">
            <label className="block text-xs text-slate-400">
              {rule.type === 'prefix' ? '前缀文本' : '后缀文本'}
            </label>
            <input
              type="text"
              value={config.value || ''}
              onChange={(e) => updateRuleConfig(rule.id, { ...config, value: e.target.value })}
              placeholder={`输入${rule.type === 'prefix' ? '前缀' : '后缀'}内容`}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        );

      case 'sequence':
        return (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">起始值</label>
              <input
                type="number"
                value={config.start ?? 1}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, start: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">步长</label>
              <input
                type="number"
                value={config.step ?? 1}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, step: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">补零位数</label>
              <input
                type="number"
                value={config.padLength ?? 3}
                min={0}
                max={10}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, padLength: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">位置</label>
              <select
                value={config.position || 'suffix'}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, position: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="prefix">前缀</option>
                <option value="suffix">后缀</option>
              </select>
            </div>
            <div className="col-span-2 space-y-1">
              <label className="block text-xs text-slate-400">分隔符</label>
              <input
                type="text"
                value={config.separator ?? '_'}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, separator: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        );

      case 'regex':
        return (
          <div className="space-y-2">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">正则表达式</label>
              <input
                type="text"
                value={config.pattern || ''}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, pattern: e.target.value })}
                placeholder="例如: (\\d+)"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">替换为</label>
              <input
                type="text"
                value={config.replacement || ''}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, replacement: e.target.value })}
                placeholder="例如: [$1]"
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">标志</label>
              <div className="flex gap-2">
                {['g', 'i', 'm'].map((flag) => (
                  <label key={flag} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={(config.flags || 'g').includes(flag)}
                      onChange={(e) => {
                        const currentFlags = config.flags || 'g';
                        let newFlags = currentFlags;
                        if (e.target.checked) {
                          if (!newFlags.includes(flag)) newFlags += flag;
                        } else {
                          newFlags = newFlags.replace(flag, '');
                        }
                        updateRuleConfig(rule.id, { ...config, flags: newFlags });
                      }}
                      className="w-3 h-3 rounded border-slate-600 bg-slate-700 text-blue-500 focus:ring-blue-500"
                    />
                    <span className="text-xs text-slate-400 font-mono">{flag}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        );

      case 'timestamp':
        return (
          <div className="space-y-2">
            <div className="space-y-1">
              <label className="block text-xs text-slate-400">时间格式</label>
              <select
                value={config.format || 'YYYYMMDD_HHmmss'}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, format: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono"
              >
                <option value="YYYYMMDD_HHmmss">20240115_143025</option>
                <option value="YYYY-MM-DD">2024-01-15</option>
                <option value="YYYYMMDD">20240115</option>
                <option value="HHmmss">143025</option>
                <option value="YYYY_MM_DD_HH_mm_ss">2024_01_15_14_30_25</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">位置</label>
                <select
                  value={config.position || 'prefix'}
                  onChange={(e) => updateRuleConfig(rule.id, { ...config, position: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="prefix">前缀</option>
                  <option value="suffix">后缀</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-slate-400">分隔符</label>
                <input
                  type="text"
                  value={config.separator ?? '_'}
                  onChange={(e) => updateRuleConfig(rule.id, { ...config, separator: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        );

      case 'extension':
        return (
          <div className="space-y-2">
            <label className="block text-xs text-slate-400">新扩展名</label>
            <div className="flex items-center gap-2">
              <span className="text-slate-500 text-sm">.</span>
              <input
                type="text"
                value={config.value || ''}
                onChange={(e) => updateRuleConfig(rule.id, { ...config, value: e.target.value.toLowerCase() })}
                placeholder="例如: jpg"
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent lowercase"
              />
            </div>
            <p className="text-xs text-slate-500">仅支持图片格式转换: jpg, png, webp, avif</p>
          </div>
        );

      default:
        return null;
    }
  };

  const getRuleTypeInfo = (type: RuleType) => RULE_TYPES.find((r) => r.type === type);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-200">命名规则</h3>
        <div className="relative">
          <button
            onClick={() => setShowAddMenu(!showAddMenu)}
            className="flex items-center gap-2 px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-sm rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            添加规则
          </button>

          {showAddMenu && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden">
              {RULE_TYPES.map((ruleType) => (
                <button
                  key={ruleType.type}
                  onClick={() => handleAddRule(ruleType.type)}
                  className="w-full px-4 py-3 text-left hover:bg-slate-700/50 transition-colors flex items-start gap-3 border-b border-slate-700/50 last:border-0"
                >
                  <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-slate-400 flex-shrink-0">
                    {ruleType.icon}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">{ruleType.label}</p>
                    <p className="text-xs text-slate-500">{ruleType.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-500 bg-slate-800/30 rounded-xl border-2 border-dashed border-slate-700">
          <Hash className="w-10 h-10 mb-3 opacity-50" />
          <p className="text-sm">暂无命名规则</p>
          <p className="text-xs mt-1">点击上方按钮添加规则</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule, index) => {
            const typeInfo = getRuleTypeInfo(rule.type);
            return (
              <div
                key={rule.id}
                className={cn(
                  'bg-slate-800/50 rounded-xl border transition-all duration-200',
                  rule.enabled ? 'border-slate-700' : 'border-slate-800 opacity-60'
                )}
              >
                <div className="flex items-center gap-3 p-4 border-b border-slate-700/50">
                  <div className="text-slate-600 cursor-grab">
                    <GripVertical className="w-4 h-4" />
                  </div>
                  <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-slate-400">
                    {typeInfo?.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">#{index + 1}</span>
                      <span className="text-sm font-medium text-slate-200">{typeInfo?.label}</span>
                    </div>
                    <p className="text-xs text-slate-500">{typeInfo?.description}</p>
                  </div>
                  <button
                    onClick={() => toggleRule(rule.id)}
                    className="text-slate-400 hover:text-slate-200 transition-colors"
                  >
                    {rule.enabled ? (
                      <ToggleRight className="w-6 h-6 text-blue-500" />
                    ) : (
                      <ToggleLeft className="w-6 h-6" />
                    )}
                  </button>
                  <button
                    onClick={() => removeRule(rule.id)}
                    className="p-1.5 rounded-lg hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {rule.enabled && <div className="p-4">{renderRuleConfig(rule)}</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
