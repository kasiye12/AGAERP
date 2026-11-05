/**
 * Ethiopian Calendar (ዓመተ ምሕረት / Geez Calendar) & Ethiopian Time Utility
 * 
 * Provides:
 * 1. Bidirectional conversion between Gregorian Calendar (GC) and Ethiopian Calendar (EC)
 *    using mathematically exact astronomical Julian Day Number (JDN) algorithms.
 * 2. Cultural & statutory Ethiopian Time calculation (12-hour sunrise cycle: ጠዋት, ከሰዓት, ምሽት, ሌሊት).
 * 3. Bilingual formatting for official Ethiopian government & construction documents, payroll, and payslips.
 * 4. Geez numeral conversion (፩, ፪, ፫ ... ፳፻፲፱).
 * 5. Official Ethiopian statutory public holidays reference matrix.
 */

export interface EthiopianDate {
  year: number;  // Ethiopian Year (e.g. 2019 ዓ.ም)
  month: number; // 1 to 13 (1 = መስከረም / Meskerem, 13 = ጳጉሜን / Pagume)
  day: number;   // 1 to 30 (or 1 to 5/6 for Pagume)
}

export interface EthiopianTime {
  hour: number;          // 1 to 12
  minute: number;        // 0 to 59
  second: number;        // 0 to 59
  periodAm: string;      // "ከጠዋቱ" | "ከሰዓት" | "ከምሽቱ" | "ከሌሊቱ"
  periodEn: string;      // "Morning" | "Afternoon" | "Evening" | "Night"
  formattedAm: string;   // e.g. "ከሰዓት 9:39:15 ሰዓት"
  formattedEn: string;   // e.g. "9:39:15 EC (Afternoon)"
  gregorianTimeStr: string; // e.g. "15:39:15 EAT"
}

export interface EthiopianHoliday {
  nameAm: string;
  nameEn: string;
  ethMonth: number;
  ethDay: number;
  type: "NATIONAL" | "ORTHODOX" | "ISLAMIC" | "CIVIC";
  isPublicHoliday: boolean;
}

export interface BilingualPeriod {
  ethiopianMonthAmharic: string;
  ethiopianMonthEnglish: string;
  ethiopianYear: number;
  fullBilingual: string;
}

export interface EthiopianMonthInfo {
  id: number;
  nameAm: string;
  nameEn: string;
  geezNumeral: string;
  gregStart: string;
  days: number;
}

export const ETHIOPIAN_MONTHS: EthiopianMonthInfo[] = [
  { id: 1, nameAm: "መስከረም", nameEn: "Meskerem", geezNumeral: "፩", gregStart: "Sep 11", days: 30 },
  { id: 2, nameAm: "ጥቅምት", nameEn: "Tikimt", geezNumeral: "፪", gregStart: "Oct 11", days: 30 },
  { id: 3, nameAm: "ኅዳር", nameEn: "Hidar", geezNumeral: "፫", gregStart: "Nov 10", days: 30 },
  { id: 4, nameAm: "ታኅሣሥ", nameEn: "Tahsas", geezNumeral: "፬", gregStart: "Dec 10", days: 30 },
  { id: 5, nameAm: "ጥር", nameEn: "Tir", geezNumeral: "፭", gregStart: "Jan 9", days: 30 },
  { id: 6, nameAm: "የካቲት", nameEn: "Yekatit", geezNumeral: "፮", gregStart: "Feb 8", days: 30 },
  { id: 7, nameAm: "መጋቢት", nameEn: "Megabit", geezNumeral: "፯", gregStart: "Mar 10", days: 30 },
  { id: 8, nameAm: "ሚያዝያ", nameEn: "Miazia", geezNumeral: "፰", gregStart: "Apr 9", days: 30 },
  { id: 9, nameAm: "ግንቦት", nameEn: "Ginbot", geezNumeral: "፱", gregStart: "May 9", days: 30 },
  { id: 10, nameAm: "ሰኔ", nameEn: "Sene", geezNumeral: "፲", gregStart: "Jun 8", days: 30 },
  { id: 11, nameAm: "ሐምሌ", nameEn: "Hamle", geezNumeral: "፲፩", gregStart: "Jul 8", days: 30 },
  { id: 12, nameAm: "ነሐሴ", nameEn: "Nehase", geezNumeral: "፲፪", gregStart: "Aug 7", days: 30 },
  { id: 13, nameAm: "ጳጉሜን", nameEn: "Pagume", geezNumeral: "፲፫", gregStart: "Sep 6", days: 5 }, // 6 in leap years
];

export interface EthiopianPayrollMonth {
  id: number;
  nameAm: string;
  nameEn: string;
  label: string;
  shortLabel: string;
}

export const ETHIOPIAN_PAYROLL_MONTHS: EthiopianPayrollMonth[] = [
  { id: 1, nameAm: "መስከረም", nameEn: "Meskerem", label: "መስከረም (Meskerem) - ወር 1", shortLabel: "መስከረም (Meskerem)" },
  { id: 2, nameAm: "ጥቅምት", nameEn: "Tikimt", label: "ጥቅምት (Tikimt) - ወር 2", shortLabel: "ጥቅምት (Tikimt)" },
  { id: 3, nameAm: "ኅዳር", nameEn: "Hidar", label: "ኅዳር (Hidar) - ወር 3", shortLabel: "ኅዳር (Hidar)" },
  { id: 4, nameAm: "ታኅሣሥ", nameEn: "Tahsas", label: "ታኅሣሥ (Tahsas) - ወር 4", shortLabel: "ታኅሣሥ (Tahsas)" },
  { id: 5, nameAm: "ጥር", nameEn: "Tir", label: "ጥር (Tir) - ወር 5", shortLabel: "ጥር (Tir)" },
  { id: 6, nameAm: "የካቲት", nameEn: "Yekatit", label: "የካቲት (Yekatit) - ወር 6", shortLabel: "የካቲት (Yekatit)" },
  { id: 7, nameAm: "መጋቢት", nameEn: "Megabit", label: "መጋቢት (Megabit) - ወር 7", shortLabel: "መጋቢት (Megabit)" },
  { id: 8, nameAm: "ሚያዝያ", nameEn: "Miazia", label: "ሚያዝያ (Miazia) - ወር 8", shortLabel: "ሚያዝያ (Miazia)" },
  { id: 9, nameAm: "ግንቦት", nameEn: "Ginbot", label: "ግንቦት (Ginbot) - ወር 9", shortLabel: "ግንቦት (Ginbot)" },
  { id: 10, nameAm: "ሰኔ", nameEn: "Sene", label: "ሰኔ (Sene) - ወር 10", shortLabel: "ሰኔ (Sene)" },
  { id: 11, nameAm: "ሐምሌ", nameEn: "Hamle", label: "ሐምሌ (Hamle) - ወር 11", shortLabel: "ሐምሌ (Hamle)" },
  { id: 12, nameAm: "ነሐሴ", nameEn: "Nehase", label: "ነሐሴ (Nehase) - ወር 12", shortLabel: "ነሐሴ (Nehase)" },
  { id: 13, nameAm: "ጳጉሜን", nameEn: "Pagume", label: "ጳጉሜን (Pagume - 13ኛው ወር / Bonus)", shortLabel: "ጳጉሜን (Pagume)" },
];

export interface EthiopianPayrollYear {
  year: number;
  label: string;
}

export const ETHIOPIAN_PAYROLL_YEARS: EthiopianPayrollYear[] = [
  { year: 2016, label: "2016 ዓ.ም (2023/24 GC)" },
  { year: 2017, label: "2017 ዓ.ም (2024/25 GC)" },
  { year: 2018, label: "2018 ዓ.ም (2025/26 GC)" },
  { year: 2019, label: "2019 ዓ.ም (2026/27 GC) - Current" },
  { year: 2020, label: "2020 ዓ.ም (2027/28 GC)" },
  { year: 2021, label: "2021 ዓ.ም (2028/29 GC)" },
  { year: 2022, label: "2022 ዓ.ም (2029/30 GC)" },
];

export function getEthiopianPayrollMonthName(month: number): string {
  const m = ETHIOPIAN_PAYROLL_MONTHS.find((item) => item.id === month);
  return m ? `${m.nameAm} (${m.nameEn})` : `ወር ${month}`;
}

export const ETHIOPIAN_WEEKDAYS = [
  { id: 0, nameAm: "እሑድ", nameEn: "Sunday", shortAm: "እሑድ" },
  { id: 1, nameAm: "ሰኞ", nameEn: "Monday", shortAm: "ሰኞ" },
  { id: 2, nameAm: "ማክሰኞ", nameEn: "Tuesday", shortAm: "ማክሰ" },
  { id: 3, nameAm: "ረቡዕ", nameEn: "Wednesday", shortAm: "ረቡዕ" },
  { id: 4, nameAm: "ሐሙስ", nameEn: "Thursday", shortAm: "ሐሙስ" },
  { id: 5, nameAm: "ዓርብ", nameEn: "Friday", shortAm: "ዓርብ" },
  { id: 6, nameAm: "ቅዳሜ", nameEn: "Saturday", shortAm: "ቅዳሜ" },
];

/**
 * Statutory Ethiopian Public Holidays
 */
export const STATUTORY_ETHIOPIAN_HOLIDAYS: EthiopianHoliday[] = [
  { nameAm: "እንቁጣጣሽ (አዲስ ዓመት)", nameEn: "Enkutatash (Ethiopian New Year)", ethMonth: 1, ethDay: 1, type: "NATIONAL", isPublicHoliday: true },
  { nameAm: "መስቀል (የመስቀል ደመራ በዓል)", nameEn: "Meskel (Finding of True Cross)", ethMonth: 1, ethDay: 17, type: "ORTHODOX", isPublicHoliday: true },
  { nameAm: "ገና (የጌታችን ልደት)", nameEn: "Genna (Ethiopian Christmas)", ethMonth: 4, ethDay: 28, type: "ORTHODOX", isPublicHoliday: true },
  { nameAm: "ጥምቀት (ከተራና ጥምቀት)", nameEn: "Timkat (Epiphany)", ethMonth: 5, ethDay: 11, type: "ORTHODOX", isPublicHoliday: true },
  { nameAm: "የአድዋ ድል በዓል", nameEn: "Adwa Victory Day", ethMonth: 6, ethDay: 23, type: "CIVIC", isPublicHoliday: true },
  { nameAm: "ዓለም አቀፍ የሠራተኞች ቀን", nameEn: "International Labour Day", ethMonth: 8, ethDay: 23, type: "CIVIC", isPublicHoliday: true },
  { nameAm: "የአርበኞች የነፃነት ድል ቀን", nameEn: "Patriots' Victory Day", ethMonth: 8, ethDay: 27, type: "CIVIC", isPublicHoliday: true },
  { nameAm: "ግንቦት 20 (የደርግ ውድቀት)", nameEn: "Ginbot 20 (Downfall of Derg)", ethMonth: 9, ethDay: 20, type: "CIVIC", isPublicHoliday: true },
];

/**
 * Checks if an Ethiopian year is a leap year (ጳጉሜን has 6 days)
 * Leap year occurs when year % 4 === 3 (e.g. 2011, 2015, 2019, 2023 E.C.)
 */
export function isEthiopianLeapYear(year: number): boolean {
  return year % 4 === 3;
}

/**
 * Returns the number of days in an Ethiopian month
 */
export function getDaysInEthiopianMonth(year: number, month: number): number {
  if (month >= 1 && month <= 12) return 30;
  if (month === 13) return isEthiopianLeapYear(year) ? 6 : 5;
  return 30;
}

/**
 * Converts a Gregorian Date to an Ethiopian Calendar date using astronomical JDN
 */
export function gregorianToEthiopian(date: Date): EthiopianDate {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1; // 1-12
  const day = date.getUTCDate();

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
 * Converts an Ethiopian date to Julian Day Number (JDN)
 */
export function ethiopianToJdn(year: number, month: number, day: number): number {
  return 1723856 + 365 * year + Math.floor(year / 4) + 30 * (month - 1) + day - 1;
}

/**
 * Converts Julian Day Number to Gregorian Date
 */
export function jdnToGregorian(jdn: number): Date {
  const l = jdn + 68569;
  const n = Math.floor((4 * l) / 146097);
  const l2 = l - Math.floor((146097 * n + 3) / 4);
  const i = Math.floor((4000 * (l2 + 1)) / 1461001);
  const l3 = l2 - Math.floor((1461 * i) / 4) + 31;
  const j = Math.floor((80 * l3) / 2447);
  const d = l3 - Math.floor((2447 * j) / 80);
  const l4 = Math.floor(j / 11);
  const m = j + 2 - 12 * l4;
  const y = 100 * (n - 49) + i + l4;
  return new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
}

/**
 * Converts an Ethiopian Date (EC) back to a Gregorian Date (GC)
 */
export function ethiopianToGregorian(etDate: EthiopianDate): Date {
  const jdn = ethiopianToJdn(etDate.year, etDate.month, etDate.day);
  return jdnToGregorian(jdn);
}

/**
 * Calculates cultural and statutory Ethiopian Time from a Gregorian Date.
 * In Ethiopia, standard time runs on East Africa Time (EAT, UTC+3) and the day starts at sunrise (approx 6:00 AM GC).
 * 
 * Formula:
 * Ethiopian hour = ((GC hour + 6) % 12) || 12
 * 
 * Periods:
 * 06:00 - 11:59 GC: ጠዋት (Morning)
 * 12:00 - 17:59 GC: ከሰዓት / ቀን (Afternoon)
 * 18:00 - 23:59 GC: ምሽት (Evening)
 * 00:00 - 05:59 GC: ሌሊት (Night)
 */
export function getEthiopianTime(dateInput: Date = new Date()): EthiopianTime {
  // Normalize to East Africa Time (UTC+3)
  const eatMs = dateInput.getTime() + (3 * 3600 * 1000);
  const eatDate = new Date(eatMs);

  const gcHours = eatDate.getUTCHours();
  const gcMinutes = eatDate.getUTCMinutes();
  const gcSeconds = eatDate.getUTCSeconds();

  const etHour = ((gcHours + 6) % 12) || 12;

  let periodAm = "ከጠዋቱ";
  let periodEn = "Morning";

  if (gcHours >= 6 && gcHours < 12) {
    periodAm = "ከጠዋቱ";
    periodEn = "Morning";
  } else if (gcHours >= 12 && gcHours < 18) {
    periodAm = "ከሰዓት";
    periodEn = "Afternoon";
  } else if (gcHours >= 18 && gcHours < 24) {
    periodAm = "ከምሽቱ";
    periodEn = "Evening";
  } else {
    periodAm = "ከሌሊቱ";
    periodEn = "Night";
  }

  const minStr = String(gcMinutes).padStart(2, "0");
  const secStr = String(gcSeconds).padStart(2, "0");
  const gcHourStr = String(gcHours).padStart(2, "0");

  return {
    hour: etHour,
    minute: gcMinutes,
    second: gcSeconds,
    periodAm,
    periodEn,
    formattedAm: `${periodAm} ${etHour}:${minStr}:${secStr} ሰዓት`,
    formattedEn: `${etHour}:${minStr}:${secStr} (${periodEn})`,
    gregorianTimeStr: `${gcHourStr}:${minStr}:${secStr} EAT`,
  };
}

/**
 * Returns formatted Ethiopian Date string
 * Examples:
 * - "long": "መስከረም 18 ቀን 2019 ዓ.ም"
 * - "short": "18/01/2019 ዓ.ም"
 * - "bilingual": "መስከረም 18, 2019 ዓ.ም (28/09/2026 GC)"
 * - "english": "Meskerem 18, 2019 E.C."
 */
export function formatEthiopianDate(
  dateInput: Date | string | number = new Date(),
  format: "long" | "short" | "bilingual" | "english" = "long"
): string {
  const d = typeof dateInput === "object" && dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "-";

  // Shift to East Africa Time (UTC+3) for date boundary calculation
  const eatMs = d.getTime() + (3 * 3600 * 1000);
  const eatDate = new Date(eatMs);
  const et = gregorianToEthiopian(eatDate);
  const monthInfo = ETHIOPIAN_MONTHS[et.month - 1] || ETHIOPIAN_MONTHS[0];

  if (format === "short") {
    const dStr = String(et.day).padStart(2, "0");
    const mStr = String(et.month).padStart(2, "0");
    return `${dStr}/${mStr}/${et.year} ዓ.ም`;
  }

  if (format === "english") {
    return `${monthInfo.nameEn} ${et.day}, ${et.year} E.C.`;
  }

  if (format === "bilingual") {
    const gcDay = String(eatDate.getUTCDate()).padStart(2, "0");
    const gcMonth = String(eatDate.getUTCMonth() + 1).padStart(2, "0");
    const gcYear = eatDate.getUTCFullYear();
    return `${monthInfo.nameAm} ${et.day}, ${et.year} ዓ.ም (${gcDay}/${gcMonth}/${gcYear} GC)`;
  }

  return `${monthInfo.nameAm} ${et.day} ቀን ${et.year} ዓ.ም`;
}

/**
 * Returns formatted Ethiopian Date and Time string
 * Example: "መስከረም 18, 2019 ዓ.ም • ከሰዓት 9:39 ሰዓት"
 */
export function formatEthiopianDateTime(dateInput: Date | string | number = new Date()): string {
  const d = typeof dateInput === "object" && dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "-";

  const dateStr = formatEthiopianDate(d, "long");
  const timeInfo = getEthiopianTime(d);
  const minStr = String(timeInfo.minute).padStart(2, "0");
  return `${dateStr} • ${timeInfo.periodAm} ${timeInfo.hour}:${minStr} ሰዓት`;
}

/**
 * Returns formatted Bilingual Date and Time string
 * Example: "መስከረም 18, 2019 ዓ.ም 9:39 ሰዓት / 28/09/2026 15:39 EAT"
 */
export function formatBilingualDateTime(dateInput: Date | string | number = new Date()): string {
  const d = typeof dateInput === "object" && dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return "-";

  const dateStr = formatEthiopianDate(d, "long");
  const timeInfo = getEthiopianTime(d);
  const minStr = String(timeInfo.minute).padStart(2, "0");

  const eatMs = d.getTime() + (3 * 3600 * 1000);
  const eatDate = new Date(eatMs);
  const gcDay = String(eatDate.getUTCDate()).padStart(2, "0");
  const gcMonth = String(eatDate.getUTCMonth() + 1).padStart(2, "0");
  const gcYear = eatDate.getUTCFullYear();
  const gcHour = String(eatDate.getUTCHours()).padStart(2, "0");

  return `${dateStr} ${timeInfo.periodAm} ${timeInfo.hour}:${minStr} ሰዓት (${gcDay}/${gcMonth}/${gcYear} ${gcHour}:${minStr} EAT)`;
}

/**
 * Converts a positive number to classical Geez / Ethiopic Numerals (፩, ፪, ፫ ... ፳፻፲፱)
 */
export function toGeezNumeral(num: number): string {
  if (num <= 0 || !Number.isInteger(num)) return String(num);
  const ones = ["", "፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱"];
  const tens = ["", "፲", "፳", "፴", "፵", "፶", "፷", "፸", "፹", "፺"];

  function formatUnderHundred(n: number): string {
    const t = Math.floor(n / 10);
    const o = n % 10;
    return (tens[t] || "") + (ones[o] || "");
  }

  if (num < 100) {
    return formatUnderHundred(num);
  }
  if (num < 10000) {
    const hundreds = Math.floor(num / 100);
    const rem = num % 100;
    const hPrefix = hundreds === 1 ? "፻" : formatUnderHundred(hundreds) + "፻";
    const remPart = rem > 0 ? formatUnderHundred(rem) : "";
    return hPrefix + remPart;
  }
  return String(num);
}

/**
 * Parses user input strings into an EthiopianDate
 * Supports:
 * - "2019-01-18" or "2019/01/18" (YYYY-MM-DD)
 * - "18/01/2019" or "18-01-2019" (DD/MM/YYYY)
 * - "መስከረም 18 2019"
 */
export function parseEthiopianDate(input: string): EthiopianDate | null {
  if (!input) return null;
  const trimmed = input.trim();

  // Try matching Amharic month name
  for (const m of ETHIOPIAN_MONTHS) {
    if (trimmed.includes(m.nameAm) || trimmed.toLowerCase().includes(m.nameEn.toLowerCase())) {
      const numbers = trimmed.match(/\d+/g);
      if (numbers && numbers.length >= 2) {
        const day = parseInt(numbers[0], 10);
        const year = parseInt(numbers[1], 10);
        if (day >= 1 && day <= 30 && year >= 1900 && year <= 2200) {
          return { year, month: m.id, day };
        }
      }
    }
  }

  // Try DD/MM/YYYY or YYYY-MM-DD
  const parts = trimmed.split(/[-/.]/).map((p) => parseInt(p, 10));
  if (parts.length === 3 && !parts.some(isNaN)) {
    // If first part is 4-digit year: YYYY/MM/DD
    if (parts[0] > 1000) {
      const [year, month, day] = parts;
      if (month >= 1 && month <= 13 && day >= 1 && day <= 30) {
        return { year, month, day };
      }
    } else {
      // DD/MM/YYYY
      const [day, month, year] = parts;
      if (month >= 1 && month <= 13 && day >= 1 && day <= 30) {
        return { year, month, day };
      }
    }
  }

  return null;
}

/**
 * Formats a month and year into standard bilingual Ethiopian payroll period
 * Supports both direct Ethiopian Calendar (month 1-13, year 2010-2035 ዓ.ም)
 * and legacy Gregorian fallback.
 */
export function formatBilingualPayrollPeriod(month: number, year: number): BilingualPeriod {
  // Check if year is Ethiopian (typically 2010 - 2035 ዓ.ም)
  const isEthYear = year >= 2010 && year <= 2035;
  const ethMonthIndex = Math.min(Math.max(1, month), 13);
  const monthInfo = ETHIOPIAN_MONTHS[ethMonthIndex - 1];

  if (isEthYear) {
    return {
      ethiopianMonthAmharic: monthInfo.nameAm,
      ethiopianMonthEnglish: monthInfo.nameEn,
      ethiopianYear: year,
      fullBilingual: `${monthInfo.nameAm} (${monthInfo.nameEn}) ${year} ዓ.ም`,
    };
  }

  // Legacy fallback if year > 2035
  if (month === 13) {
    const pagumeInfo = ETHIOPIAN_MONTHS[12];
    const ethYear = year - 8;
    return {
      ethiopianMonthAmharic: pagumeInfo.nameAm,
      ethiopianMonthEnglish: pagumeInfo.nameEn,
      ethiopianYear: ethYear,
      fullBilingual: `${pagumeInfo.nameAm} (13ኛው ወር) ${ethYear} ዓ.ም`,
    };
  }

  const midMonthDate = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0));
  const et = gregorianToEthiopian(midMonthDate);
  const resolved = ETHIOPIAN_MONTHS[et.month - 1] || ETHIOPIAN_MONTHS[0];

  return {
    ethiopianMonthAmharic: resolved.nameAm,
    ethiopianMonthEnglish: resolved.nameEn,
    ethiopianYear: et.year,
    fullBilingual: `${resolved.nameAm} (${resolved.nameEn}) ${et.year} ዓ.ም`,
  };
}
