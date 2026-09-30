/**
 * Amount in Words Utility for Ethiopian Financial & Store Documents
 * Supports English currency words ("... Birr and XX/100 Only")
 * and Amharic currency words ("... ብር ብቻ")
 */

const ONES_EN = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS_EN = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

const SCALES_EN = ["", "Thousand", "Million", "Billion", "Trillion"];

function convertThreeDigitsEn(num: number): string {
  let result = "";
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    result += ONES_EN[hundreds] + " Hundred";
    if (remainder > 0) {
      result += " ";
    }
  }

  if (remainder > 0) {
    if (remainder < 20) {
      result += ONES_EN[remainder];
    } else {
      const tens = Math.floor(remainder / 10);
      const units = remainder % 10;
      result += TENS_EN[tens];
      if (units > 0) {
        result += "-" + ONES_EN[units];
      }
    }
  }

  return result;
}

/**
 * Converts a numeric amount to English words formatted for Ethiopian currency (ETB / Birr)
 * Example: 1450250.75 -> "One Million Four Hundred Fifty Thousand Two Hundred Fifty Birr and 75/100 Only"
 */
export function formatAmountInWordsEn(amount: number): string {
  if (isNaN(amount) || amount === 0) {
    return "Zero Birr Only";
  }

  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  const integerPart = Math.floor(absAmount);
  const cents = Math.round((absAmount - integerPart) * 100);

  if (integerPart === 0 && cents > 0) {
    return `${isNegative ? "Minus " : ""}${cents}/100 Cents Only`;
  }

  let words = "";
  let scaleIndex = 0;
  let remaining = integerPart;

  const chunks: string[] = [];

  while (remaining > 0) {
    const chunk = remaining % 1000;
    if (chunk !== 0) {
      const chunkStr = convertThreeDigitsEn(chunk);
      const scaleStr = SCALES_EN[scaleIndex];
      chunks.unshift(scaleStr ? `${chunkStr} ${scaleStr}` : chunkStr);
    }
    remaining = Math.floor(remaining / 1000);
    scaleIndex++;
  }

  words = chunks.join(" ");

  if (isNegative) {
    words = "Minus " + words;
  }

  words += " Birr";

  if (cents > 0) {
    words += ` and ${String(cents).padStart(2, "0")}/100`;
  }

  words += " Only";

  return words;
}

// Amharic Number Words
const ONES_AM = [
  "",
  "አንድ",
  "ሁለት",
  "ሦስት",
  "አራት",
  "አምስት",
  "ስድስት",
  "ሰባት",
  "ስምንት",
  "ዘጠኝ",
  "አስር",
  "አስራ አንድ",
  "አስራ ሁለት",
  "አስራ ሦስት",
  "አስራ አራት",
  "አስራ አምስት",
  "አስራ ስድስት",
  "አስራ ሰባት",
  "አስራ ስምንት",
  "አስራ ዘጠኝ",
];

const TENS_AM = [
  "",
  "",
  "ሃያ",
  "ሠላሳ",
  "አርባ",
  "ሃምሳ",
  "ስድሳ",
  "ሰባ",
  "ሰማንያ",
  "ዘጠና",
];

function convertThreeDigitsAm(num: number): string {
  let result = "";
  const hundreds = Math.floor(num / 100);
  const remainder = num % 100;

  if (hundreds > 0) {
    if (hundreds === 1) {
      result += "አንድ መቶ";
    } else {
      result += ONES_AM[hundreds] + " መቶ";
    }
    if (remainder > 0) {
      result += " ";
    }
  }

  if (remainder > 0) {
    if (remainder < 20) {
      result += ONES_AM[remainder];
    } else {
      const tens = Math.floor(remainder / 10);
      const units = remainder % 10;
      result += TENS_AM[tens];
      if (units > 0) {
        result += " " + ONES_AM[units];
      }
    }
  }

  return result;
}

/**
 * Converts a numeric amount to Amharic words formatted for Ethiopian currency
 * Example: 1450 -> "አንድ ሺህ አራት መቶ ሃምሳ ብር ብቻ"
 */
export function formatAmountInWordsAm(amount: number): string {
  if (isNaN(amount) || amount === 0) {
    return "ዜሮ ብር ብቻ";
  }

  const absAmount = Math.abs(Math.floor(amount));
  if (absAmount === 0) return "ዜሮ ብር ብቻ";

  const billions = Math.floor(absAmount / 1_000_000_000);
  const millions = Math.floor((absAmount % 1_000_000_000) / 1_000_000);
  const thousands = Math.floor((absAmount % 1_000_000) / 1000);
  const remainder = absAmount % 1000;

  const parts: string[] = [];

  if (billions > 0) {
    parts.push(convertThreeDigitsAm(billions) + " ቢሊዮን");
  }
  if (millions > 0) {
    parts.push(convertThreeDigitsAm(millions) + " ሚሊዮን");
  }
  if (thousands > 0) {
    parts.push(convertThreeDigitsAm(thousands) + " ሺህ");
  }
  if (remainder > 0) {
    parts.push(convertThreeDigitsAm(remainder));
  }

  return parts.join(" ") + " ብር ብቻ";
}

export const formatBirrInWordsEn = formatAmountInWordsEn;
export const formatBirrInWordsAm = formatAmountInWordsAm;
