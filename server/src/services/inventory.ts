import { Prisma, ContainerType } from '@prisma/client';
import { prisma } from '../db/prisma';

async function upsertBalance(
  tx: Prisma.TransactionClient,
  containerId: string,
  ammoTypeId: string,
  delta: number,
) {
  const current = await tx.ammoBalance.findUnique({
    where: { containerId_ammoTypeId: { containerId, ammoTypeId } },
  });
  const nextQty = (current?.quantity ?? 0) + delta;
  if (nextQty < 0) {
    throw new Error('Insufficient rounds in source container.');
  }
  if (current) {
    return tx.ammoBalance.update({ where: { id: current.id }, data: { quantity: nextQty } });
  }
  return tx.ammoBalance.create({ data: { containerId, ammoTypeId, quantity: nextQty } });
}

export async function addAmmo(input: {
  containerId: string;
  ammoTypeId: string;
  quantity: number;
  note?: string;
  actor?: string;
}) {
  return prisma.$transaction(async (tx) => {
    await upsertBalance(tx, input.containerId, input.ammoTypeId, input.quantity);
    return tx.inventoryEvent.create({
      data: {
        type: 'AMMO_ADD',
        note: input.note,
        actor: input.actor,
        lines: {
          create: {
            entityType: 'AMMO',
            ammoTypeId: input.ammoTypeId,
            toContainerId: input.containerId,
            deltaRounds: input.quantity,
          },
        },
      },
    });
  });
}

export async function removeAmmo(input: {
  containerId: string;
  ammoTypeId: string;
  quantity: number;
  note?: string;
  actor?: string;
}) {
  return prisma.$transaction(async (tx) => {
    await upsertBalance(tx, input.containerId, input.ammoTypeId, -input.quantity);
    return tx.inventoryEvent.create({
      data: {
        type: 'AMMO_REMOVE',
        note: input.note,
        actor: input.actor,
        lines: {
          create: {
            entityType: 'AMMO',
            ammoTypeId: input.ammoTypeId,
            fromContainerId: input.containerId,
            deltaRounds: -input.quantity,
          },
        },
      },
    });
  });
}

export async function moveAmmo(input: {
  sourceContainerId: string;
  destinationContainerId: string;
  ammoTypeId: string;
  quantity: number;
  note?: string;
  actor?: string;
}) {
  if (input.sourceContainerId === input.destinationContainerId) {
    throw new Error('Source and destination must differ.');
  }
  return prisma.$transaction(async (tx) => {
    await upsertBalance(tx, input.sourceContainerId, input.ammoTypeId, -input.quantity);
    await upsertBalance(tx, input.destinationContainerId, input.ammoTypeId, input.quantity);
    return tx.inventoryEvent.create({
      data: {
        type: 'AMMO_MOVE',
        note: input.note,
        actor: input.actor,
        lines: {
          create: {
            entityType: 'AMMO',
            ammoTypeId: input.ammoTypeId,
            fromContainerId: input.sourceContainerId,
            toContainerId: input.destinationContainerId,
            deltaRounds: input.quantity,
          },
        },
      },
    });
  });
}

export async function loadMagazines(input: {
  sourceContainerId: string;
  ammoTypeId: string;
  targets: Array<{ magazineContainerId: string; quantity: number }>;
  note?: string;
  actor?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const mags = await tx.container.findMany({
      where: { id: { in: input.targets.map((t) => t.magazineContainerId) } },
      include: { balances: true },
    });

    for (const target of input.targets) {
      const mag = mags.find((m) => m.id === target.magazineContainerId);
      if (!mag || mag.type !== ContainerType.MAGAZINE) {
        throw new Error('Target must be a magazine container.');
      }
      const totalLoaded = mag.balances.reduce((sum, b) => sum + b.quantity, 0);
      if (mag.capacity && totalLoaded + target.quantity > mag.capacity) {
        throw new Error(`Magazine ${mag.label} would exceed capacity.`);
      }
    }

    const total = input.targets.reduce((sum, t) => sum + t.quantity, 0);
    await upsertBalance(tx, input.sourceContainerId, input.ammoTypeId, -total);

    for (const target of input.targets) {
      await upsertBalance(tx, target.magazineContainerId, input.ammoTypeId, target.quantity);
    }

    return tx.inventoryEvent.create({
      data: {
        type: 'MAG_LOAD',
        note: input.note,
        actor: input.actor,
        lines: {
          create: input.targets.map((target) => ({
            entityType: 'AMMO',
            ammoTypeId: input.ammoTypeId,
            fromContainerId: input.sourceContainerId,
            toContainerId: target.magazineContainerId,
            deltaRounds: target.quantity,
          })),
        },
      },
    });
  });
}

export async function unloadMagazines(input: {
  destinationContainerId: string;
  ammoTypeId: string;
  sources: Array<{ magazineContainerId: string; quantity: number }>;
  note?: string;
  actor?: string;
}) {
  return prisma.$transaction(async (tx) => {
    for (const source of input.sources) {
      await upsertBalance(tx, source.magazineContainerId, input.ammoTypeId, -source.quantity);
      await upsertBalance(tx, input.destinationContainerId, input.ammoTypeId, source.quantity);
    }

    return tx.inventoryEvent.create({
      data: {
        type: 'MAG_UNLOAD',
        note: input.note,
        actor: input.actor,
        lines: {
          create: input.sources.map((source) => ({
            entityType: 'AMMO',
            ammoTypeId: input.ammoTypeId,
            fromContainerId: source.magazineContainerId,
            toContainerId: input.destinationContainerId,
            deltaRounds: source.quantity,
          })),
        },
      },
    });
  });
}
