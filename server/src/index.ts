import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { ContainerType, GearCategory, GearCondition, MagazineRole } from '@prisma/client';
import { prisma } from './db/prisma';
import { addAmmo, loadMagazines, moveAmmo, removeAmmo, unloadMagazines } from './services/inventory';
import { ammoAdjustSchema, ammoMoveSchema, loadMagazinesSchema } from './schemas/ammo';

const app = express();
app.use(cors());
app.use(express.json());
const port = Number(process.env.PORT || 3001);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/calibers', async (_req, res) => res.json(await prisma.caliber.findMany()));
app.post('/api/calibers', async (req, res) => {
  const body = z.object({ name: z.string().min(1) }).parse(req.body);
  res.json(await prisma.caliber.create({ data: body }));
});

app.get('/api/ammo-types', async (_req, res) =>
  res.json(await prisma.ammoType.findMany({ include: { caliber: true } })),
);
app.post('/api/ammo-types', async (req, res) => {
  const body = z
    .object({
      caliberId: z.string(),
      name: z.string(),
      manufacturer: z.string().optional(),
      bulletWeight: z.number().int().optional(),
      notes: z.string().optional(),
    })
    .parse(req.body);
  res.json(await prisma.ammoType.create({ data: body }));
});

app.get('/api/locations', async (_req, res) => res.json(await prisma.location.findMany()));
app.post('/api/locations', async (req, res) => {
  const body = z.object({ name: z.string(), parentId: z.string().nullable().optional() }).parse(req.body);
  res.json(await prisma.location.create({ data: { name: body.name, parentId: body.parentId ?? null } }));
});

app.get('/api/containers', async (_req, res) =>
  res.json(await prisma.container.findMany({ include: { location: true, balances: { include: { ammoType: true } } } })),
);
app.post('/api/containers', async (req, res) => {
  const body = z
    .object({
      type: z.nativeEnum(ContainerType),
      label: z.string(),
      locationId: z.string(),
      capacity: z.number().int().positive().optional(),
    })
    .parse(req.body);
  res.json(await prisma.container.create({ data: body }));
});

app.get('/api/ammo/balances', async (req, res) => {
  const filters = z
    .object({
      caliberId: z.string().optional(),
      ammoTypeId: z.string().optional(),
      containerType: z.nativeEnum(ContainerType).optional(),
      locationId: z.string().optional(),
    })
    .parse(req.query);

  const rows = await prisma.ammoBalance.findMany({
    where: {
      ammoTypeId: filters.ammoTypeId,
      ammoType: { caliberId: filters.caliberId },
      container: { type: filters.containerType, locationId: filters.locationId },
    },
    include: { container: { include: { location: true } }, ammoType: { include: { caliber: true } } },
  });

  const totalsByCaliber = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.ammoType.caliber.name] = (acc[row.ammoType.caliber.name] ?? 0) + row.quantity;
    return acc;
  }, {});
  const reserve = rows.filter((r) => r.container.type !== ContainerType.MAGAZINE).reduce((s, r) => s + r.quantity, 0);
  const ready = rows.filter((r) => r.container.type === ContainerType.MAGAZINE).reduce((s, r) => s + r.quantity, 0);

  res.json({ rows, totalsByCaliber, reserve, ready });
});

app.post('/api/ammo/add', async (req, res) => res.json(await addAmmo(ammoAdjustSchema.parse(req.body))));
app.post('/api/ammo/remove', async (req, res) => res.json(await removeAmmo(ammoAdjustSchema.parse(req.body))));
app.post('/api/ammo/move', async (req, res) => res.json(await moveAmmo(ammoMoveSchema.parse(req.body))));
app.post('/api/ammo/load-magazines', async (req, res) =>
  res.json(await loadMagazines(loadMagazinesSchema.parse(req.body))),
);
app.post('/api/ammo/unload-magazines', async (req, res) => {
  const payload = z
    .object({
      destinationContainerId: z.string(),
      ammoTypeId: z.string(),
      sources: z.array(z.object({ magazineContainerId: z.string(), quantity: z.number().int().positive() })),
      note: z.string().optional(),
      actor: z.string().optional(),
    })
    .parse(req.body);
  res.json(await unloadMagazines(payload));
});

app.get('/api/firearms', async (_req, res) =>
  res.json(await prisma.firearm.findMany({ include: { location: true, magazines: { include: { container: true } } } })),
);
app.post('/api/firearms', async (req, res) => {
  const body = z
    .object({
      make: z.string(),
      model: z.string(),
      caliber: z.string(),
      serialNumber: z.string().optional(),
      notes: z.string().optional(),
      locationId: z.string(),
      preferences: z.array(z.string()).optional(),
    })
    .parse(req.body);
  res.json(
    await prisma.firearm.create({ data: { ...body, preferences: body.preferences?.join(',') } }),
  );
});
app.post('/api/firearms/:id/assign-magazine', async (req, res) => {
  const body = z.object({ containerId: z.string(), role: z.nativeEnum(MagazineRole) }).parse(req.body);
  const result = await prisma.$transaction(async (tx) => {
    const assign = await tx.firearmMagazine.upsert({
      where: { containerId: body.containerId },
      update: { firearmId: req.params.id, role: body.role },
      create: { firearmId: req.params.id, containerId: body.containerId, role: body.role },
    });
    await tx.inventoryEvent.create({
      data: {
        type: 'FIREARM_MAG_ASSIGN',
        lines: { create: { entityType: 'FIREARM_MAG', firearmId: req.params.id, toContainerId: body.containerId } },
      },
    });
    return assign;
  });
  res.json(result);
});

app.get('/api/gear', async (_req, res) => res.json(await prisma.gearItem.findMany({ include: { location: true } })));
app.post('/api/gear', async (req, res) => {
  const body = z
    .object({
      category: z.nativeEnum(GearCategory),
      name: z.string(),
      quantity: z.number().int().nonnegative(),
      condition: z.nativeEnum(GearCondition),
      locationId: z.string(),
      notes: z.string().optional(),
      assetTag: z.string().optional(),
    })
    .parse(req.body);
  res.json(await prisma.gearItem.create({ data: body }));
});
app.post('/api/gear/:id/adjust', async (req, res) => {
  const body = z.object({ delta: z.number().int(), note: z.string().optional(), actor: z.string().optional() }).parse(req.body);
  const result = await prisma.$transaction(async (tx) => {
    const current = await tx.gearItem.findUniqueOrThrow({ where: { id: req.params.id } });
    const nextQty = current.quantity + body.delta;
    if (nextQty < 0) throw new Error('Quantity cannot be negative');
    const gear = await tx.gearItem.update({ where: { id: req.params.id }, data: { quantity: nextQty } });
    await tx.inventoryEvent.create({
      data: {
        type: 'GEAR_ADJUST',
        note: body.note,
        actor: body.actor,
        lines: { create: { entityType: 'GEAR', gearItemId: req.params.id, deltaQty: body.delta } },
      },
    });
    return gear;
  });
  res.json(result);
});

app.get('/api/history', async (req, res) => {
  const query = z
    .object({
      type: z.string().optional(),
      start: z.string().optional(),
      end: z.string().optional(),
      ammoTypeId: z.string().optional(),
      containerId: z.string().optional(),
      firearmId: z.string().optional(),
      locationId: z.string().optional(),
    })
    .parse(req.query);

  const events = await prisma.inventoryEvent.findMany({
    where: {
      type: query.type,
      createdAt: {
        gte: query.start ? new Date(query.start) : undefined,
        lte: query.end ? new Date(query.end) : undefined,
      },
      lines: {
        some: {
          ammoTypeId: query.ammoTypeId,
          OR: [{ fromContainerId: query.containerId }, { toContainerId: query.containerId }],
          firearmId: query.firearmId,
          locationId: query.locationId,
        },
      },
    },
    include: {
      lines: {
        include: { ammoType: true, fromContainer: true, toContainer: true, gearItem: true },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json(events);
});
app.get('/api/history/:id', async (req, res) =>
  res.json(
    await prisma.inventoryEvent.findUnique({
      where: { id: req.params.id },
      include: { lines: { include: { ammoType: true, fromContainer: true, toContainer: true, gearItem: true } } },
    }),
  ),
);

app.post('/api/db/export', async (req, res) => {
  const body = z.object({ destinationPath: z.string() }).parse(req.body);
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const dbPath = process.env.DATABASE_URL?.replace('file:', '') ?? './ammo-dump.db';
  await fs.copyFile(path.resolve(dbPath), body.destinationPath);
  res.json({ ok: true });
});

app.post('/api/db/import', async (req, res) => {
  const body = z.object({ sourcePath: z.string() }).parse(req.body);
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const dbPath = process.env.DATABASE_URL?.replace('file:', '') ?? './ammo-dump.db';
  await prisma.$disconnect();
  await fs.copyFile(body.sourcePath, path.resolve(dbPath));
  res.json({ ok: true });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(400).json({ error: err.message });
});

app.listen(port, () => {
  console.log(`API listening on ${port}`);
});
