import { z } from 'zod';
import { AppError } from './utils/errors.js';

export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const message = result.error.issues.map((issue) => issue.message).join(', ');
      return next(new AppError(400, message));
    }
    req.body = result.data;
    next();
  };
}

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const announcementSchema = z.object({
  batchNumber: z.string().trim().min(1).max(40),
  batchTiming: z.string().trim().min(1).max(80),
  classroomNumber: z.string().trim().min(1).max(40),
  floorNumber: z.string().trim().min(1).max(40)
});

export const settingsSchema = z.object({
  voice: z.string().trim().min(3).max(120),
  speechRate: z.string().trim().regex(/^[+-]?\d+%$/, 'Speech rate must look like +0%, -10%, or 15%'),
  playbackVolume: z.number().int().min(0).max(100),
  pollingIntervalSeconds: z.number().int().min(2).max(300)
});

export const completeSchema = z.object({
  playbackResult: z.string().trim().min(1).max(500).default('Played successfully')
});

export const failSchema = z.object({
  errorMessage: z.string().trim().min(1).max(1000)
});
