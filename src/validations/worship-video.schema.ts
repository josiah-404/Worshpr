import { z } from 'zod';

export const createWorshipVideoSchema = z.object({
  url: z.string().url('Invalid video URL'),
  name: z.string().trim().min(1, 'Name is required').max(200),
});

export type CreateWorshipVideoInput = z.infer<typeof createWorshipVideoSchema>;
