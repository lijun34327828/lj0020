import { RenameRule, PreviewResultItem } from '../../shared/types.js';
import {
  getFileExtension,
  getFileNameWithoutExtension,
  sanitizeFilename,
  handleDuplicateFilenames,
  padZero,
  formatDate,
} from '../../shared/utils.js';

export function applyRenameRules(
  originalName: string,
  rules: RenameRule[],
  index: number,
  total: number
): { newName: string; warning?: string } {
  let name = getFileNameWithoutExtension(originalName);
  let ext = getFileExtension(originalName);
  const warnings: string[] = [];

  const enabledRules = rules.filter((r) => r.enabled);

  for (const rule of enabledRules) {
    switch (rule.type) {
      case 'prefix': {
        const prefix = rule.config.value || '';
        name = prefix + name;
        break;
      }
      case 'suffix': {
        const suffix = rule.config.value || '';
        name = name + suffix;
        break;
      }
      case 'sequence': {
        const start = rule.config.start ?? 1;
        const step = rule.config.step ?? 1;
        const padLength = rule.config.padLength ?? 0;
        const position = rule.config.position || 'suffix';
        const separator = rule.config.separator || '_';

        const seqNum = start + index * step;
        const seqStr = padZero(seqNum, padLength);

        if (position === 'prefix') {
          name = seqStr + separator + name;
        } else {
          name = name + separator + seqStr;
        }
        break;
      }
      case 'regex': {
        try {
          const pattern = rule.config.pattern || '';
          const replacement = rule.config.replacement || '';
          const flags = rule.config.flags || 'g';

          if (pattern) {
            const regex = new RegExp(pattern, flags);
            name = name.replace(regex, replacement);
          }
        } catch (e) {
          warnings.push(`正则表达式无效: ${rule.config.pattern}`);
        }
        break;
      }
      case 'timestamp': {
        const now = new Date();
        const format = rule.config.format || 'YYYYMMDD_HHmmss';
        const position = rule.config.position || 'suffix';
        const separator = rule.config.separator || '_';
        const timeStr = formatDate(now, format);

        if (position === 'prefix') {
          name = timeStr + separator + name;
        } else {
          name = name + separator + timeStr;
        }
        break;
      }
      case 'extension': {
        const newExt = rule.config.value?.toLowerCase() || '';
        if (newExt) {
          ext = newExt;
        }
        break;
      }
    }
  }

  let finalName = ext ? `${name}.${ext}` : name;
  finalName = sanitizeFilename(finalName);

  return {
    newName: finalName,
    warning: warnings.length > 0 ? warnings.join('; ') : undefined,
  };
}

export function generatePreview(
  files: { originalName: string; size: number; type?: string; uploadTime?: number }[],
  rules: RenameRule[],
  sortBy?: 'name' | 'size' | 'date' | 'type',
  sortOrder?: 'asc' | 'desc',
  formatConvert?: { targetFormat: string; quality?: number }
): { results: PreviewResultItem[]; conflicts: string[]; warnings: string[] } {
  const sortedFiles = [...files];

  if (sortBy) {
    const order = sortOrder === 'desc' ? -1 : 1;
    sortedFiles.sort((a, b) => {
      if (sortBy === 'name') return a.originalName.localeCompare(b.originalName) * order;
      if (sortBy === 'size') return (a.size - b.size) * order;
      if (sortBy === 'date') {
        const timeA = a.uploadTime || 0;
        const timeB = b.uploadTime || 0;
        return (timeA - timeB) * order;
      }
      if (sortBy === 'type') {
        const extA = (a.originalName.split('.').pop() || '').toLowerCase();
        const extB = (b.originalName.split('.').pop() || '').toLowerCase();
        return extA.localeCompare(extB) * order;
      }
      return 0;
    });
  }

  const results: PreviewResultItem[] = [];
  const allWarnings: string[] = [];
  const newNames: string[] = [];

  for (let i = 0; i < sortedFiles.length; i++) {
    const file = sortedFiles[i];
    const renameResult = applyRenameRules(file.originalName, rules, i, sortedFiles.length);
    let newName = renameResult.newName;
    const warning = renameResult.warning;

    if (formatConvert && formatConvert.targetFormat) {
      const targetExt = formatConvert.targetFormat.toLowerCase();
      const srcExt = (file.originalName.split('.').pop() || '').toLowerCase();
      if (['jpg', 'jpeg', 'png', 'webp', 'avif', 'bmp', 'tiff', 'gif'].includes(srcExt)) {
        const lastDot = newName.lastIndexOf('.');
        if (lastDot !== -1) {
          newName = newName.slice(0, lastDot + 1) + targetExt;
        } else {
          newName = newName + '.' + targetExt;
        }
      }
    }

    newNames.push(newName);
    if (warning) {
      allWarnings.push(warning);
    }
  }

  const deduplicatedNames = handleDuplicateFilenames(newNames);

  for (let i = 0; i < sortedFiles.length; i++) {
    const file = sortedFiles[i];
    const originalNewName = newNames[i];
    const finalNewName = deduplicatedNames[i];
    const conflict = originalNewName !== finalNewName;

    results.push({
      originalName: file.originalName,
      newName: finalNewName,
      conflict,
      warning: conflict ? `文件名冲突，已自动添加序号` : undefined,
    });
  }

  const conflictNames = results.filter((r) => r.conflict).map((r) => r.originalName);

  return {
    results,
    conflicts: conflictNames,
    warnings: allWarnings,
  };
}

export function createDefaultRule(type: RenameRule['type']): RenameRule {
  const base = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    enabled: true,
  };

  switch (type) {
    case 'prefix':
      return { ...base, type, config: { value: '' } };
    case 'suffix':
      return { ...base, type, config: { value: '' } };
    case 'sequence':
      return {
        ...base,
        type,
        config: {
          start: 1,
          step: 1,
          padLength: 3,
          position: 'suffix',
          separator: '_',
        },
      };
    case 'regex':
      return {
        ...base,
        type,
        config: {
          pattern: '',
          replacement: '',
          flags: 'g',
        },
      };
    case 'timestamp':
      return {
        ...base,
        type,
        config: {
          format: 'YYYYMMDD_HHmmss',
          position: 'prefix',
          separator: '_',
        },
      };
    case 'extension':
      return { ...base, type, config: { value: '' } };
  }
}
