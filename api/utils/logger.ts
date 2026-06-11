import fs from 'node:fs';
import path from 'node:path';
import { OperationLog } from '../../shared/types.js';

const LOGS_DIR = path.resolve(process.cwd(), 'logs');

if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

function getLogFileName(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}.log`;
}

export function writeLog(
  sessionId: string,
  type: OperationLog['type'],
  message: string,
  details?: any
): void {
  const log: OperationLog = {
    timestamp: Date.now(),
    type,
    message,
    details,
  };

  const logLine = `[${new Date(log.timestamp).toISOString()}] [${type.toUpperCase()}] [${sessionId}] ${message}${
    details ? ' ' + JSON.stringify(details) : ''
  }\n`;

  const logPath = path.join(LOGS_DIR, getLogFileName());

  try {
    fs.appendFileSync(logPath, logLine, 'utf-8');
  } catch (e) {
    console.error('Failed to write log:', e);
  }
}

export function readLogs(date?: string): string[] {
  const fileName = date ? `${date}.log` : getLogFileName();
  const logPath = path.join(LOGS_DIR, fileName);

  if (!fs.existsSync(logPath)) {
    return [];
  }

  try {
    const content = fs.readFileSync(logPath, 'utf-8');
    return content.split('\n').filter(Boolean);
  } catch (e) {
    return [];
  }
}
