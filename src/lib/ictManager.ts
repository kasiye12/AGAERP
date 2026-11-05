/**
 * ICT Support, Helpdesk & IT Asset Maintenance Management Engine (AGA ERP)
 * Centralizes management of ICT support tickets, IT asset lifecycle, preventive/corrective
 * maintenance work orders, consumables and spare parts stock, and site infrastructure installations.
 */

import { prisma } from "./prisma";
import { formatEthiopianDate } from "./ethiopianCalendar";

export const ICT_TICKET_CATEGORIES = [
  { id: "HARDWARE", label: "Computer & Hardware Problem", amharic: "የኮምፒውተርና ሃርድዌር ችግር" },
  { id: "SOFTWARE", label: "Software & OS Installation", amharic: "የሶፍትዌርና ኦፕሬቲንግ ሲስተም ጭነት" },
  { id: "NETWORK", label: "Network & Internet Connectivity", amharic: "የኔትወርክና ኢንተርኔት መቆራረጥ" },
  { id: "CCTV_SECURITY", label: "CCTV & Security Surveillance", amharic: "የሲሲቲቪ ካሜራና የደህንነት ሲስተም" },
  { id: "EMAIL_ACCOUNT", label: "Email & Domain User Account", amharic: "የኢሜይልና ተጠቃሚ አካውንት" },
  { id: "ERP_SUPPORT", label: "AGA ERP System Technical Support", amharic: "የAGA ERP ሲስተም ቴክኒካል ድጋፍ" },
  { id: "PRINTER_SCANNER", label: "Printer & Photocopier Issue", amharic: "የፕሪንተርና ፎቶኮፒ ማሽን ችግር" },
  { id: "SERVER_DATABASE", label: "Server & Database Service", amharic: "የሰርቨርና ዳታቤዝ አገልግሎት" },
  { id: "OTHER", label: "General ICT Request", amharic: "ሌሎች የአይሲቲ ጥያቄዎች" },
];

export const ICT_TICKET_PRIORITIES = [
  { id: "CRITICAL", label: "Critical (Outage / Emergency)", color: "red", amharic: "እጅግ አስቸኳይ" },
  { id: "HIGH", label: "High Priority", color: "orange", amharic: "ከፍተኛ" },
  { id: "MEDIUM", label: "Medium Priority", color: "blue", amharic: "መካከለኛ" },
  { id: "LOW", label: "Low Priority", color: "slate", amharic: "ዝቅተኛ" },
];

export const ICT_TICKET_STATUSES = [
  { id: "NEW", label: "New Request", color: "amber", amharic: "አዲስ ጥያቄ" },
  { id: "ASSIGNED", label: "Technician Assigned", color: "blue", amharic: "ባለሙያ ተመድቧል" },
  { id: "IN_PROGRESS", label: "Troubleshooting In Progress", color: "indigo", amharic: "በምርመራ/ስራ ላይ" },
  { id: "PENDING", label: "Pending Parts / Vendor", color: "yellow", amharic: "ዕቃ/አቅራቢ በመጠበቅ ላይ" },
  { id: "RESOLVED", label: "Resolved & Tested", color: "emerald", amharic: "ተፈትቷል" },
  { id: "CLOSED", label: "Closed & Confirmed", color: "slate", amharic: "ተዘግቷል" },
  { id: "REJECTED", label: "Rejected / Invalid", color: "red", amharic: "ተቀባይነት አላገኘም" },
];

export const ICT_ASSET_CATEGORIES = [
  { id: "DESKTOP", label: "Desktop Computer", amharic: "ዴስክቶፕ ኮምፒውተር" },
  { id: "LAPTOP", label: "Laptop / Notebook", amharic: "ላፕቶፕ ኮምፒውተር" },
  { id: "SERVER", label: "Physical Server / Rack Server", amharic: "ሰርቨር" },
  { id: "PRINTER", label: "Laser / Inkjet Printer", amharic: "ፕሪንተር" },
  { id: "PHOTOCOPIER", label: "Heavy Duty Photocopier", amharic: "ፎቶኮፒ ማሽን" },
  { id: "SCANNER", label: "High-Speed Document Scanner", amharic: "ስካነር" },
  { id: "CCTV_CAMERA", label: "CCTV / IP Surveillance Camera", amharic: "የሲሲቲቪ ካሜራ" },
  { id: "NVR_DVR", label: "NVR / DVR Storage Unit", amharic: "ኤንቪአር/ዲቪአር መቅረጫ" },
  { id: "NETWORK_SWITCH", label: "Manageable / PoE Switch", amharic: "ኔትወርክ ስዊች" },
  { id: "ROUTER", label: "Enterprise Router / Gateway", amharic: "ራውተር" },
  { id: "ACCESS_POINT", label: "Wireless Access Point (AP)", amharic: "ዋይፋይ አክሰስ ፖይንት" },
  { id: "NETWORK_RACK", label: "Server / Network Cabinet Rack", amharic: "የኔትወርክ ራክ ካቢኔት" },
  { id: "UPS", label: "UPS & Backup Power Supply", amharic: "ዩፒኤስ የኃይል ማከማቻ" },
  { id: "PROJECTOR", label: "Conference Projector", amharic: "ፕሮጀክተር" },
  { id: "BIOMETRIC", label: "Biometric Time & Attendance Device", amharic: "ባዮሜትሪክ መቆጣጠሪያ" },
  { id: "OTHER", label: "Other ICT Equipment", amharic: "ሌሎች አይቲ መገልገያዎች" },
];

export const ICT_ASSET_CONDITIONS = [
  { id: "NEW", label: "Brand New (100%)", color: "emerald", amharic: "አዲስ" },
  { id: "GOOD", label: "Good Working Order", color: "blue", amharic: "ጥሩ ሁኔታ" },
  { id: "FAIR", label: "Fair / Operational with Minor Wear", color: "yellow", amharic: "መካከለኛ" },
  { id: "DAMAGED", label: "Damaged / Faulty", color: "orange", amharic: "የተበላሸ" },
  { id: "UNDER_MAINTENANCE", label: "Under Maintenance / Workshop", color: "purple", amharic: "በጥገና ላይ" },
  { id: "BEYOND_REPAIR", label: "Beyond Economic Repair (Scrap)", color: "red", amharic: "ከጥገና ውጭ" },
];

export const ICT_ASSET_STATUSES = [
  { id: "ACTIVE", label: "Active & Deployed", color: "emerald", amharic: "በስራ ላይ" },
  { id: "IN_USE", label: "Assigned to Staff", color: "blue", amharic: "ለሰራተኛ የተሰጠ" },
  { id: "IN_STORE", label: "In IT Store / Reserve", color: "slate", amharic: "በመጋዘን ያለ" },
  { id: "UNDER_MAINTENANCE", label: "In Repair Workshop", color: "orange", amharic: "በጥገና ላይ" },
  { id: "DISPOSED", label: "Disposed / Auctioned", color: "gray", amharic: "የተወገደ" },
  { id: "WRITTEN_OFF", label: "Written Off", color: "red", amharic: "የተሰረዘ" },
];

export const ICT_MAINTENANCE_TYPES = [
  { id: "PREVENTIVE", label: "Preventive Maintenance (PM)", amharic: "ቅድመ-መከላከል ጥገና" },
  { id: "CORRECTIVE", label: "Corrective Repair (Breakdown)", amharic: "አደጋ/ብልሽት ጥገና" },
  { id: "EMERGENCY", label: "Emergency Intervention", amharic: "አስቸኳይ ጣልቃ ገብነት" },
  { id: "PERIODIC_INSPECTION", label: "Periodic Technical Inspection", amharic: "ወቅታዊ ምርመራ" },
];

export const ICT_INVENTORY_CATEGORIES = [
  { id: "CONSUMABLE", label: "ICT Consumables & Toners", amharic: "አላቂ እቃዎችና ቶነሮች" },
  { id: "HARDWARE_SPARE", label: "Computer & Hardware Spare Parts", amharic: "የኮምፒውተር መለዋወጫዎች" },
  { id: "NETWORK_MATERIAL", label: "Networking Cables & Equipment", amharic: "የኔትወርክ ዕቃዎችና ኬብሎች" },
  { id: "CCTV_SECURITY", label: "CCTV & Surveillance Hardware", amharic: "የሲሲቲቪና ደህንነት ዕቃዎች" },
  { id: "ACCESSORY", label: "General ICT Accessories & Cables", amharic: "አጠቃላይ የአይሲቲ አክሰሰሪዎች" },
];

export const ICT_INSTALLATION_TYPES = [
  { id: "CCTV_SYSTEM", label: "Site CCTV Surveillance Setup", amharic: "የሳይት ሲሲቲቪ ካሜራ ዝርጋታ" },
  { id: "NETWORK_CABLING", label: "Structured LAN Cabling (CAT6/Fiber)", amharic: "የኔትወርክ ኬብል ዝርጋታ" },
  { id: "WIFI_SETUP", label: "Office / Camp Wi-Fi Mesh Deployment", amharic: "የዋይፋይ ኔትወርክ ማዋቀር" },
  { id: "SERVER_RACK", label: "Server Rack & Patch Panel Termination", amharic: "የሰርቨር ራክ ተከላና ማስተካከል" },
  { id: "BIOMETRIC_ATTENDANCE", label: "Biometric Fingerprint/Face Attendance", amharic: "የባዮሜትሪክ ሰዓት መቆጣጠሪያ" },
  { id: "SITE_CAMP_SETUP", label: "Comprehensive Project Site ICT Setup", amharic: "የሙሉ ሳይት አይሲቲ መሰረተ ልማት" },
  { id: "OTHER", label: "Other Technical Installation", amharic: "ሌሎች ተከላዎች" },
];

export async function generateIctTicketNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-TKT-${currentYear}-`;
  const count = await prisma.ictTicket.count({
    where: { ticketNumber: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctAssetCode(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-AST-${currentYear}-`;
  const count = await prisma.ictAsset.count({
    where: { assetCode: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctJobNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-MNT-${currentYear}-`;
  const count = await prisma.ictMaintenanceJob.count({
    where: { jobNumber: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctItemCode(): Promise<string> {
  const count = await prisma.ictInventoryItem.count();
  return `ICT-MAT-${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctGrnNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-GRN-${currentYear}-`;
  const count = await prisma.ictStockReceipt.count({
    where: { grnNumber: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctSivNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-SIV-${currentYear}-`;
  const count = await prisma.ictStockIssue.count({
    where: { sivNumber: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

export async function generateIctInstallationNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const prefix = `ICT-INS-${currentYear}-`;
  const count = await prisma.ictInstallation.count({
    where: { installationNumber: { startsWith: prefix } },
  });
  return `${prefix}${(count + 1).toString().padStart(4, "0")}`;
}

/**
 * Ensures baseline catalog of ICT materials, consumables, and hardware spare parts
 * is seeded into the database for immediate operational readiness.
 */
export async function seedIctCatalogIfEmpty() {
  const inventoryCount = await prisma.ictInventoryItem.count();
  if (inventoryCount === 0) {
    const defaultCatalog = [
      // Consumables
      {
        itemCode: "ICT-MAT-0001",
        name: "HP LaserJet Toner CF226A (26A)",
        category: "CONSUMABLE",
        subCategory: "PRINTER_TONER",
        unit: "PCS",
        quantityOnHand: 18,
        minStockLevel: 5,
        unitCost: 4850,
        storeLocation: "Main ICT Store - Head Office",
        description: "Original Black Toner Cartridge for HP LaserJet Pro M402dne, M426fdn",
        compatibleWith: "HP LaserJet Pro M402 / M426 Series",
      },
      {
        itemCode: "ICT-MAT-0002",
        name: "Canon C-EXV 42 Black Toner",
        category: "CONSUMABLE",
        subCategory: "PHOTOCOPIER_TONER",
        unit: "PCS",
        quantityOnHand: 8,
        minStockLevel: 3,
        unitCost: 6200,
        storeLocation: "Main ICT Store - Head Office",
        description: "High Yield Genuine Toner for Canon imageRUNNER Photocopiers",
        compatibleWith: "Canon imageRUNNER 2202, 2204, 2206, 2004",
      },
      {
        itemCode: "ICT-MAT-0003",
        name: "HP 107A Black Laser Toner Cartridge (W1107A)",
        category: "CONSUMABLE",
        subCategory: "PRINTER_TONER",
        unit: "PCS",
        quantityOnHand: 12,
        minStockLevel: 4,
        unitCost: 3450,
        storeLocation: "Main ICT Store - Head Office",
        description: "Original Laser Toner for compact HP 107a and MFP 135a",
        compatibleWith: "HP Laser 107a, 107w, MFP 135a, 137fnw",
      },
      {
        itemCode: "ICT-MAT-0004",
        name: "A4 Copier Paper 80gsm (Double A / Chamex Box of 5 Reams)",
        category: "CONSUMABLE",
        subCategory: "PAPER_SUPPLIES",
        unit: "BOX",
        quantityOnHand: 45,
        minStockLevel: 15,
        unitCost: 2850,
        storeLocation: "Main ICT Store - Head Office",
        description: "Premium high-opacity 80gsm A4 multipurpose copy paper for contracts and engineering BOQs",
        compatibleWith: "All Laser Printers & Photocopiers",
      },
      {
        itemCode: "ICT-MAT-0005",
        name: "Printer Drum & Roller Maintenance Kit",
        category: "CONSUMABLE",
        subCategory: "MAINTENANCE_KIT",
        unit: "SET",
        quantityOnHand: 6,
        minStockLevel: 2,
        unitCost: 5500,
        storeLocation: "Main ICT Store - Head Office",
        description: "OPC Drum and cleaning blade set for high-volume project office printers",
        compatibleWith: "HP / Canon Heavy Workgroup Printers",
      },

      // Computer & Hardware Spares
      {
        itemCode: "ICT-MAT-0006",
        name: "Kingston 8GB DDR4 3200MHz Desktop RAM",
        category: "HARDWARE_SPARE",
        subCategory: "RAM_MEMORY",
        unit: "PCS",
        quantityOnHand: 14,
        minStockLevel: 4,
        unitCost: 2400,
        storeLocation: "Main ICT Store - Head Office",
        description: "CL22 288-pin DIMM for desktop engineering workstations",
        compatibleWith: "HP EliteDesk / Dell OptiPlex Desktops",
      },
      {
        itemCode: "ICT-MAT-0007",
        name: "Kingston 8GB DDR4 3200MHz Laptop RAM (SO-DIMM)",
        category: "HARDWARE_SPARE",
        subCategory: "RAM_MEMORY",
        unit: "PCS",
        quantityOnHand: 10,
        minStockLevel: 3,
        unitCost: 2650,
        storeLocation: "Main ICT Store - Head Office",
        description: "Non-ECC Unbuffered 260-pin SO-DIMM for site engineers' laptops",
        compatibleWith: "HP ProBook, Dell Latitude, Lenovo ThinkPad",
      },
      {
        itemCode: "ICT-MAT-0008",
        name: "Kingston 512GB NVMe M.2 PCIe Gen4 SSD",
        category: "HARDWARE_SPARE",
        subCategory: "STORAGE_SSD",
        unit: "PCS",
        quantityOnHand: 15,
        minStockLevel: 5,
        unitCost: 4100,
        storeLocation: "Main ICT Store - Head Office",
        description: "High-speed 3500MB/s NVMe SSD for system upgrades & AutoCAD performance",
        compatibleWith: "Modern Laptops and Desktop Workstations",
      },
      {
        itemCode: "ICT-MAT-0009",
        name: "Seagate BarraCuda 1TB 3.5\" 7200RPM HDD",
        category: "HARDWARE_SPARE",
        subCategory: "STORAGE_HDD",
        unit: "PCS",
        quantityOnHand: 8,
        minStockLevel: 2,
        unitCost: 3800,
        storeLocation: "Main ICT Store - Head Office",
        description: "SATA 6Gb/s internal desktop storage drive",
        compatibleWith: "Desktop PCs & Local Data Archives",
      },
      {
        itemCode: "ICT-MAT-0010",
        name: "Huntkey 550W ATX Power Supply Unit (PSU)",
        category: "HARDWARE_SPARE",
        subCategory: "POWER_SUPPLY",
        unit: "PCS",
        quantityOnHand: 7,
        minStockLevel: 2,
        unitCost: 3200,
        storeLocation: "Main ICT Store - Head Office",
        description: "80 Plus Bronze certified power supply for desktop workstations",
        compatibleWith: "Standard ATX Desktop Towers",
      },
      {
        itemCode: "ICT-MAT-0011",
        name: "Universal 65W Laptop Charger (Type-C & Multi-Tip)",
        category: "HARDWARE_SPARE",
        subCategory: "LAPTOP_CHARGER",
        unit: "PCS",
        quantityOnHand: 12,
        minStockLevel: 4,
        unitCost: 2100,
        storeLocation: "Main ICT Store - Head Office",
        description: "65W USB-PD Fast Charging Adapter with interchangeable tips",
        compatibleWith: "HP, Dell, Lenovo, Acer Site Laptops",
      },

      // Network Materials
      {
        itemCode: "ICT-MAT-0012",
        name: "D-Link CAT6 UTP 4-Pair Network Cable (305m Roll)",
        category: "NETWORK_MATERIAL",
        subCategory: "CAT6_CABLE",
        unit: "ROLL",
        quantityOnHand: 9,
        minStockLevel: 3,
        unitCost: 11500,
        storeLocation: "Main ICT Store - Head Office",
        description: "23AWG Solid Bare Copper UTP Ethernet Cable for structured office & site cabling",
        compatibleWith: "Gigabit Ethernet LAN infrastructure",
      },
      {
        itemCode: "ICT-MAT-0013",
        name: "AMP / CommScope RJ45 Modular Plugs (Pack of 100)",
        category: "NETWORK_MATERIAL",
        subCategory: "RJ45_CONNECTOR",
        unit: "PACK",
        quantityOnHand: 16,
        minStockLevel: 5,
        unitCost: 950,
        storeLocation: "Main ICT Store - Head Office",
        description: "8P8C Gold-Plated Cat6 modular crimp connectors",
        compatibleWith: "Standard CAT6 Network Cable",
      },
      {
        itemCode: "ICT-MAT-0014",
        name: "CAT6 Molded Patch Cord 2-Meter (Blue)",
        category: "NETWORK_MATERIAL",
        subCategory: "PATCH_CORD",
        unit: "PCS",
        quantityOnHand: 65,
        minStockLevel: 20,
        unitCost: 180,
        storeLocation: "Main ICT Store - Head Office",
        description: "Factory molded RJ45 patch leads for switch patching and desktop connection",
        compatibleWith: "All Network Wall Ports & Switches",
      },
      {
        itemCode: "ICT-MAT-0015",
        name: "TP-Link 24-Port Gigabit Rackmount Switch (TL-SG1024D)",
        category: "NETWORK_MATERIAL",
        subCategory: "NETWORK_SWITCH",
        unit: "PCS",
        quantityOnHand: 4,
        minStockLevel: 2,
        unitCost: 9800,
        storeLocation: "Main ICT Store - Head Office",
        description: "10/100/1000Mbps unmanaged rack-mountable switch for site camp LAN",
        compatibleWith: "Standard 19-inch racks or desktop placement",
      },
      {
        itemCode: "ICT-MAT-0016",
        name: "Ubiquiti UniFi AC Pro Dual-Band Wi-Fi Access Point",
        category: "NETWORK_MATERIAL",
        subCategory: "ROUTER_GATEWAY",
        unit: "PCS",
        quantityOnHand: 5,
        minStockLevel: 2,
        unitCost: 14500,
        storeLocation: "Main ICT Store - Head Office",
        description: "802.11ac 1750Mbps indoor/outdoor access point with PoE adapter",
        compatibleWith: "UniFi Controller & Enterprise Mesh Wi-Fi",
      },

      // CCTV & Security Materials
      {
        itemCode: "ICT-MAT-0017",
        name: "Hikvision 2MP IP Outdoor Bullet Camera (DS-2CD1023G0E-I)",
        category: "CCTV_SECURITY",
        subCategory: "CCTV_CAMERA",
        unit: "PCS",
        quantityOnHand: 14,
        minStockLevel: 4,
        unitCost: 5200,
        storeLocation: "Main ICT Store - Head Office",
        description: "Full HD 1080p, 30m IR Night Vision, IP67 Weatherproof for site perimeter",
        compatibleWith: "Hikvision NVRs & Standard ONVIF systems",
      },
      {
        itemCode: "ICT-MAT-0018",
        name: "Western Digital Purple 4TB Surveillance Hard Drive",
        category: "CCTV_SECURITY",
        subCategory: "SURVEILLANCE_HDD",
        unit: "PCS",
        quantityOnHand: 6,
        minStockLevel: 2,
        unitCost: 7800,
        storeLocation: "Main ICT Store - Head Office",
        description: "24/7 AllFrame technology optimized for continuous NVR video recording",
        compatibleWith: "All NVR & DVR Surveillance Recorders",
      },
      {
        itemCode: "ICT-MAT-0019",
        name: "8-Port Gigabit PoE+ Unmanaged Switch (65W)",
        category: "CCTV_SECURITY",
        subCategory: "POE_SWITCH",
        unit: "PCS",
        quantityOnHand: 5,
        minStockLevel: 2,
        unitCost: 6400,
        storeLocation: "Main ICT Store - Head Office",
        description: "802.3af/at PoE switch for powering CCTV cameras without separate adapters",
        compatibleWith: "IP Cameras and VoIP Phones",
      },

      // General Accessories
      {
        itemCode: "ICT-MAT-0020",
        name: "SanDisk Ultra 64GB USB 3.0 Flash Drive",
        category: "ACCESSORY",
        subCategory: "USB_DRIVE",
        unit: "PCS",
        quantityOnHand: 25,
        minStockLevel: 10,
        unitCost: 650,
        storeLocation: "Main ICT Store - Head Office",
        description: "High-speed USB drive for CAD drawing exchange and site data backup",
        compatibleWith: "USB 3.0 / 2.0 Ports",
      },
      {
        itemCode: "ICT-MAT-0021",
        name: "APC 12V 7.2Ah Rechargeable UPS Battery Replacement",
        category: "ACCESSORY",
        subCategory: "UPS_BATTERY",
        unit: "PCS",
        quantityOnHand: 12,
        minStockLevel: 4,
        unitCost: 2300,
        storeLocation: "Main ICT Store - Head Office",
        description: "Sealed Lead Acid (SLA) replacement battery for desktop UPS units",
        compatibleWith: "APC Back-UPS 650VA / Mercury 650VA",
      },
      {
        itemCode: "ICT-MAT-0022",
        name: "Heavy-Duty 6-Way Power Extension Strip (5 Meter)",
        category: "ACCESSORY",
        subCategory: "POWER_CABLE",
        unit: "PCS",
        quantityOnHand: 18,
        minStockLevel: 6,
        unitCost: 1100,
        storeLocation: "Main ICT Store - Head Office",
        description: "Surge-protected multi-socket extension cord with master power switch",
        compatibleWith: "Office Workstations & Site Trailers",
      },
    ];

    for (const item of defaultCatalog) {
      await prisma.ictInventoryItem.create({ data: item });
    }
  }

  // Seed sample ICT assets if empty
  const assetCount = await prisma.ictAsset.count();
  if (assetCount === 0) {
    const defaultAssets = [
      {
        assetCode: "ICT-AST-2024-0001",
        name: "Enterprise Primary Server (Dell PowerEdge R740)",
        category: "SERVER",
        brand: "Dell",
        model: "PowerEdge R740 2U",
        serialNumber: "SN-DELL-948271-ET",
        ipAddress: "192.168.1.10",
        macAddress: "00:14:22:01:23:45",
        specs: "2x Intel Xeon Silver 4210, 64GB DDR4 ECC RAM, 4x 1.2TB SAS 10K RAID-10, Dual 750W PSU",
        purchaseCost: 485000,
        condition: "GOOD",
        status: "ACTIVE",
        currentLocation: "Head Office - Main Server Room",
        department: "ICT Infrastructure",
        notes: "Hosts Core ERP database and domain controller active directory",
      },
      {
        assetCode: "ICT-AST-2024-0002",
        name: "Engineering Workstation (HP EliteDesk 800 G6)",
        category: "DESKTOP",
        brand: "HP",
        model: "EliteDesk 800 G6 Tower",
        serialNumber: "HP-ED800-472910",
        ipAddress: "192.168.1.45",
        specs: "Intel Core i7-10700 8-Core, 16GB RAM, 512GB NVMe SSD + 1TB HDD, NVIDIA GTX 1660 6GB",
        purchaseCost: 88000,
        condition: "GOOD",
        status: "IN_USE",
        currentLocation: "Head Office - 2nd Floor Technical Office",
        department: "Engineering & Estimating",
        notes: "Assigned for AutoCAD Civil 3D, Eagle Point, and structural modeling",
      },
      {
        assetCode: "ICT-AST-2024-0003",
        name: "Finance Department Workstation (Dell OptiPlex 7080)",
        category: "DESKTOP",
        brand: "Dell",
        model: "OptiPlex 7080 SFF",
        serialNumber: "DELL-OPT-7080-8812",
        ipAddress: "192.168.1.62",
        specs: "Intel Core i5-10500, 16GB RAM, 512GB SSD, Windows 11 Pro 64-bit",
        purchaseCost: 65000,
        condition: "GOOD",
        status: "IN_USE",
        currentLocation: "Head Office - 3rd Floor Finance Wing",
        department: "Finance & Accounts",
        notes: "Configured with AGA ERP Client, E-Tax portal, and banking certificates",
      },
      {
        assetCode: "ICT-AST-2024-0004",
        name: "Project Manager Laptop (HP ProBook 450 G9)",
        category: "LAPTOP",
        brand: "HP",
        model: "ProBook 450 G9",
        serialNumber: "HP-PB450-993821",
        ipAddress: "192.168.1.112",
        specs: "Intel Core i7-1255U, 16GB DDR4, 512GB NVMe, 15.6\" FHD Anti-Glare",
        purchaseCost: 74500,
        condition: "GOOD",
        status: "IN_USE",
        currentLocation: "Project Operations / Mobile",
        department: "Project Delivery",
        notes: "Issued for field project site coordination and IPC tracking",
      },
      {
        assetCode: "ICT-AST-2024-0005",
        name: "Heavy-Duty Office Photocopier (Canon imageRUNNER 2206)",
        category: "PHOTOCOPIER",
        brand: "Canon",
        model: "imageRUNNER 2206 A3 Multi-Function",
        serialNumber: "CANON-IR2206-55410",
        ipAddress: "192.168.1.200",
        specs: "A3/A4 Black & White Copier/Printer/Scanner, 22 ppm, Network Ready, Duplex Feeder",
        purchaseCost: 145000,
        condition: "GOOD",
        status: "ACTIVE",
        currentLocation: "Head Office - Central Printing Station (3rd Floor)",
        department: "Administration & Documentation",
        notes: "Shared departmental network printer and high-speed scanner",
      },
      {
        assetCode: "ICT-AST-2024-0006",
        name: "Core Network Distribution Switch (Cisco Catalyst 2960X)",
        category: "NETWORK_SWITCH",
        brand: "Cisco",
        model: "Catalyst WS-C2960X-24TD-L",
        serialNumber: "FCW2145B12A",
        ipAddress: "192.168.1.2",
        specs: "24-Port Gigabit Ethernet with 2x 10G SFP+ Uplinks, LAN Base Feature Set",
        purchaseCost: 112000,
        condition: "GOOD",
        status: "ACTIVE",
        currentLocation: "Head Office - Main Server Room Rack A",
        department: "ICT Infrastructure",
        notes: "Main VLAN routing and backbone distribution switch",
      },
      {
        assetCode: "ICT-AST-2024-0007",
        name: "Site Security CCTV Recorder (Hikvision 16-Channel 4K NVR)",
        category: "NVR_DVR",
        brand: "Hikvision",
        model: "DS-7616NI-K2/16P",
        serialNumber: "HIK-NVR-8827361",
        ipAddress: "192.168.20.5",
        specs: "16-ch 4K Embedded Plug & Play NVR, 2 SATA interfaces (with 2x 4TB Surveillance HDDs)",
        purchaseCost: 42000,
        condition: "GOOD",
        status: "ACTIVE",
        currentLocation: "Site Camp - Security Control Booth",
        department: "HSE & Security",
        notes: "Monitors main gate, heavy plant parking yard, and fuel bowser station",
      },
      {
        assetCode: "ICT-AST-2024-0008",
        name: "Biometric Attendance Terminal (ZKTeco uFace800)",
        category: "BIOMETRIC",
        brand: "ZKTeco",
        model: "uFace800 Multi-Biometric Time Attendance",
        serialNumber: "ZK-UF800-33291",
        ipAddress: "192.168.1.250",
        specs: "Facial Recognition (3,000 capacity), Fingerprint (4,000 capacity), RFID card & Battery backup",
        purchaseCost: 38000,
        condition: "GOOD",
        status: "ACTIVE",
        currentLocation: "Head Office - Main Ground Floor Lobby",
        department: "Human Resources",
        notes: "Synced with HR Timesheet & Attendance processing module",
      },
    ];

    for (const asset of defaultAssets) {
      await prisma.ictAsset.create({ data: asset });
    }
  }

  // Seed sample tickets if empty
  const ticketCount = await prisma.ictTicket.count();
  if (ticketCount === 0) {
    const assets = await prisma.ictAsset.findMany();
    const canonCopier = assets.find((a) => a.category === "PHOTOCOPIER");
    const edWorkstation = assets.find((a) => a.category === "DESKTOP");

    await prisma.ictTicket.create({
      data: {
        ticketNumber: "ICT-TKT-2024-0001",
        title: "Canon Copier Toner Low Warning & Streaks on Drawing Copies",
        description: "The 3rd floor central Canon IR-2206 copier displays 'Replace Toner Soon' and faint vertical lines appear on prints.",
        category: "PRINTER_SCANNER",
        priority: "HIGH",
        status: "RESOLVED",
        requesterName: "Almaz Kebede",
        requesterEmail: "almaz.k@tnt-construction.et",
        requesterPhone: "+251 911 345 678",
        department: "Administration",
        location: "Head Office - 3rd Floor",
        assetId: canonCopier ? canonCopier.id : null,
        diagnosis: "Toner cartridge exhausted (sub-5% remaining). Drum cleaning blade collected paper dust causing fine streaks.",
        resolutionNotes: "Installed brand new Canon C-EXV 42 black toner cartridge from ICT store. Cleaned transfer roller and optical scanner glass with isopropyl alcohol. Test printed 10 pages cleanly.",
        userConfirmation: true,
        feedbackRating: 5,
        ethiopianDate: formatEthiopianDate(new Date()),
      },
    });

    await prisma.ictTicket.create({
      data: {
        ticketNumber: "ICT-TKT-2024-0002",
        title: "Project Site Camp Camera 4 Offline (Main Gate West View)",
        description: "The CCTV live feed for Camera 4 showing incoming dump trucks and material deliveries went blank with 'Video Loss'.",
        category: "CCTV_SECURITY",
        priority: "CRITICAL",
        status: "IN_PROGRESS",
        requesterName: "Solomon Tadesse (Site Security Chief)",
        requesterEmail: "solomon.t@tnt-construction.et",
        requesterPhone: "+251 922 887 654",
        department: "HSE & Site Operations",
        location: "Project Site Camp",
        diagnosis: "RJ45 connector at the outdoor junction box corroded due to seasonal rain intrusion; PoE switch port lost link.",
        resolutionNotes: "Dispatched site technician with RJ45 crimper, replacement Cat6 patch cable, and waterproof junction enclosure.",
        ethiopianDate: formatEthiopianDate(new Date()),
      },
    });

    await prisma.ictTicket.create({
      data: {
        ticketNumber: "ICT-TKT-2024-0003",
        title: "AutoCAD 2024 Out of Memory Crashes on Large Corridor Alignment",
        description: "Civil engineer's workstation crashes whenever opening 35MB road alignment DWG file with multiple surface TIN meshes.",
        category: "HARDWARE",
        priority: "MEDIUM",
        status: "NEW",
        requesterName: "Henok Girma (Highway Engineer)",
        requesterEmail: "henok.g@tnt-construction.et",
        requesterPhone: "+251 930 112 233",
        department: "Engineering & Estimating",
        location: "Head Office - 2nd Floor Technical Office",
        assetId: edWorkstation ? edWorkstation.id : null,
        diagnosis: "Current 16GB RAM maxing out at 97% during civil surface rendering.",
        resolutionNotes: "Recommended upgrading RAM to 32GB by requisitioning 2x 8GB Kingston DDR4 modules from ICT store.",
        ethiopianDate: formatEthiopianDate(new Date()),
      },
    });
  }

  // Seed sample maintenance jobs if empty
  const maintenanceCount = await prisma.ictMaintenanceJob.count();
  if (maintenanceCount === 0) {
    const assets = await prisma.ictAsset.findMany();
    const server = assets.find((a) => a.category === "SERVER");
    const canonCopier = assets.find((a) => a.category === "PHOTOCOPIER");

    await prisma.ictMaintenanceJob.create({
      data: {
        jobNumber: "ICT-MNT-2024-0001",
        type: "PREVENTIVE",
        frequency: "QUARTERLY",
        title: "Q3 Server Room Deep Blower Cleaning, Fan Inspection & Thermal Audit",
        description: "Scheduled quarterly preventive maintenance: dust cleaning of server heat sinks, power supplies, rack air filters, and battery check for UPS.",
        status: "COMPLETED",
        priority: "HIGH",
        assetId: server ? server.id : null,
        assignedTechnicianName: "Dawit Mengistu (Senior Systems Admin)",
        scheduledDate: new Date(Date.now() - 7 * 86400000),
        startDate: new Date(Date.now() - 7 * 86400000),
        completedDate: new Date(Date.now() - 7 * 86400000 + 4 * 3600000),
        downtimeHours: 0.5,
        laborCost: 1500,
        partsCost: 350,
        totalCost: 1850,
        findings: "Dust accumulation on rack intake filter. Ambient server room temperature at 21C. All 6 hot-swap fans functioning at normal RPM. UPS battery load test passed with 32 mins autonomy.",
        actionsTaken: "Cleaned chassis with antistatic air blower. Replaced washable dust filter. Re-seated all SAS drive trays. Updated iDRAC firmware to latest version.",
        ethiopianDate: formatEthiopianDate(new Date(Date.now() - 7 * 86400000)),
      },
    });

    await prisma.ictMaintenanceJob.create({
      data: {
        jobNumber: "ICT-MNT-2024-0002",
        type: "CORRECTIVE",
        title: "Canon Copier Toner Cartridge & Optical Sensor Overhaul",
        description: "Replaced toner and serviced scanning optics in response to ticket ICT-TKT-2024-0001.",
        status: "COMPLETED",
        priority: "MEDIUM",
        assetId: canonCopier ? canonCopier.id : null,
        assignedTechnicianName: "Ermias Bekele (ICT Support Technician)",
        scheduledDate: new Date(),
        startDate: new Date(Date.now() - 3600000),
        completedDate: new Date(),
        downtimeHours: 1.0,
        laborCost: 800,
        partsCost: 6200,
        totalCost: 7000,
        findings: "Old toner was depleted. Laser optics had light toner dust.",
        actionsTaken: "Installed C-EXV 42 black toner. Performed full automatic gradation adjustment and optical glass sanitization.",
        ethiopianDate: formatEthiopianDate(new Date()),
      },
    });
  }

  // Seed sample installation work order if empty
  const installationCount = await prisma.ictInstallation.count();
  if (installationCount === 0) {
    await prisma.ictInstallation.create({
      data: {
        installationNumber: "ICT-INS-2024-0001",
        title: "New Site Camp High-Definition CCTV & Wi-Fi LAN Infrastructure Deployment",
        type: "SITE_CAMP_SETUP",
        location: "Modjo - Hawassa Expressway Camp & Workshop Yard",
        leadTechnician: "Dawit Mengistu & Ermias Bekele",
        status: "COMPLETED",
        scheduledDate: new Date(Date.now() - 14 * 86400000),
        completionDate: new Date(Date.now() - 10 * 86400000),
        materialsSummary: "8x Hikvision 2MP IP Bullet Cameras, 1x 16-Channel 4K NVR, 2x 4TB Surveillance HDDs, 2x CAT6 Cable Rolls (610m), 2x Ubiquiti UniFi AC-Pro APs, 1x 8-Port PoE Switch",
        scopeOfWork: "Complete perimeter surveillance coverage of equipment depot, main materials warehouse, and fuel discharge tanker pad; setup high-power wireless LAN for project engineering trailers.",
        commissioningNotes: "All 8 video channels recording in 1080p H.265+ at 25fps. Night vision coverage confirmed up to 30 meters. Remote mobile viewing enabled via secure VPN tunnel. Project manager and resident engineer signed handover.",
        signOffBy: "Eng. Hailemariam Tesfaye (Resident Project Manager)",
        ethiopianDate: formatEthiopianDate(new Date(Date.now() - 10 * 86400000)),
      },
    });
  }
}
