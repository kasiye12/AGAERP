const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const oldModel = `model FixedAsset {
  id               String   @id @default(uuid())
  assetCode        String   @unique
  name             String
  category         String // Furniture, IT Equipment, Building
  purchaseValue    Decimal  @db.Decimal(15, 2)
  purchaseDate     DateTime
  depreciationRate Decimal  @db.Decimal(5, 2) // Percentage
  status           String   @default("IN_USE") // IN_USE, RETIRED, SOLD
}`;

const newModel = `model FixedAsset {
  id               String   @id @default(uuid())
  assetCode        String   @unique
  name             String
  category         String // Furniture, IT Equipment, Building, IMMOVABLE, MOVABLE, LEASED
  subCategory      String?
  
  purchaseValue    Decimal  @db.Decimal(15, 2)
  salvageValue     Decimal? @db.Decimal(15, 2)
  usefulLifeYears  Int?
  
  purchaseDate     DateTime
  serviceStart     DateTime?
  depreciationRate Decimal  @db.Decimal(5, 2) // Percentage
  
  location         String?
  custodian        String?
  ownershipType    String   @default("TNT") // TNT, LEASED, CONTRACT
  
  status           String   @default("IN_USE") // IN_USE, RETIRED, SOLD, IDLE, MAINTENANCE
  
  equipmentId      String?  @unique
  equipment        Equipment? @relation(fields: [equipmentId], references: [id])
}`;

code = code.replace(oldModel, newModel);
fs.writeFileSync('prisma/schema.prisma', code);
