import { formatEthiopianDate } from "@/lib/ethiopianCalendar";

export interface CannibalizedPartItem {
  itemNo?: number;
  description: string;
  partNumber?: string;
  unit?: string;
  qty: number;
  mrNo?: string;
  mrDate?: string;
  estPrice?: number;
  unitPrice?: number;
  estDeliveryTime?: string;
  supplier?: string;
  remark?: string;
}

/**
 * Safely parse a raw string or JSON representation of extracted spare parts.
 * Supports:
 * - JSON array of objects (full ISO specification)
 * - JSON array of strings
 * - Single JSON object
 * - Comma-separated or line-separated plain text
 */
export function parsePartsList(rawJson: string | null | undefined): CannibalizedPartItem[] {
  if (!rawJson) return [];
  const trimmed = rawJson.trim();
  if (!trimmed) return [];

  // 1. Try parsing as JSON
  try {
    const parsed = JSON.parse(trimmed);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => item !== null && item !== undefined)
        .map((item, idx) => {
          if (typeof item === "string") {
            return {
              itemNo: idx + 1,
              description: item.trim(),
              unit: "PCS",
              qty: 1,
            };
          }
          if (typeof item === "object") {
            const qtyNum = Number(item.qty);
            const priceNum = Number(item.estPrice ?? item.unitPrice);
            return {
              itemNo: item.itemNo ? Number(item.itemNo) : idx + 1,
              description: String(item.description || item.name || item.partName || "Component").trim(),
              partNumber: item.partNumber ? String(item.partNumber).trim() : undefined,
              unit: item.unit ? String(item.unit).trim().toUpperCase() : "PCS",
              qty: !isNaN(qtyNum) && qtyNum > 0 ? qtyNum : 1,
              mrNo: item.mrNo ? String(item.mrNo).trim() : undefined,
              mrDate: item.mrDate ? String(item.mrDate).trim() : undefined,
              estPrice: !isNaN(priceNum) && priceNum > 0 ? priceNum : undefined,
              unitPrice: !isNaN(priceNum) && priceNum > 0 ? priceNum : undefined,
              estDeliveryTime: item.estDeliveryTime ? String(item.estDeliveryTime).trim() : undefined,
              supplier: item.supplier ? String(item.supplier).trim() : undefined,
              remark: item.remark ? String(item.remark).trim() : undefined,
            };
          }
          return {
            itemNo: idx + 1,
            description: String(item),
            unit: "PCS",
            qty: 1,
          };
        });
    } else if (typeof parsed === "object" && parsed !== null) {
      const qtyNum = Number(parsed.qty);
      const priceNum = Number(parsed.estPrice ?? parsed.unitPrice);
      return [
        {
          itemNo: parsed.itemNo ? Number(parsed.itemNo) : 1,
          description: String(parsed.description || parsed.name || parsed.partName || "Component").trim(),
          partNumber: parsed.partNumber ? String(parsed.partNumber).trim() : undefined,
          unit: parsed.unit ? String(parsed.unit).trim().toUpperCase() : "PCS",
          qty: !isNaN(qtyNum) && qtyNum > 0 ? qtyNum : 1,
          mrNo: parsed.mrNo ? String(parsed.mrNo).trim() : undefined,
          mrDate: parsed.mrDate ? String(parsed.mrDate).trim() : undefined,
          estPrice: !isNaN(priceNum) && priceNum > 0 ? priceNum : undefined,
          unitPrice: !isNaN(priceNum) && priceNum > 0 ? priceNum : undefined,
          estDeliveryTime: parsed.estDeliveryTime ? String(parsed.estDeliveryTime).trim() : undefined,
          supplier: parsed.supplier ? String(parsed.supplier).trim() : undefined,
          remark: parsed.remark ? String(parsed.remark).trim() : undefined,
        },
      ];
    }
  } catch {
    // Do not leak malformed JSON strings as plain text items
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      return [];
    }
    // 2. Fallback: Parse as comma- or newline-separated plain text
    return trimmed
      .split(/[\r\n,;]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .map((desc, idx) => ({
        itemNo: idx + 1,
        description: desc,
        unit: "PCS",
        qty: 1,
      }));
  }

  return [];
}

/**
 * Format a concise single-line or comma-separated summary of extracted parts
 * for compact tables, registers, and print banners.
 */
export function formatPartsListSummary(rawJson: string | null | undefined): string {
  const parts = parsePartsList(rawJson);
  if (parts.length === 0) {
    const trimmed = (rawJson || "").trim();
    if (!trimmed || trimmed.startsWith("[") || trimmed.startsWith("{")) return "-";
    return trimmed;
  }
  return parts
    .map((p) => {
      const segs = [p.description];
      if (p.qty && p.qty > 1) {
        segs.push(`(${p.qty} ${p.unit || "PCS"})`);
      }
      if (p.partNumber) {
        segs.push(`[${p.partNumber}]`);
      }
      return segs.join(" ");
    })
    .join(", ");
}

/**
 * Compute the total quantity across all extracted parts
 */
export function computeTotalPartsQty(parts: CannibalizedPartItem[]): number {
  return parts.reduce((sum, p) => sum + (Number(p.qty) || 0), 0);
}

/**
 * Compute total estimated restitution/replenishment value in ETB
 */
export function computeTotalEstPrice(parts: CannibalizedPartItem[]): number {
  return parts.reduce(
    (sum, p) => sum + ((Number(p.estPrice ?? p.unitPrice) || 0) * (Number(p.qty) || 1)),
    0
  );
}

/**
 * Resolves a stored Ethiopian date string if it actually uses Ethiopian year (< 2022)
 * or falls back cleanly to converting the Gregorian date via gregorianToEthiopian.
 */
export function resolveValidEthiopianDate(
  rawEth: string | null | undefined,
  gcDate: Date | string | null | undefined
): string {
  if (rawEth) {
    const yrMatch = rawEth.match(/(\d{4})/);
    const yr = yrMatch ? parseInt(yrMatch[1], 10) : 0;
    if (yr > 1900 && yr < 2022) {
      return rawEth.includes("ዓ.ም") ? rawEth : `${rawEth} ዓ.ም`;
    }
  }
  if (gcDate) {
    const dt = new Date(gcDate);
    if (!isNaN(dt.getTime())) {
      return formatEthiopianDate(dt, "short");
    }
  }
  return "";
}
