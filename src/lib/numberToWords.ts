/**
 * Converts a numeric amount to English words for financial certificates and vouchers.
 * E.g., 230972.50 -> "Two Hundred Thirty Thousand Nine Hundred Seventy-Two Birr and 50/100 Only"
 */

const ONES = [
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

const TENS = [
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

function convertBelowThousand(n: number): string {
  let str = "";
  if (n >= 100) {
    str += ONES[Math.floor(n / 100)] + " Hundred ";
    n %= 100;
  }
  if (n >= 20) {
    str += TENS[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + ONES[n % 10] : "") + " ";
  } else if (n > 0) {
    str += ONES[n] + " ";
  }
  return str.trim();
}

export function amountToBirrWords(amount: number | string): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num) || num === 0) return "Zero Birr and 00/100 Only";

  const absolute = Math.abs(num);
  const integerPart = Math.floor(absolute);
  const cents = Math.round((absolute - integerPart) * 100);

  if (integerPart === 0) {
    return `Zero Birr and ${String(cents).padStart(2, "0")}/100 Only`;
  }

  const billions = Math.floor(integerPart / 1000000000);
  const millions = Math.floor((integerPart % 1000000000) / 1000000);
  const thousands = Math.floor((integerPart % 1000000) / 1000);
  const remainder = integerPart % 1000;

  let words = "";

  if (billions > 0) {
    words += convertBelowThousand(billions) + " Billion ";
  }
  if (millions > 0) {
    words += convertBelowThousand(millions) + " Million ";
  }
  if (thousands > 0) {
    words += convertBelowThousand(thousands) + " Thousand ";
  }
  if (remainder > 0) {
    words += convertBelowThousand(remainder) + " ";
  }

  words = words.trim();
  const centsStr = String(cents).padStart(2, "0");

  return `${words} Birr and ${centsStr}/100 Only`;
}
