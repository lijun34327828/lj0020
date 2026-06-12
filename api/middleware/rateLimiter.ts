import rateLimit from 'express-rate-limit';
import type { Request } from 'express';

export const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  skip: (req: Request) => req.path.startsWith('/api/upload/'),
  message: {
    success: false,
    error: '请求过于频繁，请稍后再试',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 2000,
  message: {
    success: false,
    error: '上传请求过于频繁，请稍后再试',
    code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const processLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 50,
  message: {
    success: false,
    error: '处理请求过于频繁，请稍后再试',
    code: 'PROCESS_RATE_LIMIT_EXCEEDED',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
