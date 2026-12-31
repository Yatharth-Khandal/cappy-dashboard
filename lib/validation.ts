import { z } from 'zod';

export const priorityPatchSchema = z.object({
  completed: z.boolean(),
});

export const goalPatchSchema = z.object({
  current: z.number().int().min(0),
});