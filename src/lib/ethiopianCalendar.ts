/**
 * Ethiopian Calendar (ዓመተ ምሕረት / Geez Calendar) Utility
 * 
 * Provides bidirectional conversion between Gregorian Calendar (GC)
 * and Ethiopian Calendar (EC), month names in Amharic and English,
 * and standard payroll date formatting.
 */

export interface EthiopianDate {
  year: number;
  month: number; // 1 to 13 (1 = Meskerem, 13 = Pagume)
  day: number;   // 1 to 30 (or 1 to 5/6 for Pagume)
}

export const ETHIOPIAN_MONTHS = [
  { id: 1, nameAm: "መስከረም", nameEn: "Meskerem", gregStart: "Sep 11", days: 30 },
  { id: 2, nameAm: "ጥቅምት", nameEn: "Tikimt", gregStart: "Oct 11", days: 30 },
  { id: 3, nameAm: "ኅዳር", nameEn: "Hidar", gregStart: "Nov 10", days: 30 },
  { id: 4, nameAm: "ታኅሣሥ", nameEn: "Tahsas", gregStart: "Dec 10", days: 30 },
  { id: 5, nameAm: "ጥር", nameEn: "Tir", gregStart: "Jan 9", days: 30 },
  { id: 6, nameAm: "የካቲት", nameEn: "Yekatit", gregStart: "Feb 8", days: 30 },
  { id: 7, nameAm: "መጋቢት", nameEn: "Megabit", gregStart: "Mar 10", days: 30 },
  { id: 8, nameAm: "ሚያዝያ", nameEn: "Miazia", gregStart: "Apr 9", days: 30 },
  { id: 9, nameAm: "ግንቦት", nameEn: "Ginbot", gregStart: "May 9", days: 30 },
  { id: 10, nameAm: "ሰኔ", nameEn: "Sene", gregStart: "Jun 8", days: 30 },
  { id: 11, nameAm: "ሐምሌ", nameEn: "Hamle", gregStart: "Jul 8", days: 30 },
  { id: 12, nameAm: "ነሐሴ", nameEn: "Nehase", gregStart: "Aug 7", days: 30 },
  { id: 13, nameAm: "ጳጉሜን", nameEn: "Pagume", gregStart: "Sep 6", days: 5 }, // 6 in leap years
];

/**
 * Converts a Gregorian Date to an Ethiopian Calendar date using the astronomical JDN algorithm
 */
export function gregorianToEthiopian(date: Date): EthiopianDate {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate();

  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const jdn =
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045;

  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const eyear = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
  const emonth = Math.floor(n / 30) + 1;
  const eday = (n % 30) + 1;

  return {
    year: eyear,
    month: emonth,
    day: eday,
  };
}

/**
 * Returns formatted Ethiopian Date string
 * Example: "መስከረም 18 ቀን 2019 ዓ.ም"
 */
export function formatEthiopianDate(date: Date = new Date()): string {
  const et = gregorianToEthiopian(date);
  const monthInfo = ETHIOPIAN_MONTHS[et.month - 1] || ETHIOPIAN_MONTHS[0];
  return `${monthInfo.nameAm} ${et.day} ቀን ${et.year} ዓ.ም`;
}

/**
 * Formats a Gregorian month and year into standard bilingual Ethiopian & Gregorian payroll period
 * Example for May 2023:
 * "ግንቦት 2015 ዓ.ም (MAY, 2023)"
 */
export function formatBilingualPayrollPeriod(gregorianMonth: number, gregorianYear: number): {
  ethiopianMonthAmharic: string;
  ethiopianMonthEnglish: string;
  ethiopianYear: number;
  fullBilingual: string;
} {
  // Use mid-month date (15th) to get the dominant Ethiopian month for that payroll cycle
  const midMonthDate = new Date(gregorianYear, gregorianMonth - 1, 15);
  const et = gregorianToEthiopian(midMonthDate);
  const monthInfo = ETHIOPIAN_MONTHS[et.month - 1] || ETHIOPIAN_MONTHS[0];

  const GREG_MONTH_NAMES = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];
  const gregName = GREG_MONTH_NAMES[gregorianMonth - 1] || "";

  return {
    ethiopianMonthAmharic: monthInfo.nameAm,
    ethiopianMonthEnglish: monthInfo.nameEn,
    ethiopianYear: et.year,
    fullBilingual: `${monthInfo.nameAm} ${et.year} ዓ.ም / ${gregName} ${gregorianYear}`,
  };
}
