import { useState, useCallback, useEffect } from 'react';
import { RenameRule, PreviewResultItem } from '../../shared/types';
import { preview } from '../services/api';
import { useFileStore } from '../store/useFileStore';
import { createDefaultRule } from '../../shared/utils';

export function useRuleEngine() {
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const files = useFileStore((s) => s.files);
  const rules = useFileStore((s) => s.rules);
  const sortBy = useFileStore((s) => s.sortBy);
  const sortOrder = useFileStore((s) => s.sortOrder);
  const formatConvert = useFileStore((s) => s.formatConvert);
  const setPreviewResults = useFileStore((s) => s.setPreviewResults);
  const addError = useFileStore((s) => s.addError);
  const addRule = useFileStore((s) => s.addRule);

  const generatePreview = useCallback(async () => {
    if (files.length === 0) {
      setPreviewResults([]);
      return;
    }

    const enabledRules = rules.filter((r) => r.enabled);

    setIsPreviewLoading(true);
    try {
      const result = await preview(
        files.map((f) => ({ originalName: f.originalName, size: f.size, type: f.type, uploadTime: f.uploadTime })),
        enabledRules,
        sortBy || undefined,
        sortOrder,
        formatConvert || undefined
      );
      setPreviewResults(result.results);
    } catch (e) {
      addError(e instanceof Error ? e.message : '预览失败');
    } finally {
      setIsPreviewLoading(false);
    }
  }, [files, rules, sortBy, sortOrder, formatConvert, setPreviewResults, addError]);

  useEffect(() => {
    generatePreview();
  }, [generatePreview]);

  const addNewRule = useCallback(
    (type: RenameRule['type']) => {
      const rule = createDefaultRule(type);
      addRule(rule);
    },
    [addRule]
  );

  const updateRuleConfig = useCallback(
    (ruleId: string, config: Record<string, any>) => {
      useFileStore.getState().updateRule(ruleId, { config });
    },
    []
  );

  const toggleRule = useCallback((ruleId: string) => {
    const state = useFileStore.getState();
    const rule = state.rules.find((r) => r.id === ruleId);
    if (rule) {
      state.updateRule(ruleId, { enabled: !rule.enabled });
    }
  }, []);

  const removeRule = useCallback((ruleId: string) => {
    useFileStore.getState().removeRule(ruleId);
  }, []);

  return {
    isPreviewLoading,
    generatePreview,
    addNewRule,
    updateRuleConfig,
    toggleRule,
    removeRule,
  };
}
