const fs = require('fs');
let code = fs.readFileSync('prisma/schema.prisma', 'utf8');

const strToAppend = `
// ==========================================
// PHASE 9: PROCUREMENT MANAGEMENT (PM)
// ==========================================

model Supplier {
  id              String   @id @default(uuid())
  supplierCode    String   @unique
  name            String
  contactPerson   String?
  phone           String?
  email           String?
  tinNumber       String?
  address         String?
  status          String   @default("ACTIVE") // ACTIVE, INACTIVE, BLACKLISTED
  
  purchaseOrders  PurchaseOrder[]
}

model PurchaseOrder {
  id              String   @id @default(uuid())
  poNumber        String   @unique
  orderDate       DateTime @default(now())
  supplierId      String
  supplier        Supplier @relation(fields: [supplierId], references: [id])
  
  projectId       String?
  project         Project? @relation(fields: [projectId], references: [id])
  
  status          String   @default("DRAFT") // DRAFT, RFQ, APPROVED, RECEIVED, CANCELLED
  totalAmount     Decimal  @db.Decimal(15, 2) @default(0.00)
  
  lines           PurchaseOrderLine[]
}

model PurchaseOrderLine {
  id              String   @id @default(uuid())
  purchaseOrder   PurchaseOrder @relation(fields: [poId], references: [id])
  poId            String
  
  materialId      String
  material        MaterialItem @relation(fields: [materialId], references: [id])
  
  quantity        Decimal  @db.Decimal(10, 2)
  unitPrice       Decimal  @db.Decimal(10, 2)
  totalPrice      Decimal  @db.Decimal(15, 2)
}

// ==========================================
// PHASE 9: MAINTENANCE MANAGEMENT (MaiM)
// ==========================================

model JobCard {
  id              String   @id @default(uuid())
  jobNumber       String   @unique
  equipmentId     String?
  equipment       Equipment? @relation(fields: [equipmentId], references: [id])
  vehicleId       String?
  vehicle         Vehicle?   @relation(fields: [vehicleId], references: [id])
  
  issueDate       DateTime @default(now())
  complaint       String
  serviceType     String   @default("REGULAR") // REGULAR, BREAKDOWN
  mechanicName    String?
  
  status          String   @default("OPEN") // OPEN, IN_PROGRESS, COMPLETED, CLOSED
  completionDate  DateTime?
  
  serviceInputs   ServiceInput[]
}

model ServiceInput {
  id              String   @id @default(uuid())
  jobCard         JobCard  @relation(fields: [jobCardId], references: [id])
  jobCardId       String
  
  materialId      String?
  material        MaterialItem? @relation(fields: [materialId], references: [id])
  
  description     String
  quantityUsed    Decimal  @db.Decimal(10, 2)
}
`;

code += strToAppend;

fs.writeFileSync('prisma/schema.prisma', code);
