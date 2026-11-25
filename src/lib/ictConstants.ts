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
