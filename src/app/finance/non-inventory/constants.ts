// 9 Dedicated Non-Inventory Payment Categories:
export const NON_INVENTORY_CATEGORIES = {
  WORK_ADVANCE: {
    code: "WORK_ADVANCE",
    nameEn: "Work Advance Payment",
    nameAm: "የስራ ማስኬጃ ቅድመ ክፍያ",
    description: "Operational cash advance to project engineers, site supervisors, and project managers for immediate site operations.",
  },
  TRANSPORTATION: {
    code: "TRANSPORTATION",
    nameEn: "Transportation Payment",
    nameAm: "የትራንስፖርትና ጭነት ክፍያ",
    description: "Freight haulage, equipment mobilization fares, vehicle dispatch, and taxi/transit expenses.",
  },
  FUEL_LUBRICANT: {
    code: "FUEL_LUBRICANT",
    nameEn: "Fuel and Lubricant Expenses",
    nameAm: "የነዳጅና ቅባት ወጪ",
    description: "Diesel fuel bulk purchases, petrol station coupons, engine lubricants, and hydraulic fluids.",
  },
  TRAVEL_ACCOMMODATION: {
    code: "TRAVEL_ACCOMMODATION",
    nameEn: "Accommodation and Travel Expenses",
    nameAm: "የአዳርና ጉዞ ወጪ",
    description: "Hotel lodging, camp accommodation, flight tickets, and transit mission housing.",
  },
  PER_DIEM: {
    code: "PER_DIEM",
    nameEn: "Per Diem Payment",
    nameAm: "የውሎ አበል ክፍያ",
    description: "Daily subsistence allowance for supervisory staff, engineers, and management field missions.",
  },
  OFFICE_ADMIN: {
    code: "OFFICE_ADMIN",
    nameEn: "Office and Administrative Expenses",
    nameAm: "የቢሮና አስተዳደራዊ ወጪ",
    description: "Stationery, printing, documentation, cleaning consumables, drinking water, and site office supplies.",
  },
  UTILITY: {
    code: "UTILITY",
    nameEn: "Utility Payments",
    nameAm: "የመገልገያ አገልግሎት ክፍያዎች",
    description: "Ethiopian Electric Utility (EEU/EEP), Ethio Telecom Internet/GSM, and Water & Sewerage Authority bills.",
  },
  MAINTENANCE_REPAIR: {
    code: "MAINTENANCE_REPAIR",
    nameEn: "Maintenance and Repair Expenses",
    nameAm: "የጥገናና እድሳት ወጪ",
    description: "Site camp facilities repair, generator servicing, electrical fixes, and non-capital tool maintenance.",
  },
  OTHER_OPERATIONAL: {
    code: "OTHER_OPERATIONAL",
    nameEn: "Other Operational Expenses",
    nameAm: "ሌሎች ልዩ ልዩ የስራ ማስኬጃ ወጪዎች",
    description: "Sundry municipal permits, community compensation, emergency site incidentals, and project levies.",
  },
} as const;
