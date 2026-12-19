import ExcelJS from "exceljs";

export function normalizeExcelHeader(raw: string): string {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function formatCellValue(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return "";
  if (val instanceof Date) {
    return val.toISOString().split("T")[0];
  }
  if (typeof val === "object") {
    if ("text" in val && val.text !== undefined) return String(val.text);
    if ("result" in val && val.result !== undefined) {
      if (val.result instanceof Date) return val.result.toISOString().split("T")[0];
      return String(val.result);
    }
    if ("richText" in val && Array.isArray(val.richText)) {
      return val.richText.map((rt) => rt.text).join("");
    }
  }
  return String(val).trim();
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(current.trim());
      current = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(current.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      current = "";
    } else {
      current += ch;
    }
  }
  row.push(current.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export async function parseExcelOrCsvRows(
  file: File
): Promise<{ rowNumber: number; data: Record<string, string> }[]> {
  const matrix: string[][] = [];
  if (file.name.toLowerCase().endsWith(".csv")) {
    const text = await file.text();
    matrix.push(...parseCsvLines(text));
  } else {
    const buf = await file.arrayBuffer();
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf);
    const ws = wb.worksheets[0];
    if (!ws) {
      throw new Error("No worksheet found inside this Excel file.");
    }
    ws.eachRow({ includeEmpty: false }, (row) => {
      const vals: string[] = [];
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        vals[colNumber - 1] = formatCellValue(cell.value);
      });
      matrix.push(vals);
    });
  }

  if (matrix.length < 2) {
    throw new Error("Spreadsheet must contain a header row and at least one data row.");
  }

  const headers = matrix[0].map(normalizeExcelHeader);
  const rows: { rowNumber: number; data: Record<string, string> }[] = [];
  for (let i = 1; i < matrix.length; i++) {
    const cells = matrix[i];
    if (!cells || cells.every((c) => !String(c || "").trim())) continue;
    const map: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      if (headers[c]) map[headers[c]] = String(cells[c] || "").trim();
    }
    rows.push({ rowNumber: i + 1, data: map });
  }
  return rows;
}
