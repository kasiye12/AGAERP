/**
 * Deterministic Date Formatter
 * 
 * Prevents Next.js / React SSR hydration mismatch errors caused by
 * environment-dependent `toLocaleDateString()` calls between server (Node.js)
 * and client browsers.
 */

export function formatDeterministicDate(
  dateInput: string | number | Date | null | undefined,
  fallback = "-"
): string {
  if (!dateInput) return fallback;
  const d =
    typeof dateInput === "object" && dateInput instanceof Date
      ? dateInput
      : new Date(dateInput);
  if (isNaN(d.getTime())) return fallback;

  // Use UTC to ensure identical output between server (Node.js SSR) and client browser
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const year = d.getUTCFullYear();

  return `${day}/${month}/${year}`;
}

export function formatDeterministicDateTime(
  dateInput: string | number | Date | null | undefined,
  fallback = "-"
): string {
  if (!dateInput) return fallback;
  const d =
    typeof dateInput === "object" && dateInput instanceof Date
      ? dateInput
      : new Date(dateInput);
  if (isNaN(d.getTime())) return fallback;

  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const year = d.getUTCFullYear();
  const hours = String(d.getUTCHours()).padStart(2, "0");
  const minutes = String(d.getUTCMinutes()).padStart(2, "0");

  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function formatDeterministicTime(
  dateInput: string | number | Date | null | undefined,
  fallback = "-"
): string {
  if (!dateInput) return fallback;
  const d =
    typeof dateInput === "object" && dateInput instanceof Date
      ? dateInput
      : new Date(dateInput);
  if (isNaN(d.getTime())) return fallback;

  const hours = String(d.getUTCHours()).padStart(2, "0");
  const minutes = String(d.getUTCMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

export {
  formatEthiopianDate,
  formatEthiopianDateTime,
  formatBilingualDateTime,
  gregorianToEthiopian,
  ethiopianToGregorian,
  getEthiopianTime,
  toGeezNumeral,
} from "./ethiopianCalendar";
