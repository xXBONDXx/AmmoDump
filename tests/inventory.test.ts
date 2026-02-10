import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { execSync } from 'node:child_process';

process.env.DATABASE_URL = 'file:./test.db';

const { prisma } = await import('../server/src/db/prisma');
const service = await import('../server/src/services/inventory');

beforeAll(() => {
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
});

beforeEach(async () => {
  await prisma.inventoryEventLine.deleteMany();
  await prisma.inventoryEvent.deleteMany();
  await prisma.ammoBalance.deleteMany();
  await prisma.container.deleteMany();
  await prisma.ammoType.deleteMany();
  await prisma.caliber.deleteMany();
  await prisma.location.deleteMany();

  const loc = await prisma.location.create({ data: { name: 'T' } });
  const cal = await prisma.caliber.create({ data: { name: '9mm' } });
  const ammo = await prisma.ammoType.create({ data: { caliberId: cal.id, name: 'FMJ' } });
  const src = await prisma.container.create({ data: { type: 'BOX', label: 'src', locationId: loc.id } });
  const dst = await prisma.container.create({ data: { type: 'MAGAZINE', label: 'dst', locationId: loc.id, capacity: 10 } });
  await prisma.ammoBalance.create({ data: { containerId: src.id, ammoTypeId: ammo.id, quantity: 20 } });
});

describe('inventory service', () => {
  it('ammo move is atomic and prevents negatives', async () => {
    const ammo = await prisma.ammoType.findFirstOrThrow();
    const [src, dst] = await prisma.container.findMany({ orderBy: { label: 'asc' } });

    await service.moveAmmo({ sourceContainerId: src.id, destinationContainerId: dst.id, ammoTypeId: ammo.id, quantity: 5 });
    const srcBal = await prisma.ammoBalance.findUniqueOrThrow({ where: { containerId_ammoTypeId: { containerId: src.id, ammoTypeId: ammo.id } } });
    const dstBal = await prisma.ammoBalance.findUniqueOrThrow({ where: { containerId_ammoTypeId: { containerId: dst.id, ammoTypeId: ammo.id } } });
    expect(srcBal.quantity).toBe(15);
    expect(dstBal.quantity).toBe(5);

    await expect(service.moveAmmo({ sourceContainerId: src.id, destinationContainerId: dst.id, ammoTypeId: ammo.id, quantity: 200 })).rejects.toThrow();
    const events = await prisma.inventoryEvent.findMany({ where: { type: 'AMMO_MOVE' } });
    expect(events.length).toBe(1);
  });

  it('load magazines respects capacity', async () => {
    const ammo = await prisma.ammoType.findFirstOrThrow();
    const src = await prisma.container.findFirstOrThrow({ where: { label: 'src' } });
    const dst = await prisma.container.findFirstOrThrow({ where: { label: 'dst' } });

    await service.loadMagazines({ sourceContainerId: src.id, ammoTypeId: ammo.id, targets: [{ magazineContainerId: dst.id, quantity: 9 }] });
    await expect(service.loadMagazines({ sourceContainerId: src.id, ammoTypeId: ammo.id, targets: [{ magazineContainerId: dst.id, quantity: 2 }] })).rejects.toThrow(/exceed capacity/);
  });
});
