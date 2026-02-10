import 'dotenv/config';
import { ContainerType, GearCategory, GearCondition } from '@prisma/client';
import { prisma } from '../server/src/db/prisma';

async function main() {
  await prisma.inventoryEventLine.deleteMany();
  await prisma.inventoryEvent.deleteMany();
  await prisma.firearmMagazine.deleteMany();
  await prisma.ammoBalance.deleteMany();
  await prisma.container.deleteMany();
  await prisma.ammoType.deleteMany();
  await prisma.caliber.deleteMany();
  await prisma.gearItem.deleteMany();
  await prisma.firearm.deleteMany();
  await prisma.location.deleteMany();

  const safe = await prisma.location.create({ data: { name: 'Safe' } });
  const shelf = await prisma.location.create({ data: { name: 'Shelf 1', parentId: safe.id } });
  const bench = await prisma.location.create({ data: { name: 'Workbench' } });

  const c9 = await prisma.caliber.create({ data: { name: '9x19' } });
  const c556 = await prisma.caliber.create({ data: { name: '5.56x45' } });
  const a1 = await prisma.ammoType.create({ data: { caliberId: c9.id, name: 'FMJ 115gr', manufacturer: 'SampleCo', bulletWeight: 115 } });
  const a2 = await prisma.ammoType.create({ data: { caliberId: c9.id, name: 'JHP 124gr', bulletWeight: 124 } });
  const a3 = await prisma.ammoType.create({ data: { caliberId: c556.id, name: 'M855' } });

  const can = await prisma.container.create({ data: { type: ContainerType.AMMO_CAN, label: 'Can A', locationId: safe.id } });
  const box = await prisma.container.create({ data: { type: ContainerType.BOX, label: 'Box B', locationId: shelf.id } });
  const mag1 = await prisma.container.create({ data: { type: ContainerType.MAGAZINE, label: 'G17 Mag #1', locationId: bench.id, capacity: 17 } });
  await prisma.container.create({ data: { type: ContainerType.LOOSE, label: 'Loose Bin', locationId: shelf.id } });

  await prisma.ammoBalance.createMany({
    data: [
      { containerId: can.id, ammoTypeId: a1.id, quantity: 500 },
      { containerId: box.id, ammoTypeId: a3.id, quantity: 240 },
      { containerId: mag1.id, ammoTypeId: a2.id, quantity: 10 },
    ],
  });

  await prisma.firearm.create({
    data: { make: 'Glock', model: '17', caliber: '9x19', locationId: bench.id, notes: 'Sample', serialNumber: 'SN-001' },
  });

  await prisma.gearItem.create({
    data: {
      category: GearCategory.MAINTENANCE,
      name: 'Cleaning Kit',
      quantity: 1,
      condition: GearCondition.GOOD,
      locationId: bench.id,
    },
  });
}

main().finally(async () => {
  await prisma.$disconnect();
});
