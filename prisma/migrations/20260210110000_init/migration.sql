-- CreateTable
CREATE TABLE "Caliber" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "Caliber_name_key" ON "Caliber"("name");

CREATE TABLE "AmmoType" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caliberId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "manufacturer" TEXT,
    "bulletWeight" INTEGER,
    "notes" TEXT,
    CONSTRAINT "AmmoType_caliberId_fkey" FOREIGN KEY ("caliberId") REFERENCES "Caliber" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AmmoType_caliberId_name_key" ON "AmmoType"("caliberId", "name");

CREATE TABLE "Location" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "parentId" TEXT,
    CONSTRAINT "Location_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Location_name_parentId_key" ON "Location"("name", "parentId");

CREATE TABLE "Container" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "capacity" INTEGER,
    CONSTRAINT "Container_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Container_label_key" ON "Container"("label");

CREATE TABLE "AmmoBalance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "containerId" TEXT NOT NULL,
    "ammoTypeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "AmmoBalance_containerId_fkey" FOREIGN KEY ("containerId") REFERENCES "Container" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AmmoBalance_ammoTypeId_fkey" FOREIGN KEY ("ammoTypeId") REFERENCES "AmmoType" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "AmmoBalance_containerId_ammoTypeId_key" ON "AmmoBalance"("containerId", "ammoTypeId");

CREATE TABLE "Firearm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "make" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "caliber" TEXT NOT NULL,
    "serialNumber" TEXT,
    "notes" TEXT,
    "locationId" TEXT NOT NULL,
    "preferences" TEXT,
    CONSTRAINT "Firearm_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "FirearmMagazine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firearmId" TEXT NOT NULL,
    "containerId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    CONSTRAINT "FirearmMagazine_firearmId_fkey" FOREIGN KEY ("firearmId") REFERENCES "Firearm" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FirearmMagazine_containerId_fkey" FOREIGN KEY ("containerId") REFERENCES "Container" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "FirearmMagazine_containerId_key" ON "FirearmMagazine"("containerId");
CREATE UNIQUE INDEX "FirearmMagazine_firearmId_containerId_key" ON "FirearmMagazine"("firearmId", "containerId");

CREATE TABLE "GearItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "condition" TEXT NOT NULL,
    "locationId" TEXT NOT NULL,
    "notes" TEXT,
    "assetTag" TEXT,
    CONSTRAINT "GearItem_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "Location" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "InventoryEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "type" TEXT NOT NULL,
    "note" TEXT,
    "actor" TEXT
);

CREATE TABLE "InventoryEventLine" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "ammoTypeId" TEXT,
    "fromContainerId" TEXT,
    "toContainerId" TEXT,
    "deltaRounds" INTEGER,
    "gearItemId" TEXT,
    "deltaQty" INTEGER,
    "firearmId" TEXT,
    "locationId" TEXT,
    CONSTRAINT "InventoryEventLine_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "InventoryEvent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "InventoryEventLine_ammoTypeId_fkey" FOREIGN KEY ("ammoTypeId") REFERENCES "AmmoType" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryEventLine_fromContainerId_fkey" FOREIGN KEY ("fromContainerId") REFERENCES "Container" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryEventLine_toContainerId_fkey" FOREIGN KEY ("toContainerId") REFERENCES "Container" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "InventoryEventLine_gearItemId_fkey" FOREIGN KEY ("gearItemId") REFERENCES "GearItem" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
