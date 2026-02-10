import { z } from 'zod';

export const ammoAdjustSchema = z.object({
  containerId: z.string().min(1),
  ammoTypeId: z.string().min(1),
  quantity: z.number().int().positive(),
  note: z.string().optional(),
  actor: z.string().optional(),
});

export const ammoMoveSchema = z.object({
  sourceContainerId: z.string().min(1),
  destinationContainerId: z.string().min(1),
  ammoTypeId: z.string().min(1),
  quantity: z.number().int().positive(),
  note: z.string().optional(),
  actor: z.string().optional(),
});

export const loadMagazinesSchema = z.object({
  sourceContainerId: z.string().min(1),
  ammoTypeId: z.string().min(1),
  targets: z.array(
    z.object({
      magazineContainerId: z.string().min(1),
      quantity: z.number().int().positive(),
    }),
  ),
  note: z.string().optional(),
  actor: z.string().optional(),
});
