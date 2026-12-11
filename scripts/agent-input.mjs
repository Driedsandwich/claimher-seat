import { z } from 'zod';
import { limits } from '../src/core.mjs';

export const inputShape = {
  brief: z.string().min(1).max(limits.brief).refine(text => text.trim().length > 0, 'The brief must contain text.').describe('Scholarship review criteria or a short brief in English.'),
  answers: z.array(z.string().max(limits.answer)).min(1).max(limits.answers)
    .refine(items => items.some(item => item.trim()), 'At least one answer must contain text.')
    .describe('Ordinary experiences in the applicant’s own words. Omit personal and sensitive information.'),
};
export const inputSchema = z.strictObject(inputShape);
