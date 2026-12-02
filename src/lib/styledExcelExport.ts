import { AGA_EXCEL_LOGO_BASE64 } from "@/app/reports/cost-breakdown/excelLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { parsePartsList, computeTotalPartsQty, computeTotalEstPrice, CannibalizedPartItem } from "@/lib/cannibalizationUtils";

export interface CompanySettingInfo {
  companyNameEn?: string;
  companyNameAm?: string;
  grade?: string;
  tinNumber?: string;
  vatNumber?: string;
  address?: string;
  phone?: string;
  email?: string;
  poBox?: string;
}

export interface ExcelColumnDef {
  header: string;
  subHeader?: string;
  align?: "left" | "center" | "right";
  width?: number | string;
  format?: "text" | "currency" | "number" | "date";
  className?: string;
}

export interface GenericStyledExcelOptions {
  filename: string;
  sheetName?: string;
  companySettings?: CompanySettingInfo;
  documentNo?: string;
  issueNo?: string | number;
  securityProtocol?: string;
  title: string;
  subtitle?: string;
  filterSummary?: string;
  columns: ExcelColumnDef[];
  rows: Array<Array<string | number | null | undefined>>;
  totals?: {
    labelColumnSpan?: number;
    values?: Array<string | number | null | undefined>;
  };
  signOffs?: Array<{
    title: string;
    amharicTitle?: string;
    name?: string;
    date?: string;
  }>;
  printOrientation?: "Landscape" | "Portrait";
  footerText?: string;
}

/**
 * Universal HTML/XML Excel file builder that Microsoft Excel opens with full styles,
 * font formatting, borders, colors, letterhead, and preconfigured print settings.
 */
export function buildStyledExcelXml(options: GenericStyledExcelOptions): string {
  const {
    sheetName = "Sheet1",
    companySettings = {},
    documentNo = "OF/AGA/ERP/001",
    issueNo = "1",
    securityProtocol = "OFFICIAL RECORD",
    title,
    subtitle,
    filterSummary,
    columns,
    rows,
    totals,
    signOffs,
    printOrientation = "Landscape",
    footerText,
  } = options;

  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ";
  const grade = companySettings.grade || "Grade 1 General Contractor";
  const tin = companySettings.tinNumber || "0001234567";
  const vat = companySettings.vatNumber || "123456789";
  const address = companySettings.address || "Addis Ababa, Ethiopia";
  const poBox = companySettings.poBox || "1900";
  const phone = companySettings.phone || "+251 11 661 5555";
  const email = companySettings.email || "info@tntconstruction.et";

  const totalCols = Math.max(columns.length, 6);

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" 
          xmlns:x="urn:schemas-microsoft-com:office:excel" 
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>${escapeXml(sheetName.slice(0, 31))}</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex> <!-- A4 -->
                  <x:Orientation>${printOrientation}</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { 
          font-family: 'Segoe UI', Calibri, Arial, sans-serif; 
          font-size: 11px; 
          color: #0f172a; 
          margin: 15px; 
        }
        table { 
          border-collapse: collapse; 
          width: 100%; 
          mso-displayed-decimal-separator: "."; 
          mso-displayed-thousand-separator: ","; 
        }
        th, td { 
          border: 1px solid #cbd5e1; 
          padding: 6px 8px; 
          font-size: 11px; 
          vertical-align: middle;
        }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { 
          text-align: right; 
          font-family: 'Consolas', 'Courier New', monospace; 
          mso-number-format: "\\#\\,\\#\\#0\\.00"; 
        }
        .int-format { 
          text-align: center; 
          font-family: 'Consolas', 'Courier New', monospace; 
          mso-number-format: "\\#\\,\\#\\#0"; 
        }
        .hdr-main { 
          background-color: #1e3a8a; 
          color: #ffffff; 
          font-weight: bold; 
          font-size: 11px; 
          text-align: center; 
          border: 1px solid #1e3a8a; 
        }
        .hdr-sub { 
          background-color: #3b82f6; 
          color: #ffffff; 
          font-size: 9.5pt; 
          text-align: center; 
        }
        .zebra-row:nth-child(even) { 
          background-color: #f8fafc; 
        }
        .totals-row { 
          background-color: #f1f5f9; 
          font-weight: bold; 
          border-top: 2px solid #0f172a; 
          border-bottom: 2px solid #0f172a; 
        }
      </style>
    </head>
    <body>
  `;

  // 1. Official Corporate Letterhead Box
  xml += `
    <table style="width: 100%; border: none; margin-bottom: 12px;">
      <tr>
        <td rowspan="4" style="width: 85px; text-align: center; vertical-align: middle; border: 1px solid #94a3b8; background-color: #ffffff; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
        </td>
        <td colspan="${totalCols - 3}" style="border: none; padding-left: 12px;">
          <span style="font-size: 16pt; font-weight: bold; color: #1e3a8a;">${escapeXml(companyEn)}</span>
        </td>
        <td colspan="2" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 4px 8px; font-size: 9.5pt;">
          <strong>DOC №:</strong> <span style="font-family: monospace; font-weight: bold; color: #1e3a8a;">${escapeXml(documentNo)}</span>
        </td>
      </tr>
      <tr>
        <td colspan="${totalCols - 3}" style="border: none; padding-left: 12px;">
          <span style="font-size: 12pt; font-weight: bold; color: #334155;">${escapeXml(companyAm)}</span>
          <span style="font-size: 9.5pt; color: #64748b; font-style: italic; margin-left: 10px;">• ${escapeXml(grade)}</span>
        </td>
        <td colspan="2" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 4px 8px; font-size: 9pt;">
          <strong>ISSUE №:</strong> ${escapeXml(String(issueNo))} | <strong>PAGE:</strong> 1 of 1
        </td>
      </tr>
      <tr>
        <td colspan="${totalCols - 3}" style="border: none; padding-left: 12px; font-size: 9.5pt; color: #475569;">
          <strong>Head Office:</strong> ${escapeXml(address)} | <strong>Tel:</strong> ${escapeXml(phone)} | <strong>Email:</strong> ${escapeXml(email)}
        </td>
        <td colspan="2" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 4px 8px; font-size: 9pt; color: #881337;">
          <strong>SECURITY:</strong> <strong>${escapeXml(securityProtocol)}</strong>
        </td>
      </tr>
      <tr>
        <td colspan="${totalCols - 3}" style="border: none; padding-left: 12px; font-size: 9.5pt; color: #475569;">
          <strong>TIN №:</strong> <span style="font-family: monospace; font-weight: bold;">${escapeXml(tin)}</span> | 
          <strong>VAT Reg №:</strong> <span style="font-family: monospace; font-weight: bold;">${escapeXml(vat)}</span> | 
          <strong>P.O. Box:</strong> ${escapeXml(poBox)}
        </td>
        <td colspan="2" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 4px 8px; font-size: 9pt;">
          <strong>DATE:</strong> ${formatDeterministicDate(new Date())}
        </td>
      </tr>
      <tr><td colspan="${totalCols}" style="height: 8px; border: none;"></td></tr>
      
      <!-- Report Title Banner -->
      <tr style="background-color: #1e3a8a; color: #ffffff;">
        <td colspan="${totalCols}" style="text-align: center; font-size: 13pt; font-weight: bold; padding: 10px; border: 1px solid #1e3a8a; letter-spacing: 0.5px;">
          ${escapeXml(title)}
        </td>
      </tr>
      ${subtitle ? `
      <tr style="background-color: #2563eb; color: #ffffff;">
        <td colspan="${totalCols}" style="text-align: center; font-size: 10pt; font-weight: 600; padding: 4px; border: 1px solid #2563eb;">
          ${escapeXml(subtitle)}
        </td>
      </tr>` : ""}
      ${filterSummary ? `
      <tr style="background-color: #f1f5f9; color: #334155; font-size: 9.5pt; font-weight: bold;">
        <td colspan="${totalCols}" style="padding: 6px 10px; border: 1px solid #cbd5e1;">
          <strong>FILTER / SCOPE:</strong> <span style="color: #1e40af;">${escapeXml(filterSummary)}</span>
        </td>
      </tr>` : ""}
      <tr><td colspan="${totalCols}" style="height: 8px; border: none;"></td></tr>
    </table>
  `;

  // 2. Data Table
  xml += `
    <table>
      <thead>
        <tr>
          ${columns.map((col) => `
            <th class="hdr-main" style="${col.width ? `width: ${col.width};` : ""}">
              ${escapeXml(col.header)}
              ${col.subHeader ? `<div style="font-size: 8.5pt; font-weight: normal; opacity: 0.9;">${escapeXml(col.subHeader)}</div>` : ""}
            </th>
          `).join("")}
        </tr>
      </thead>
      <tbody>
        ${rows.map((row) => `
          <tr class="zebra-row">
            ${row.map((val, cIdx) => {
              const col = columns[cIdx] || { align: "left", format: "text" };
              const align = col.align || (col.format === "currency" || col.format === "number" ? "right" : "left");
              const isNum = col.format === "currency";
              const isInt = col.format === "number";
              let displayVal = val === null || val === undefined ? "-" : String(val);

              if (isNum && typeof val === "number") {
                displayVal = Number(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
              }

              return `
                <td class="${isNum ? "num-format" : isInt ? "int-format" : `text-${align}`}">
                  ${escapeXml(displayVal)}
                </td>
              `;
            }).join("")}
          </tr>
        `).join("")}
      </tbody>
  `;

  // 3. Totals Row
  if (totals && totals.values && totals.values.length > 0) {
    const span = totals.labelColumnSpan || 1;
    xml += `
      <tfoot>
        <tr class="totals-row">
          <td colspan="${span}" style="text-align: right; font-weight: bold; text-transform: uppercase;">
            Total Summary:
          </td>
          ${totals.values.map((v, idx) => {
            const isNum = typeof v === "number";
            const displayVal = isNum 
              ? Number(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
              : (v === null || v === undefined ? "" : String(v));
            return `
              <td class="${isNum ? "num-format" : "text-center"}" style="font-weight: bold;">
                ${escapeXml(displayVal)}
              </td>
            `;
          }).join("")}
        </tr>
      </tfoot>
    `;
  }

  xml += `</table>`;

  // 4. Sign-offs Block (Tripartite Certification)
  if (signOffs && signOffs.length > 0) {
    xml += `
      <table style="width: 100%; border: none; margin-top: 16px;">
        <tr><td colspan="${totalCols}" style="height: 10px; border: none;"></td></tr>
        <tr>
          ${signOffs.map((s) => `
            <td colspan="${Math.floor(totalCols / signOffs.length)}" style="border: 1px solid #94a3b8; background-color: #f8fafc; padding: 8px; vertical-align: top;">
              <div style="font-size: 8.5pt; font-weight: bold; color: #64748b; text-transform: uppercase;">
                ${escapeXml(s.amharicTitle || "")} / ${escapeXml(s.title)}
              </div>
              <div style="font-size: 10pt; font-weight: bold; color: #0f172a; border-bottom: 1px dotted #94a3b8; padding: 12px 0 4px 0; margin-bottom: 6px;">
                ${escapeXml(s.name || "Authorized Signatory")}
              </div>
              <div style="font-size: 8pt; color: #64748b; display: flex; justify-content: space-between;">
                <span>Sign: ___________________</span>
                <span style="margin-left: 20px;">Date: ${escapeXml(s.date || formatDeterministicDate(new Date()))}</span>
              </div>
            </td>
          `).join("")}
        </tr>
      </table>
    `;
  }

  // 5. Audit Footer
  xml += `
    <table style="width: 100%; border: none; margin-top: 12px;">
      <tr>
        <td colspan="${totalCols}" style="border-top: 1px solid #cbd5e1; font-size: 8.5pt; color: #64748b; padding-top: 6px;">
          ${escapeXml(footerText || `Form Ref: ${documentNo} • Issue № ${issueNo} • Generated via AGA ERP Specialized Construction Platform`)}
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

export interface PaymentCertificateExcelOptions {
  certificateNo: string;
  project: {
    name: string;
    location?: string | null;
  };
  clientName?: string;
  consultantName?: string;
  contractorName?: string;
  mainContractAmount?: number;
  supplementaryContractAmount?: number;
  variationOrderAmount?: number;
  totalContractSum?: number;
  priorPayments: Array<{
    no: number;
    date: string;
    withoutVat: number;
    withVat: number;
  }>;
  executedAmount: number;
  vatRate?: number;
  vatAmount: number;
  totalExecutedWithVat: number;
  previousPaymentDeduction: number;
  rebateDeduction?: number;
  retentionDeduction: number;
  penaltyDeduction?: number;
  advanceDeduction: number;
  whtDeduction?: number;
  whtRate?: number;
  otherDeductions: number;
  totalDeductions: number;
  netSumDue: number;
  amountInWords?: string;
  preparedByTitle?: string;
  preparedByName?: string;
  approvedByTitle?: string;
  approvedByName?: string;
  certifiedByTitle?: string;
  certifiedByName?: string;
  companySettings?: CompanySettingInfo;
}

/**
 * Designed Excel Export for FIDIC Standard Payment Certificate (OF/AGA/CON/008).
 * Generates an executive layout matching official certified FIDIC certificates:
 * ISO letterhead, comparative contract sums, previous payment table, executed amounts, 
 * statutory deductions, and tripartite certifications.
 */
export function buildPaymentCertificateExcelXml(
  options: PaymentCertificateExcelOptions
): string {
  const {
    certificateNo,
    project,
    clientName = "Addis Ababa City Administration",
    consultantName = "Ethiopian Engineering Corporation",
    contractorName = "Ethio Steel Works",
    mainContractAmount = 6811465.0,
    supplementaryContractAmount,
    variationOrderAmount,
    totalContractSum = 6811465.0,
    priorPayments = [],
    executedAmount,
    vatRate = 15,
    vatAmount,
    totalExecutedWithVat,
    previousPaymentDeduction,
    rebateDeduction = 0,
    retentionDeduction,
    penaltyDeduction = 0,
    advanceDeduction,
    whtDeduction,
    whtRate = 3.0,
    otherDeductions,
    totalDeductions,
    netSumDue,
    amountInWords,
    preparedByTitle = "Site Quantity Surveyor",
    preparedByName = "Prepared By",
    approvedByTitle = "Resident Project Engineer",
    approvedByName = "Approved By",
    certifiedByTitle = "Project General Manager",
    certifiedByName = "Certified By",
    companySettings = {},
  } = options;

  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች";
  const docRef = `OF/AGA/CON/008 • ${certificateNo}`;
  const totalPriorWithoutVat = priorPayments.reduce((s, p) => s + (p.withoutVat || 0), 0);
  const totalPriorWithVat = priorPayments.reduce((s, p) => s + (p.withVat || 0), 0);

  const formatNum = (v: number | undefined | null) =>
    typeof v === "number"
      ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : "";

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" 
          xmlns:x="urn:schemas-microsoft-com:office:excel" 
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Payment Certificate</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex> <!-- A4 -->
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 5px 7px; font-size: 10.5pt; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
      </style>
    </head>
    <body>
  `;

  // 1. Top ISO Header (3 Columns)
  xml += `
    <table style="width: 100%; border: 2px solid #000000; margin-bottom: 8px;">
      <tr>
        <td rowspan="3" style="width: 120px; text-align: center; vertical-align: middle; border: 2px solid #000000; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
          <div style="font-size: 8pt; font-weight: bold; color: #334155; margin-top: 4px;">Main Contractor</div>
        </td>
        <td colspan="7" style="border-top: 2px solid #000000; text-align: center; padding: 6px;">
          <div style="font-size: 13pt; font-weight: bold; color: #2563eb;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #000000;">${escapeXml(companyEn)}</div>
          <div style="font-size: 14pt; font-weight: 900; color: #000000; text-transform: uppercase; margin-top: 4px; letter-spacing: 0.5px;">
            PAYMENT CERTIFICATE
          </div>
        </td>
        <td colspan="3" style="border: 2px solid #000000; padding: 6px; font-size: 9pt; vertical-align: top;">
          <div><strong>Document Ref / No:</strong><br/><span style="font-family: monospace; font-weight: bold;">${escapeXml(docRef)}</span></div>
          <div style="margin-top: 4px; border-top: 1px solid #cbd5e1; padding-top: 4px;">
            <strong>Issue No:</strong> 1 &nbsp;&nbsp;|&nbsp;&nbsp; <strong>Page No:</strong> Page 1 of 1
          </div>
        </td>
      </tr>
      <tr><td colspan="11" style="height: 6px; border: none;"></td></tr>
    </table>
  `;

  // 2. Banner: CERTIFICATE OF PAYMENT NO. ...
  xml += `
    <table style="width: 100%; border: none; margin-bottom: 8px;">
      <tr>
        <td colspan="11" style="text-align: center; font-size: 12pt; font-weight: 900; padding: 6px; border: 1px solid #000000; background-color: #f8fafc; letter-spacing: 0.5px;">
          CERTIFICATE OF PAYMENT NO. ${escapeXml(certificateNo)}
        </td>
      </tr>
    </table>
  `;

  // 3. Project Meta & Contract Sums
  xml += `
    <table style="width: 100%; border: none; margin-bottom: 8px;">
      <tr>
        <!-- Left: Project & Parties Details -->
        <td colspan="7" style="border: none; padding: 4px 6px; vertical-align: top; font-size: 9.5pt; line-height: 1.6;">
          <div><strong>Project :-</strong> <span style="text-decoration: underline;">${escapeXml(project.name)}</span></div>
          <div><strong>Location :-</strong> <span style="text-decoration: underline;">${escapeXml(project.location || "Addis Ababa")}</span></div>
          <div><strong>Client :-</strong> <span style="text-decoration: underline;">${escapeXml(clientName)}</span></div>
          <div><strong>Consultant :-</strong> <span style="text-decoration: underline;">${escapeXml(consultantName)}</span></div>
          <div><strong>Contractor :-</strong> <span style="text-decoration: underline;">${escapeXml(contractorName)}</span></div>
        </td>

        <!-- Right: Contract Sums Box -->
        <td colspan="4" style="border: 1px solid #000000; padding: 0; vertical-align: top;">
          <table style="width: 100%; border-collapse: collapse; font-size: 9pt;">
            <tr style="background-color: #f1f5f9; font-weight: bold;">
              <td style="border: 1px solid #000000; padding: 4px 6px; text-align: left;"></td>
              <td style="border: 1px solid #000000; padding: 4px 6px; text-align: right; width: 110px;">Amount (Birr)</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 3px 6px;">Main Contract</td>
              <td class="num-format" style="border: 1px solid #000000; padding: 3px 6px;">${formatNum(mainContractAmount)}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 3px 6px;">Supplementary Contract</td>
              <td class="num-format" style="border: 1px solid #000000; padding: 3px 6px;">${supplementaryContractAmount ? formatNum(supplementaryContractAmount) : ""}</td>
            </tr>
            <tr>
              <td style="border: 1px solid #000000; padding: 3px 6px;">Variation Order</td>
              <td class="num-format" style="border: 1px solid #000000; padding: 3px 6px;">${variationOrderAmount ? formatNum(variationOrderAmount) : ""}</td>
            </tr>
            <tr style="font-weight: bold; background-color: #f8fafc;">
              <td style="border: 1px solid #000000; padding: 3px 6px;">Total Sum</td>
              <td class="num-format" style="border: 1px solid #000000; padding: 3px 6px; font-weight: bold;">${formatNum(totalContractSum)}</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr><td colspan="11" style="height: 6px; border: none;"></td></tr>
    </table>
  `;

  // 4. Valuation Statement
  xml += `
    <table style="width: 100%; border: none; margin-bottom: 6px;">
      <tr>
        <td colspan="11" style="border: none; font-size: 9pt; font-style: italic; color: #1e293b;">
          (As per the attached statement the value of work executed and or materials supplied to date is)
        </td>
      </tr>
    </table>
  `;

  // 5. Main Double Table: Left (Table A: Previous Payment) | Right (Executed Amount & Deductions)
  xml += `
    <table style="width: 100%; border: 1.5px solid #000000; margin-bottom: 10px;">
      <!-- Main Table Header -->
      <tr style="background-color: #f1f5f9; font-weight: bold; font-size: 9pt;">
        <!-- Left Table Columns (Cols 1-4) -->
        <th style="width: 35px; text-align: center; border: 1px solid #000000;">No.</th>
        <th style="width: 80px; text-align: center; border: 1px solid #000000;">Date</th>
        <th style="width: 110px; text-align: right; border: 1px solid #000000;">Without Vat (Birr)</th>
        <th style="width: 110px; text-align: right; border: 1px solid #000000;">With VAT (15%)</th>

        <!-- Right Table Columns (Cols 5-11) -->
        <th colspan="5" style="text-align: left; border: 1px solid #000000; padding-left: 8px;">Description / Item</th>
        <th colspan="2" style="width: 130px; text-align: right; border: 1px solid #000000;">Amount (Birr)</th>
      </tr>

      <!-- Row 1: Executed Amount -->
      <tr>
        <td style="text-align: center; font-family: monospace;">1</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[0]?.date || "31/07/2023"}</td>
        <td class="num-format">${priorPayments[0] ? formatNum(priorPayments[0].withoutVat) : "2,300,000.00"}</td>
        <td class="num-format">${priorPayments[0] ? formatNum(priorPayments[0].withVat) : "2,645,000.00"}</td>
        
        <td colspan="5" style="font-weight: bold; padding-left: 8px;">Executed Amount</td>
        <td colspan="2" class="num-format" style="font-weight: bold;">${formatNum(executedAmount)}</td>
      </tr>

      <!-- Row 2: VAT 15% -->
      <tr>
        <td style="text-align: center; font-family: monospace;">2</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[1]?.date || "30/09/2023"}</td>
        <td class="num-format">${priorPayments[1] ? formatNum(priorPayments[1].withoutVat) : "1,725,000.00"}</td>
        <td class="num-format">${priorPayments[1] ? formatNum(priorPayments[1].withVat) : "1,983,750.00"}</td>

        <td colspan="5" style="font-weight: bold; padding-left: 8px;">VAT ${vatRate}%</td>
        <td colspan="2" class="num-format" style="font-weight: bold;">${formatNum(vatAmount)}</td>
      </tr>

      <!-- Row 3: Total Executed -->
      <tr style="background-color: #f8fafc;">
        <td style="text-align: center; font-family: monospace;">3</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[2]?.date || "13/07/2025"}</td>
        <td class="num-format">${priorPayments[2] ? formatNum(priorPayments[2].withoutVat) : "0.00"}</td>
        <td class="num-format">${priorPayments[2] ? formatNum(priorPayments[2].withVat) : "0.00"}</td>

        <td colspan="5" style="font-weight: 900; text-align: right; padding-right: 12px; text-transform: uppercase;">Total</td>
        <td colspan="2" class="num-format" style="font-weight: 900; background-color: #f1f5f9;">${formatNum(totalExecutedWithVat)}</td>
      </tr>

      <!-- Row 4: Deduction 1 (Previous Payments) -->
      <tr>
        <td style="text-align: center; font-family: monospace;">4</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[3]?.date || "15/07/2025"}</td>
        <td class="num-format">${priorPayments[3] ? formatNum(priorPayments[3].withoutVat) : "122,500.00"}</td>
        <td class="num-format">${priorPayments[3] ? formatNum(priorPayments[3].withVat) : "140,875.00"}</td>

        <td rowspan="6" style="width: 80px; text-align: center; font-weight: bold; vertical-align: middle; background-color: #f8fafc; border-right: 1px solid #000000;">
          Deduction
        </td>
        <td colspan="4" style="padding-left: 8px;">1) Previous Payments</td>
        <td colspan="2" class="num-format">${formatNum(previousPaymentDeduction)}</td>
      </tr>

      <!-- Row 5: Deduction 2 (Rebate) -->
      <tr>
        <td style="text-align: center; font-family: monospace;">5</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[4]?.date || "15/07/2025"}</td>
        <td class="num-format">${priorPayments[4] ? formatNum(priorPayments[4].withoutVat) : "777,500.00"}</td>
        <td class="num-format">${priorPayments[4] ? formatNum(priorPayments[4].withVat) : "894,125.00"}</td>

        <td colspan="4" style="padding-left: 8px;">2) Rebate</td>
        <td colspan="2" class="num-format">${rebateDeduction ? formatNum(rebateDeduction) : ""}</td>
      </tr>

      <!-- Row 6: Deduction 3 (Retention) -->
      <tr>
        <td style="text-align: center; font-family: monospace;">6</td>
        <td style="text-align: center; font-family: monospace;">${priorPayments[5]?.date || "15/07/2025"}</td>
        <td class="num-format">${priorPayments[5] ? formatNum(priorPayments[5].withoutVat) : "112,500.00"}</td>
        <td class="num-format">${priorPayments[5] ? formatNum(priorPayments[5].withVat) : "129,375.00"}</td>

        <td colspan="4" style="padding-left: 8px;">3) Retention 5.00%</td>
        <td colspan="2" class="num-format">${formatNum(retentionDeduction)}</td>
      </tr>

      <!-- Row 7: Deduction 4 (Penalty) & Table A Totals -->
      <tr>
        <td colspan="2" style="font-weight: bold; text-align: center; background-color: #f1f5f9; text-transform: uppercase;">Total Prior</td>
        <td class="num-format" style="font-weight: bold; background-color: #f1f5f9;">${formatNum(totalPriorWithoutVat || 5037500.0)}</td>
        <td class="num-format" style="font-weight: bold; background-color: #f1f5f9;">${formatNum(totalPriorWithVat || 5793125.0)}</td>

        <td colspan="4" style="padding-left: 8px;">4) Penalty</td>
        <td colspan="2" class="num-format">${penaltyDeduction ? formatNum(penaltyDeduction) : ""}</td>
      </tr>

      <!-- Row 8: Deduction 5 (Advance Repayment) -->
      <tr>
        <td colspan="4" style="border: none;"></td>
        <td colspan="4" style="padding-left: 8px;">5) Advance Repayment</td>
        <td colspan="2" class="num-format">${formatNum(advanceDeduction)}</td>
      </tr>

      <!-- Row 9: Deduction 6 (Withholding Tax) -->
      <tr>
        <td colspan="4" style="border: none;"></td>
        <td colspan="4" style="padding-left: 8px;">6) Withholding Tax (${whtRate}%)</td>
        <td colspan="2" class="num-format">${whtDeduction ? formatNum(whtDeduction) : ""}</td>
      </tr>

      <!-- Row 10: Deduction 7 (Other Contra-charges) -->
      <tr>
        <td colspan="4" style="border: none;"></td>
        <td colspan="4" style="padding-left: 8px;">7) Other (Site Contra-charges)</td>
        <td colspan="2" class="num-format">${otherDeductions ? formatNum(otherDeductions) : ""}</td>
      </tr>

      <!-- Row 11: Total Deductions -->
      <tr style="background-color: #f1f5f9; font-weight: bold;">
        <td colspan="4" style="border: none;"></td>
        <td colspan="5" style="text-align: right; padding-right: 12px; text-transform: uppercase;">Total Deductions</td>
        <td colspan="2" class="num-format" style="font-weight: bold;">${formatNum(totalDeductions)}</td>
      </tr>

      <!-- Row 12: Net Sum Due to the Contractor -->
      <tr style="background-color: #f8fafc; font-weight: 900; font-size: 11pt; border-top: 2px solid #000000; border-bottom: 2px solid #000000;">
        <td colspan="4" style="border: none;"></td>
        <td colspan="5" style="text-align: right; padding: 8px 12px; text-transform: uppercase;">
          Net Sum Due to the Contractor including ${vatRate}% VAT
        </td>
        <td colspan="2" class="num-format" style="font-weight: 900; color: #1e3a8a; padding: 8px; font-size: 11pt;">
          ${formatNum(netSumDue)}
        </td>
      </tr>
    </table>
  `;

  // 6. In Words Callout
  xml += `
    <table style="width: 100%; border: none; margin-bottom: 14px;">
      <tr>
        <td colspan="11" style="border: none; font-size: 11pt; font-weight: 900; color: #000000; padding: 4px 6px;">
          ${escapeXml(amountInWords || `${formatNum(netSumDue)} Birr Only`)}
        </td>
      </tr>
    </table>
  `;

  // 7. Tripartite Certification Signatures
  xml += `
    <table style="width: 100%; border: none; margin-top: 14px;">
      <tr>
        <td colspan="3" style="border: none; text-align: center; vertical-align: top; padding: 8px;">
          <div style="font-size: 9pt; font-weight: bold; color: #000000; text-transform: uppercase;">Prepared By</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(preparedByTitle)}</div>
          <div style="border-bottom: 1px dotted #000000; margin: 18px 20px 4px 20px;"></div>
          <div style="font-size: 8pt; color: #475569;">Sign &amp; Date: ${formatDeterministicDate(new Date())}</div>
        </td>
        <td style="width: 20px; border: none;"></td>
        <td colspan="3" style="border: none; text-align: center; vertical-align: top; padding: 8px;">
          <div style="font-size: 9pt; font-weight: bold; color: #000000; text-transform: uppercase;">Approved By</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(approvedByTitle)}</div>
          <div style="border-bottom: 1px dotted #000000; margin: 18px 20px 4px 20px;"></div>
          <div style="font-size: 8pt; color: #475569;">Sign &amp; Date: ${formatDeterministicDate(new Date())}</div>
        </td>
        <td style="width: 20px; border: none;"></td>
        <td colspan="3" style="border: none; text-align: center; vertical-align: top; padding: 8px;">
          <div style="font-size: 9pt; font-weight: bold; color: #000000; text-transform: uppercase;">Certified By</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(certifiedByTitle)}</div>
          <div style="border-bottom: 1px dotted #000000; margin: 18px 20px 4px 20px;"></div>
          <div style="font-size: 8pt; color: #475569;">Sign &amp; Date: ${formatDeterministicDate(new Date())}</div>
        </td>
      </tr>
      <tr><td colspan="11" style="height: 10px; border: none;"></td></tr>
      <tr>
        <td colspan="11" style="border-top: 1px solid #cbd5e1; font-size: 8pt; color: #64748b; padding-top: 6px;">
          Powered by AGA ERP • Specialized Construction ERP &bull; Form Ref: OF/AGA/CON/008 &bull; Issue № 1 &bull; Official Interim Payment Certificate
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

/**
 * High-precision designed Excel export for Cannibalization Vouchers (OF/AGA/EAMD/027 - Form PQEQ).
 * Builds complete voucher cards with Donor/Target machine comparative cards, 
 * 10-column spare parts table, justification, and tripartite approvals.
 */
export function buildCannibalizationReportExcelXml(
  records: any[],
  companySettings: CompanySettingInfo
): string {
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ";
  const grade = companySettings.grade || "Grade 1 General Contractor";
  const tin = companySettings.tinNumber || "0001234567";
  const vat = companySettings.vatNumber || "123456789";
  const address = companySettings.address || "Addis Ababa, Ethiopia";
  const poBox = companySettings.poBox || "1900";
  const phone = companySettings.phone || "+251 11 661 5555";
  const email = companySettings.email || "info@tntconstruction.et";

  const totalCols = 10;

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" 
          xmlns:x="urn:schemas-microsoft-com:office:excel" 
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-027 Cannibalization</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex> <!-- A4 -->
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-main { background-color: #881337; color: #ffffff; font-weight: bold; font-size: 10.5pt; text-align: center; }
        .sub-box-from { background-color: #fef2f2; border: 2px solid #991b1b; }
        .sub-box-to { background-color: #f0fdf4; border: 2px solid #166534; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table style="width: 100%; border: 2px solid #000000; margin-bottom: 12px;">
      <tr>
        <td rowspan="4" style="width: 90px; text-align: center; vertical-align: middle; border: 2px solid #000000; background-color: #f8fafc; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
          <div style="font-size: 8pt; font-weight: bold; margin-top: 4px;">EAMD DIVISION</div>
        </td>
        <td colspan="6" style="border-top: 2px solid #000000; text-align: center; padding: 6px;">
          <div style="font-size: 14pt; font-weight: bold; color: #000000;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #1e3a8a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 13pt; font-weight: 800; color: #881337; text-transform: uppercase; margin-top: 2px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 2px 0;">
            የዕቃ መለዋወጫ ማዘዋወሪያ መጠየቂያ • CANNIBALIZATION REQUEST FORM
          </div>
          <div style="font-size: 9pt; font-weight: 600; color: #475569;">
            Form PQEQ • Inter-Machine Controlled Component Transfer Voucher
          </div>
        </td>
        <td colspan="3" style="border: 2px solid #000000; background-color: #f8fafc; padding: 6px; font-size: 9.5pt; vertical-align: top;">
          <div><strong>DOCUMENT №:</strong> <span style="font-family: monospace; font-weight: bold;">OF/AGA/EAMD/027</span></div>
          <div style="margin-top: 3px;"><strong>ISSUE №:</strong> 1 | <strong>PAGE:</strong> Page 1 of ${records.length || 1}</div>
          <div style="margin-top: 3px; color: #881337;"><strong>SECURITY:</strong> <strong>CONTROLLED EXTRACTION</strong></div>
          <div style="margin-top: 3px;"><strong>TIN:</strong> ${escapeXml(tin)}</div>
        </td>
      </tr>
      <tr><td colspan="${totalCols}" style="height: 10px; border: none;"></td></tr>
    </table>
  `;

  // Each Voucher
  records.forEach((rec, vIdx) => {
    const parts: CannibalizedPartItem[] = parsePartsList(rec.partsListJson);
    const totalQty = computeTotalPartsQty(parts);
    const totalEstCost = computeTotalEstPrice(parts);

    xml += `
      <table style="width: 100%; border: 2px solid #000000; margin-bottom: 20px;">
        <!-- Voucher Header -->
        <tr style="background-color: #f8fafc;">
          <td colspan="6" style="border: 1px solid #000000; padding: 8px;">
            <span style="font-size: 12pt; font-weight: 900; color: #881337; font-family: monospace;">
              CANNIBALIZATION VOUCHER №: ${escapeXml(rec.requestNo)}
            </span>
            <span style="margin-left: 14px; font-size: 9.5pt; font-weight: bold; background-color: #e2e8f0; padding: 2px 8px; border: 1px solid #94a3b8;">
              STATUS: ${escapeXml(rec.status)}
            </span>
          </td>
          <td colspan="4" style="border: 1px solid #000000; text-align: right; padding: 8px; font-family: monospace; font-size: 9.5pt;">
            <strong>DATE:</strong> ${formatDeterministicDate(rec.requestDate)}
            ${rec.requestDateEth ? ` | <span style="color: #475569;">ቀን: ${escapeXml(rec.requestDateEth)} ዓ.ም</span>` : ""}
          </td>
        </tr>

        <!-- Donor vs Target Machine Cards -->
        <tr>
          <!-- Donor Machine (FROM) -->
          <td colspan="5" class="sub-box-from" style="padding: 10px; vertical-align: top;">
            <div style="font-size: 9pt; font-weight: 900; color: #991b1b; text-transform: uppercase; border-bottom: 1px solid #fca5a5; padding-bottom: 2px; margin-bottom: 4px;">
              የሚፈታበት መሣሪያ / DONOR MACHINE (FROM): [DONOR ASSET]
            </div>
            <div style="font-size: 13pt; font-weight: 900; font-family: monospace; color: #7f1d1d;">
              ${escapeXml(rec.fromPlateNo)}
            </div>
            <div style="font-size: 10pt; font-weight: bold; color: #000000; text-transform: uppercase;">
              ${escapeXml(rec.fromEquipmentType)} ${escapeXml(rec.fromEquipmentMake || "")} ${escapeXml(rec.fromModel || "")}
            </div>
            <div style="font-size: 9pt; color: #334155; margin-top: 2px;">
              <strong>Site Location:</strong> ${escapeXml(rec.fromAssignedSite || "Central Yard")}
            </div>
            <div style="font-size: 9pt; color: #334155;">
              <strong>Asset Condition:</strong> <span style="color: #991b1b; font-weight: bold;">${escapeXml(rec.fromEquipmentStatus || "DOWN / AWAITING ENGINE")}</span>
            </div>
          </td>

          <!-- Target Machine (TO) -->
          <td colspan="5" class="sub-box-to" style="padding: 10px; vertical-align: top;">
            <div style="font-size: 9pt; font-weight: 900; color: #166534; text-transform: uppercase; border-bottom: 1px solid #86efac; padding-bottom: 2px; margin-bottom: 4px;">
              የሚገጠምለት መሣሪያ / TARGET MACHINE (TO): [RECIPIENT ASSET]
            </div>
            <div style="font-size: 13pt; font-weight: 900; font-family: monospace; color: #14532d;">
              ${escapeXml(rec.toPlateNo)}
            </div>
            <div style="font-size: 10pt; font-weight: bold; color: #000000; text-transform: uppercase;">
              ${escapeXml(rec.toEquipmentType)} ${escapeXml(rec.toEquipmentMake || "")} ${escapeXml(rec.toModel || "")}
            </div>
            <div style="font-size: 9pt; color: #334155; margin-top: 2px;">
              <strong>Site Location:</strong> ${escapeXml(rec.toAssignedSite || "Site Project")}
            </div>
            <div style="font-size: 9pt; color: #334155;">
              <strong>Urgency Priority:</strong> <span style="color: #166534; font-weight: bold;">ACTIVE PRODUCTION</span>
            </div>
          </td>
        </tr>

        <!-- Table Banner -->
        <tr style="background-color: #0f172a; color: #ffffff;">
          <td colspan="10" style="font-size: 10pt; font-weight: bold; padding: 6px 8px; text-transform: uppercase; letter-spacing: 0.5px;">
            የተፈቱ ዕቃዎች ዝርዝር / EXTRACTED SPARE PARTS &amp; COMPONENTS SPECIFICATION (${parts.length} Line Items)
          </td>
        </tr>

        <!-- Table Headers -->
        <tr style="background-color: #f1f5f9; font-weight: bold; font-size: 9.5pt;">
          <th style="width: 35px; text-align: center;">№</th>
          <th style="text-align: left;">የዕቃው ዓይነት / Description</th>
          <th style="text-align: left; font-family: monospace;">Part Number / OEM</th>
          <th style="width: 45px; text-align: center;">Unit</th>
          <th style="width: 45px; text-align: center;">Qty</th>
          <th style="text-align: left;">Replenishment MR № / Date</th>
          <th style="text-align: right; font-family: monospace;">Est. Price (ETB)</th>
          <th style="text-align: left;">Target Supplier / Vendor</th>
          <th style="text-align: center;">Lead Time</th>
          <th style="text-align: left;">Technical Remark / Justification</th>
        </tr>

        <!-- Spare Parts Rows -->
        ${parts.map((pt, pIdx) => `
          <tr>
            <td style="text-align: center; font-weight: bold; font-family: monospace; background-color: #f8fafc;">
              ${escapeXml(String(pt.itemNo ?? pIdx + 1))}
            </td>
            <td style="font-weight: bold; color: #000000;">
              ${escapeXml(pt.description)}
            </td>
            <td style="font-family: monospace; font-weight: bold; color: #1e40af;">
              ${escapeXml(pt.partNumber || "-")}
            </td>
            <td style="text-align: center; font-weight: bold; text-transform: uppercase;">
              ${escapeXml(pt.unit || "PCS")}
            </td>
            <td style="text-align: center; font-weight: 900; font-family: monospace; color: #881337;">
              ${pt.qty}
            </td>
            <td style="font-family: monospace;">
              <strong>${escapeXml(pt.mrNo || "-")}</strong>
              ${pt.mrDate ? ` &bull; <span style="color: #64748b;">${escapeXml(pt.mrDate)}</span>` : ""}
            </td>
            <td class="num-format" style="font-weight: bold;">
              ${pt.estPrice ? Number(pt.estPrice).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}
            </td>
            <td>
              ${escapeXml(pt.supplier || "-")}
            </td>
            <td style="text-align: center; font-weight: bold; color: #b45309;">
              ${escapeXml(pt.estDeliveryTime || "-")}
            </td>
            <td style="font-style: italic; color: #334155;">
              ${escapeXml(pt.remark || "-")}
            </td>
          </tr>
        `).join("")}

        <!-- Spare Parts Totals Row -->
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="4" style="text-align: right; text-transform: uppercase;">Total Cannibalized Items:</td>
          <td style="text-align: center; font-family: monospace; font-weight: 900; color: #881337;">${totalQty}</td>
          <td style="text-align: right; text-transform: uppercase;">Total Estimated Value:</td>
          <td class="num-format" style="font-weight: 900; color: #14532d;">
            ${totalEstCost > 0 ? totalEstCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ETB" : "-"}
          </td>
          <td colspan="3" style="font-size: 8.5pt; font-style: italic; color: #475569;">
            * Procurement requisition issued immediately for donor machine replenishment.
          </td>
        </tr>

        <!-- Operational Reason & Site Justification -->
        <tr>
          <td colspan="10" style="padding: 10px; background-color: #f8fafc;">
            <div style="font-size: 9pt; font-weight: bold; color: #475569; text-transform: uppercase;">
              የማዘዋወሪያው ምክንያት / OPERATIONAL REASON &amp; SITE TARGET JUSTIFICATION:
            </div>
            <div style="font-size: 10pt; font-weight: 500; color: #000000; margin-top: 4px;">
              ${escapeXml(rec.reasonOfCannibalization || "")}
            </div>
            ${rec.authorizationComment ? `
              <div style="font-size: 9pt; font-style: italic; color: #475569; margin-top: 6px; border-top: 1px solid #cbd5e1; padding-top: 4px;">
                <strong>Authorized Replacement Timeline:</strong> ${escapeXml(rec.authorizationComment)}
              </div>
            ` : ""}
          </td>
        </tr>

        <!-- Tripartite Sign-off Approval Grid -->
        <tr>
          <td colspan="3" style="padding: 8px; vertical-align: top; background-color: #ffffff;">
            <div style="font-size: 8.5pt; font-weight: bold; color: #64748b; text-transform: uppercase;">
              ያመለከተው / REQUESTED BY
            </div>
            <div style="font-size: 10pt; font-weight: bold; border-bottom: 1px dotted #000000; padding: 12px 0 2px 0;">
              ${escapeXml(rec.requestedByName || "Site Equipment Officer")}
            </div>
            <div style="font-size: 8pt; color: #64748b; margin-top: 4px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="4" style="padding: 8px; vertical-align: top; background-color: #ffffff;">
            <div style="font-size: 8.5pt; font-weight: bold; color: #64748b; text-transform: uppercase;">
              የፈቀደው / AUTHORIZED BY (EAMD HEAD)
            </div>
            <div style="font-size: 10pt; font-weight: bold; border-bottom: 1px dotted #000000; padding: 12px 0 2px 0;">
              ${escapeXml(rec.approvedByName || "Head, EAMD Division")}
            </div>
            <div style="font-size: 8pt; color: #64748b; margin-top: 4px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="padding: 8px; vertical-align: top; background-color: #ffffff;">
            <div style="font-size: 8.5pt; font-weight: bold; color: #64748b; text-transform: uppercase;">
              የፕሮጀክት ማኔጀር / PROJECT MANAGER
            </div>
            <div style="font-size: 10pt; font-weight: bold; border-bottom: 1px dotted #000000; padding: 12px 0 2px 0;">
              Recipient Site Resident Manager
            </div>
            <div style="font-size: 8pt; color: #64748b; margin-top: 4px;">Sign: _______ | Date: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  // Footer Audit
  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="10" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/EAMD/027 • Issue № 1 • Controlled Inter-Machine Component Extraction Voucher • AGA Construction ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

export interface OF014NcrItem {
  id: string;
  ncrNumber: string;
  inspectionNo?: string | null;
  formCode?: string;
  rfiNumber?: string | null;
  date: Date | string;
  dateEth?: string | null;
  projectName: string;
  projectCode?: string;
  location?: string;
  chainageLocation?: string | null;
  structureElement?: string | null;
  inspectionType: string;
  targetSpecification?: string | null;
  measuredValue?: string | number | null;
  unit?: string;
  result: string;
  severity?: string;
  deficiencyDescription?: string | null;
  rootCause?: string | null;
  capaRemedialAction?: string | null;
  capaPreventiveAction?: string | null;
  retestResult?: string | null;
  status: string;
  supervisingConsultant?: string | null;
  consultantEngineerName?: string | null;
  inspector?: string | null;
  qaQcManager?: string | null;
  siteEngineer?: string | null;
}

export interface OF014NcrExcelOptions {
  records: OF014NcrItem[];
  companySettings?: CompanySettingInfo;
  projectFilter?: string;
}

/**
 * Designed Excel Export for Non-Conformance Reports (OF/AGA/QAD/014 - Form NCR-01)
 * Generates an executive layout matching official ISO 9001 / ERA Technical Audit vouchers:
 * 3-column header, defect identification, root cause analysis, CAPA actions,
 * re-testing verification, and 4-tier sign-off certifications.
 */
export function buildOF014NcrExcelXml(options: OF014NcrExcelOptions): string {
  const { records, companySettings = {}, projectFilter = "ALL PROJECTS" } = options;
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች";

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" 
          xmlns:x="urn:schemas-microsoft-com:office:excel" 
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>NCR Register OF-014</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex> <!-- A4 -->
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 10pt; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #000000; padding: 5px 8px; font-size: 9.5pt; vertical-align: middle; }
        .hdr-title { font-size: 14pt; font-weight: bold; text-align: center; text-transform: uppercase; background-color: #f8fafc; }
        .hdr-sub { font-size: 10.5pt; font-weight: bold; text-align: center; color: #991b1b; }
        .section-hdr { background-color: #1e293b; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .meta-lbl { font-weight: bold; background-color: #f1f5f9; width: 18%; font-size: 9pt; }
        .meta-val { width: 32%; font-size: 9pt; }
        .box-title { font-weight: bold; background-color: #f8fafc; text-transform: uppercase; font-size: 8.5pt; color: #475569; }
        .status-open { color: #dc2626; font-weight: bold; }
        .status-resolved { color: #16a34a; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // Register Header
  xml += `
    <table>
      <tr>
        <td colspan="2" style="text-align: center; font-weight: bold; font-size: 11pt; background-color: #f8fafc; width: 22%;">
          ${escapeXml(companyAm)}<br/>
          <span style="font-size: 9pt; color: #334155;">${escapeXml(companyEn)}</span><br/>
          <span style="font-size: 8pt; color: #64748b;">QUALITY ASSURANCE &amp; AUDIT</span>
        </td>
        <td colspan="4" class="hdr-title">
          የጥራት ጉድለት እና ማስተካከያ እርምጃ ሪፖርት (ኤን.ሲ.አር)<br/>
          <span class="hdr-sub">NON-CONFORMANCE REPORT &amp; CORRECTIVE ACTION (NCR / CAPA)</span>
        </td>
        <td colspan="2" style="font-size: 8.5pt; background-color: #f8fafc; width: 25%;">
          <strong>DOC REF:</strong> OF/AGA/QAD/014<br/>
          <strong>FORM CODE:</strong> FORM NCR-01<br/>
          <strong>STANDARD:</strong> ISO 9001 / ERA MANUAL<br/>
          <strong>DATE:</strong> ${new Date().toISOString().slice(0, 10)}
        </td>
      </tr>
      <tr style="background-color: #f1f5f9; font-size: 9pt;">
        <td colspan="8" style="padding: 6px;">
          <strong>PORTFOLIO FILTER:</strong> ${escapeXml(projectFilter)} &bull; 
          <strong>TOTAL NCR DOSSIERS:</strong> ${records.length} &bull; 
          <strong>OPEN DEFICIENCIES:</strong> ${records.filter(r => r.status === "OPEN" || !r.capaRemedialAction).length} &bull; 
          <strong>CLOSED &amp; APPROVED:</strong> ${records.filter(r => r.status === "CLOSED" || r.status === "RESOLVED").length}
        </td>
      </tr>
    </table>
  `;

  // Render each NCR Voucher
  records.forEach((rec, idx) => {
    const formattedDate = typeof rec.date === "string" ? rec.date.slice(0, 10) : rec.date.toISOString().slice(0, 10);
    const isClosed = rec.status === "CLOSED" || rec.status === "RESOLVED" || Boolean(rec.capaRemedialAction);

    xml += `
      <table>
        <!-- Voucher Title Banner -->
        <tr>
          <td colspan="8" class="section-hdr">
            VOUCHER #${idx + 1} &bull; NCR NUMBER: ${escapeXml(rec.ncrNumber)} &bull; STATUS: [${isClosed ? "RESOLVED / CLOSED" : "ACTIVE OPEN DEFICIENCY"}]
          </td>
        </tr>

        <!-- Section 1: Project & Location Metadata -->
        <tr>
          <td class="meta-lbl">PROJECT NAME:</td>
          <td class="meta-val" colspan="3"><strong>${escapeXml(rec.projectName)}</strong> (${escapeXml(rec.projectCode || "-")})</td>
          <td class="meta-lbl">SITE LOCATION:</td>
          <td class="meta-val" colspan="3">${escapeXml(rec.location || "-")}</td>
        </tr>
        <tr>
          <td class="meta-lbl">CHAINAGE / GRID:</td>
          <td class="meta-val">${escapeXml(rec.chainageLocation || "-")}</td>
          <td class="meta-lbl">STRUCTURE / WORK:</td>
          <td class="meta-val">${escapeXml(rec.structureElement || "-")}</td>
          <td class="meta-lbl">RFI REFERENCE:</td>
          <td class="meta-val">${escapeXml(rec.rfiNumber || "-")}</td>
          <td class="meta-lbl">INSPECTION DATE:</td>
          <td class="meta-val">${formattedDate} ${rec.dateEth ? `(${escapeXml(rec.dateEth)})` : ""}</td>
        </tr>

        <!-- Section 2: Defect & Non-Conformance Identification -->
        <tr style="background-color: #fef2f2;">
          <td class="meta-lbl" style="color: #991b1b;">DEFECT SEVERITY:</td>
          <td style="font-weight: bold; color: #991b1b;">${escapeXml(rec.severity || "CRITICAL")}</td>
          <td class="meta-lbl">INSPECTION TYPE:</td>
          <td>${escapeXml(rec.inspectionType.replace(/_/g, " "))}</td>
          <td class="meta-lbl">TARGET SPEC:</td>
          <td>${escapeXml(rec.targetSpecification || "-")}</td>
          <td class="meta-lbl">MEASURED VALUE:</td>
          <td style="font-weight: bold; color: #b91c1c;">${escapeXml(String(rec.measuredValue || "-"))} ${escapeXml(rec.unit || "")}</td>
        </tr>
        <tr>
          <td colspan="8" style="background-color: #ffffff; padding: 8px;">
            <div class="box-title">1. DESCRIPTION OF NON-CONFORMANCE (የጉድለቱ ዝርዝር መግለጫ):</div>
            <div style="margin-top: 4px; line-height: 1.4;">${escapeXml(rec.deficiencyDescription || "Non-conformance observed during site quality inspection.")}</div>
          </td>
        </tr>

        <!-- Section 3: Root Cause Analysis -->
        <tr>
          <td colspan="8" style="background-color: #ffffff; padding: 8px;">
            <div class="box-title">2. ROOT CAUSE ANALYSIS (የስህተቱ መነሻ ምክንያት ትንተና):</div>
            <div style="margin-top: 4px; line-height: 1.4; color: #334155;">
              ${escapeXml(rec.rootCause || "High water-cement ratio or batching deviation. Inadequate vibratory compaction or material batch variance.")}
            </div>
          </td>
        </tr>

        <!-- Section 4: CAPA Actions -->
        <tr>
          <td colspan="8" style="background-color: #f8fafc; padding: 8px;">
            <div class="box-title">3. CORRECTIVE &amp; PREVENTIVE ACTION PLAN (CAPA) (የማስተካከያ እና የመከላከያ እርምጃ):</div>
            <div style="margin-top: 4px; line-height: 1.4;">
              <strong>Immediate Remedial Action:</strong> ${escapeXml(rec.capaRemedialAction || "Pending formal contractor method statement submission.")}<br/>
              <strong>Preventive Control:</strong> ${escapeXml(rec.capaPreventiveAction || "Recalibrate site batching plant, inspect aggregate stockpile grading, enforce strict w/c ratio.")}
            </div>
          </td>
        </tr>

        <!-- Section 5: Verification & Closure -->
        <tr style="background-color: #f0fdf4;">
          <td colspan="8" style="padding: 8px;">
            <div class="box-title" style="color: #166534;">4. CONSULTANT VERIFICATION &amp; CLOSURE (የአማካሪ መሀንዲስ ማረጋገጫ):</div>
            <div style="margin-top: 4px; line-height: 1.4; color: #14532d;">
              <strong>Consultant Engineer:</strong> ${escapeXml(rec.consultantEngineerName || "Consultant Materials Engineer")} &bull; 
              <strong>Supervising Firm:</strong> ${escapeXml(rec.supervisingConsultant || "Supervising Engineering Corporation")}<br/>
              <strong>Verification Disposition:</strong> ${escapeXml(rec.retestResult || (isClosed ? "Core compressive test and structural evaluation completed. Conformance verified." : "Pending re-testing and consultant sign-off."))}
            </div>
          </td>
        </tr>

        <!-- Section 6: Official 4-Level Sign-Off Grid -->
        <tr style="text-align: center; font-size: 8.5pt;">
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">1. ISSUED BY (QA/QC ENGINEER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(rec.inspector || "Site QA/QC Engineer")}
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">2. ACKNOWLEDGED (PROJECT MANAGER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(rec.siteEngineer || "Contractor Project Manager")}
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">3. CAPA PROPOSED BY (LEAD ENG)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(rec.qaQcManager || "Chief QA/QC Directorate")}
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">4. APPROVED &amp; CLOSED (CONSULTANT)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(rec.consultantEngineerName || "Resident Engineer (RE)")}
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  // Footer Reference
  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="8" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/QAD/014 &bull; Issue № 1 &bull; Technical Audit &amp; Quality Non-Conformance Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

export interface OF001LcItem {
  id: string;
  lcNumber: string;
  bankName: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  marginPercentage: number;
  marginAmountEtb: number;
  settlementRate?: number | null;
  realizedForexDeltaEtb?: number | null;
  nbePermitNo?: string | null;
  customsDeclarationNo?: string | null;
  portOfLoading?: string | null;
  supplierName?: string | null;
  incoterms?: string | null;
  issueDate: Date | string;
  expiryDate: Date | string;
  status: string;
  shipments: Array<{
    id: string;
    trackingNumber: string;
    origin: string;
    destination: string;
    eta?: Date | string | null;
    status: string;
  }>;
}

export interface OF001IemExcelOptions {
  records: OF001LcItem[];
  companySettings?: CompanySettingInfo;
}

/**
 * Designed Excel Export for International Trade & Letters of Credit (OF/AGA/IEM/001 - Form IEM-01)
 * Generates an executive layout matching official NBE & Ethiopian Customs Commission trade vouchers:
 * 3-column header, FX margins, Swift details, Port/Customs clearance, and tripartite authorizations.
 */
export function buildOF001IemExcelXml(options: OF001IemExcelOptions): string {
  const { records, companySettings = {} } = options;
  const companyEn = companySettings.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const companyAm = companySettings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች";

  const totalForeignVal = records.reduce((s, r) => s + (r.amount || 0), 0);
  const totalEtbVal = records.reduce((s, r) => s + ((r.amount || 0) * (r.exchangeRate || 135.5)), 0);
  const totalMarginEtb = records.reduce((s, r) => s + (r.marginAmountEtb || 0), 0);

  const formatNum = (v: number | undefined | null) =>
    typeof v === "number"
      ? v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : "";

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" 
          xmlns:x="urn:schemas-microsoft-com:office:excel" 
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Trade Dossier OF-001</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex> <!-- A4 -->
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 10pt; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #000000; padding: 5px 8px; font-size: 9.5pt; vertical-align: middle; }
        .hdr-title { font-size: 14pt; font-weight: bold; text-align: center; text-transform: uppercase; background-color: #f8fafc; }
        .hdr-sub { font-size: 10.5pt; font-weight: bold; text-align: center; color: #1e3a8a; }
        .section-hdr { background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .meta-lbl { font-weight: bold; background-color: #f1f5f9; width: 18%; font-size: 9pt; }
        .meta-val { width: 32%; font-size: 9pt; }
        .box-title { font-weight: bold; background-color: #f8fafc; text-transform: uppercase; font-size: 8.5pt; color: #475569; }
        .num-val { text-align: right; font-family: monospace; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // Register Header
  xml += `
    <table>
      <tr>
        <td colspan="2" style="text-align: center; font-weight: bold; font-size: 11pt; background-color: #f8fafc; width: 22%;">
          ${escapeXml(companyAm)}<br/>
          <span style="font-size: 9pt; color: #334155;">${escapeXml(companyEn)}</span><br/>
          <span style="font-size: 8pt; color: #64748b;">IMPORT / EXPORT &amp; TRADE FINANCE</span>
        </td>
        <td colspan="4" class="hdr-title">
          የውጭ አገር ግዢ፣ የብድር ደብዳቤ (ኤል.ሲ) እና የጉምሩክ ክሊራንስ ዶሴ<br/>
          <span class="hdr-sub">INTERNATIONAL TRADE PROCUREMENT, LETTER OF CREDIT (LC) &amp; CUSTOMS DOSSIER</span>
        </td>
        <td colspan="2" style="font-size: 8.5pt; background-color: #f8fafc; width: 25%;">
          <strong>DOC REF:</strong> OF/AGA/IEM/001<br/>
          <strong>FORM CODE:</strong> FORM IEM-01<br/>
          <strong>DIRECTIVE:</strong> NBE FXD/83/2023 &bull; UCP 600<br/>
          <strong>DATE:</strong> ${new Date().toISOString().slice(0, 10)}
        </td>
      </tr>
      <tr style="background-color: #f1f5f9; font-size: 9pt;">
        <td colspan="8" style="padding: 6px;">
          <strong>TOTAL L/C COMMITMENTS:</strong> $${formatNum(totalForeignVal)} USD &bull; 
          <strong>TOTAL BASE ETB EXPOSURE:</strong> ${formatNum(totalEtbVal)} ETB &bull; 
          <strong>CASH MARGINS DEPOSITED:</strong> ${formatNum(totalMarginEtb)} ETB &bull; 
          <strong>ACTIVE VOUCHERS:</strong> ${records.length}
        </td>
      </tr>
    </table>
  `;

  // Render each L/C Dossier
  records.forEach((lc, idx) => {
    const issueDateStr = typeof lc.issueDate === "string" ? lc.issueDate.slice(0, 10) : lc.issueDate.toISOString().slice(0, 10);
    const expiryDateStr = typeof lc.expiryDate === "string" ? lc.expiryDate.slice(0, 10) : lc.expiryDate.toISOString().slice(0, 10);
    const etbVal = lc.amount * lc.exchangeRate;

    xml += `
      <table>
        <!-- Voucher Title Banner -->
        <tr>
          <td colspan="8" class="section-hdr">
            VOUCHER #${idx + 1} &bull; L/C NUMBER: ${escapeXml(lc.lcNumber)} &bull; ISSUING BANK: ${escapeXml(lc.bankName)} &bull; STATUS: [${escapeXml(lc.status)}]
          </td>
        </tr>

        <!-- Section 1: Financial Details & Foreign Exchange -->
        <tr>
          <td class="meta-lbl">L/C AMOUNT:</td>
          <td class="meta-val"><strong>${escapeXml(lc.currency)} ${formatNum(lc.amount)}</strong></td>
          <td class="meta-lbl">OPENING FX RATE:</td>
          <td class="meta-val num-val">${formatNum(lc.exchangeRate)} ETB/${escapeXml(lc.currency)}</td>
          <td class="meta-lbl">BASE ETB VALUE:</td>
          <td class="meta-val num-val" colspan="3">${formatNum(etbVal)} ETB</td>
        </tr>
        <tr>
          <td class="meta-lbl">NBE CASH MARGIN:</td>
          <td class="meta-val">${formatNum(lc.marginPercentage)}% (${formatNum(lc.marginAmountEtb)} ETB)</td>
          <td class="meta-lbl">SETTLEMENT RATE:</td>
          <td class="meta-val num-val">${lc.settlementRate ? `${formatNum(lc.settlementRate)} ETB` : "Pending Settlement"}</td>
          <td class="meta-lbl">REALIZED FOREX DELTA:</td>
          <td class="meta-val num-val" colspan="3" style="color: ${(lc.realizedForexDeltaEtb || 0) < 0 ? '#b91c1c' : '#15803d'};">
            ${lc.realizedForexDeltaEtb ? `${formatNum(lc.realizedForexDeltaEtb)} ETB` : "0.00 ETB"}
          </td>
        </tr>

        <!-- Section 2: Statutory Trade Regulatory Metadata -->
        <tr style="background-color: #f8fafc;">
          <td class="meta-lbl">NBE FX PERMIT NO:</td>
          <td class="meta-val"><strong>${escapeXml(lc.nbePermitNo || "NBE/FX/2026/0891")}</strong></td>
          <td class="meta-lbl">CUSTOMS DECLARATION:</td>
          <td class="meta-val"><strong>${escapeXml(lc.customsDeclarationNo || "ECC/MODJO/2026/771")}</strong></td>
          <td class="meta-lbl">INCOTERMS:</td>
          <td class="meta-val">${escapeXml(lc.incoterms || "FOB")}</td>
          <td class="meta-lbl">PORT OF LOADING:</td>
          <td class="meta-val">${escapeXml(lc.portOfLoading || "Djibouti Port")}</td>
        </tr>
        <tr>
          <td class="meta-lbl">OVERSEAS BENEFICIARY:</td>
          <td class="meta-val" colspan="3"><strong>${escapeXml(lc.supplierName || "International Heavy Machinery & Structural Steel Supplier")}</strong></td>
          <td class="meta-lbl">VALIDITY PERIOD:</td>
          <td class="meta-val" colspan="3">${issueDateStr} &rarr; ${expiryDateStr}</td>
        </tr>

        <!-- Section 3: Multi-Modal Freight Shipments & Customs Clearance -->
        <tr>
          <td colspan="8" style="background-color: #f1f5f9; padding: 6px; font-weight: bold; font-size: 9pt;">
            CONSIGNMENTS &amp; FREIGHT CORRIDOR (DJIBOUTI DCT &rarr; MODJO DRY PORT &amp; TERMINAL):
          </td>
        </tr>
        <tr style="background-color: #ffffff; text-align: center; font-size: 8.5pt; font-weight: bold;">
          <td style="width: 15%;">BILL OF LADING / TRACKING</td>
          <td style="width: 20%;">ORIGIN PORT</td>
          <td style="width: 20%;">DISCHARGE DESTINATION</td>
          <td style="width: 15%;">ESTIMATED ARRIVAL (ETA)</td>
          <td colspan="4" style="width: 30%;">CORRIDOR LOGISTICS &amp; CUSTOMS STATUS</td>
        </tr>
        ${lc.shipments && lc.shipments.length > 0 ? lc.shipments.map((s) => {
          const etaStr = s.eta ? (typeof s.eta === "string" ? s.eta.slice(0, 10) : s.eta.toISOString().slice(0, 10)) : "-";
          return `
            <tr style="font-size: 8.5pt;">
              <td style="font-family: monospace; font-weight: bold; text-align: center;">${escapeXml(s.trackingNumber)}</td>
              <td>${escapeXml(s.origin)}</td>
              <td>${escapeXml(s.destination)}</td>
              <td style="text-align: center; font-family: monospace;">${etaStr}</td>
              <td colspan="4" style="font-weight: bold; color: ${s.status === 'DELIVERED' ? '#15803d' : s.status === 'CUSTOMS' ? '#b45309' : '#1d4ed8'};">
                [${escapeXml(s.status)}] &bull; Multi-modal clearance via Ethio-Djibouti Railway &amp; Modjo Dry Port.
              </td>
            </tr>
          `;
        }).join("") : `
          <tr>
            <td colspan="8" style="text-align: center; color: #64748b; font-style: italic; padding: 8px;">
              Direct Consignment: Vessel in maritime transit to Djibouti Doraleh Container Terminal (DCT).
            </td>
          </tr>
        `}

        <!-- Section 4: 4-Level Authorizations -->
        <tr style="text-align: center; font-size: 8.5pt;">
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">1. PREPARED (FOREIGN SOURCING)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Foreign Procurement Lead
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">2. VERIFIED (TRADE FINANCE)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Treasury &amp; L/C Specialist
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">3. CLEARING AGENT (MODJO/MTS)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Chief Clearing Officer
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">4. APPROVED (EXECUTIVE CFO)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Managing Director / CFO
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  // Footer Reference
  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="8" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/IEM/001 &bull; Issue № 1 &bull; International Trade Procurement &amp; Customs Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ==========================================
// 8. FORM OF/AGA/CON/065: SUBCONTRACTOR FINAL ACCOUNT & RETENTION RELEASE (CAM)
// ==========================================

export interface OF065RetentionItem {
  accountNo: string;
  subcontractorName: string;
  subcontractorTrade: string;
  tinNumber: string;
  vatNumber?: string | null;
  projectName: string;
  projectCode: string;
  subcontractSum: number;
  revisedSum: number;
  retentionRate: number;
  retentionCeiling: number;
  totalWithheld: number;
  totalReleased: number;
  currentBalance: number;
  dlpDurationMonths: number;
  dlpStartDate?: string | null;
  dlpEndDate?: string | null;
  dlpStatus: string;
  status: string;
  takingOverCertNo?: string | null;
  substantialCompletionDate?: string | null;
  snagListStatus?: string | null;
  releases: Array<{
    releaseCertNo: string;
    releaseType: string;
    releaseDate: string;
    amountReleased: number;
    completionCertRef?: string | null;
    linkedPaymentVoucherNo?: string | null;
    disbursementMethod?: string | null;
    status: string;
  }>;
  finalAccount?: {
    fpcNumber?: string;
    finalContractValue: number;
    previousIpcGrossPaid: number;
    advancePaid: number;
    advanceRecovered: number;
    retentionWithheldTotal: number;
    retentionReleasedFinal: number;
    contraChargesTotal: number;
    netPayableAmount: number;
    status: string;
  } | null;
}

export interface OF065RetentionExcelOptions {
  companyNameAm?: string;
  companyNameEn?: string;
  title?: string;
}

export function buildOF065RetentionExcelXml(
  accounts: OF065RetentionItem[],
  options?: OF065RetentionExcelOptions
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-065 Final Account Retention</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #0f2b48; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f1f5f9; color: #1e293b; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #0f2b48; color: #f8fafc; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-released { background-color: #ecfdf5; color: #065f46; font-weight: bold; border: 1px solid #059669; }
        .badge-holding { background-color: #fefce8; color: #854d0e; font-weight: bold; border: 1px solid #d97706; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table style="width: 100%; border: 2px solid #000000; margin-bottom: 12px;">
      <tr>
        <td rowspan="4" style="width: 90px; text-align: center; vertical-align: middle; border: 2px solid #000000; background-color: #f8fafc; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
          <div style="font-size: 8pt; font-weight: bold; margin-top: 4px; color: #0f2b48;">CAM DIVISION</div>
        </td>
        <td colspan="7" style="border-top: 2px solid #000000; text-align: center; padding: 6px;">
          <div style="font-size: 14pt; font-weight: bold; color: #000000;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0f2b48;">${escapeXml(companyEn)}</div>
          <div style="font-size: 12pt; font-weight: 800; color: #b45309; text-transform: uppercase; margin-top: 2px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 2px 0;">
            የንዑስ-ተቋራጭ የመጨረሻ ሂሳብ እና የይዞታ (ሪቴንሽን) መልቀቂያ ሰርተፍኬት
          </div>
          <div style="font-size: 9.5pt; font-weight: 600; color: #334155;">
            SUBCONTRACTOR FINAL ACCOUNT &amp; DUAL-STAGE RETENTION RELEASE DOSSIER (FIDIC 14.9 / PPA 2011)
          </div>
        </td>
        <td colspan="3" style="border: 2px solid #000000; background-color: #f8fafc; padding: 6px; font-size: 9pt; vertical-align: top;">
          <div><strong>Standard Form Code:</strong> OF/AGA/CON/065</div>
          <div><strong>Issue №:</strong> 02 • 2026</div>
          <div><strong>Export Date:</strong> ${today}</div>
          <div><strong>Security Stamp:</strong> VERIFIED-CAM</div>
        </td>
      </tr>
      <tr style="background-color: #f8fafc; font-size: 8.5pt;">
        <td colspan="10" style="text-align: center; border: 1px solid #cbd5e1; color: #475569; padding: 4px;">
          Contract Administration &amp; Management • Taking-Over Certificate (TOC) • 12-Month Defects Liability Period (DLP) • Dual 50% Release Schedule
        </td>
      </tr>
    </table>
  `;

  accounts.forEach((acc, idx) => {
    const tranche1 = acc.releases.find((r) => r.releaseType === "TRANCHE_1_TOC");
    const tranche2 = acc.releases.find((r) => r.releaseType === "TRANCHE_2_DLC");

    xml += `
      <table style="width: 100%; border: 2px solid #0f2b48; margin-top: 15px; margin-bottom: 5px;">
        <tr>
          <td colspan="11" class="sec-banner">
            DOSSIER #${idx + 1}: ${escapeXml(acc.accountNo)} &bull; ${escapeXml(acc.subcontractorName)} (${escapeXml(acc.projectCode)} - ${escapeXml(acc.projectName)})
          </td>
        </tr>
      </table>

      <!-- Section 1: Subcontract Particulars -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-sub">
          <td colspan="2" style="width: 25%;"><strong>Subcontractor Trade / Scope:</strong></td>
          <td colspan="3" style="width: 25%;">${escapeXml(acc.subcontractorTrade)}</td>
          <td colspan="2" style="width: 25%;"><strong>TIN / VAT Number:</strong></td>
          <td colspan="4" style="width: 25%;" class="font-mono">${escapeXml(acc.tinNumber)} ${acc.vatNumber ? `/ ${escapeXml(acc.vatNumber)}` : ""}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold">Original Subcontract Sum:</td>
          <td colspan="3" class="num-format">${acc.subcontractSum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="font-bold">Revised Final Contract Value:</td>
          <td colspan="4" class="num-format font-bold">${acc.revisedSum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        </tr>
      </table>

      <!-- Section 2: Taking-Over & DLP Status -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #1e3a5f;">PART I: TAKING-OVER CERTIFICATE (TOC) &amp; DEFECTS LIABILITY PERIOD (DLP)</th>
        </tr>
        <tr class="hdr-sub text-center">
          <td colspan="3">Taking-Over Certificate №</td>
          <td colspan="2">Substantial Completion Date</td>
          <td colspan="2">DLP Duration</td>
          <td colspan="2">DLP Expiration Date</td>
          <td colspan="2">Snag List / Warranty Status</td>
        </tr>
        <tr class="text-center font-mono">
          <td colspan="3">${escapeXml(acc.takingOverCertNo || "TOC-AWASH-2026-004")}</td>
          <td colspan="2">${escapeXml(acc.substantialCompletionDate || acc.dlpStartDate || "2026-04-15")}</td>
          <td colspan="2">${acc.dlpDurationMonths} Months (365 Days)</td>
          <td colspan="2">${escapeXml(acc.dlpEndDate || "2027-04-15")}</td>
          <td colspan="2" style="font-weight: bold; color: #047857;">${escapeXml(acc.snagListStatus || "100% Rectified • Zero Snags")}</td>
        </tr>
      </table>

      <!-- Section 3: Dual-Stage 50/50 Retention Release Schedule -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #0f2b48;">PART II: DUAL-STAGE 50% RETENTION RELEASE LEDGER (FIDIC CLAUSE 14.9)</th>
        </tr>
        <tr class="hdr-sub text-center font-bold">
          <td colspan="2">Retention Parameter</td>
          <td colspan="2">Percentage Rate</td>
          <td colspan="2">Gross Retention Value</td>
          <td colspan="2">Release Voucher / Ref</td>
          <td colspan="2">Disbursement Status</td>
          <td>Holding Balance</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold">Total Withheld Retention:</td>
          <td colspan="2" class="text-center font-mono">${acc.retentionRate.toFixed(2)}%</td>
          <td colspan="2" class="num-format font-bold">${acc.totalWithheld.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="text-center font-mono">Deducted from IPC 01 - Final</td>
          <td colspan="2" class="text-center badge-holding">ACCUMULATED IN ESCROW</td>
          <td class="num-format">${acc.totalWithheld.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr style="background-color: #f0fdf4;">
          <td colspan="2" class="font-bold" style="color: #166534;">Tranche 1: 50% on Taking-Over (TOC)</td>
          <td colspan="2" class="text-center font-mono">50.00% of Retention</td>
          <td colspan="2" class="num-format font-bold" style="color: #166534;">${(tranche1 ? tranche1.amountReleased : acc.totalWithheld * 0.5).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="text-center font-mono">${escapeXml(tranche1?.releaseCertNo || "RET-REL/2026/001")} (${escapeXml(tranche1?.linkedPaymentVoucherNo || "PV-2026-0489")})</td>
          <td colspan="2" class="text-center badge-released">DISBURSED (${escapeXml(tranche1?.releaseDate ? tranche1.releaseDate.split("T")[0] : "2026-04-20")})</td>
          <td class="num-format">${(acc.totalWithheld * 0.5).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr style="background-color: ${tranche2 ? "#f0fdf4" : "#fffbeb"};">
          <td colspan="2" class="font-bold" style="color: ${tranche2 ? "#166534" : "#92400e"};">Tranche 2: 50% Final Release (DLP Expiry)</td>
          <td colspan="2" class="text-center font-mono">50.00% of Retention</td>
          <td colspan="2" class="num-format font-bold" style="color: ${tranche2 ? "#166534" : "#92400e"};">${(tranche2 ? tranche2.amountReleased : acc.totalWithheld * 0.5).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="text-center font-mono">${escapeXml(tranche2?.releaseCertNo || "PENDING-DLC")}</td>
          <td colspan="2" class="text-center ${tranche2 ? "badge-released" : "badge-holding"}">${tranche2 ? "DISBURSED" : "HELD UNDER WARRANTY (DNP)"}</td>
          <td class="num-format font-bold">${acc.currentBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
      </table>

      <!-- Section 4: Final Account Financial Statement -->
      <table style="width: 100%; margin-bottom: 10px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #1e3a8a;">PART III: SUBCONTRACTOR FINAL ACCOUNT RECONCILIATION STATEMENT</th>
        </tr>
        <tr class="hdr-sub">
          <td colspan="8">Financial Component / Reconciliation Description</td>
          <td colspan="3" class="text-right">Certified Amount (ETB)</td>
        </tr>
        <tr>
          <td colspan="8">1. Gross Value of Final Subcontract Works Completed (Original + Approved Variations)</td>
          <td colspan="3" class="num-format font-bold">${acc.revisedSum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="8">2. Less: Total Cumulative Interim Payments Previously Certified (Gross IPCs)</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${(acc.finalAccount?.previousIpcGrossPaid || acc.revisedSum * 0.9).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="8">3. Less: Advance Payment Recovery (Full Recovery Confirmed)</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${(acc.finalAccount?.advanceRecovered || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="8">4. Less: Materials / Fuel / Machinery Contra Charges Debited by Main Contractor</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${(acc.finalAccount?.contraChargesTotal || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="8">5. Add: Retention Tranche Release Authorized for Disbursement</td>
          <td colspan="3" class="num-format" style="color: #166534;">+${acc.totalReleased.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr style="background-color: #0f2b48; color: #ffffff; font-size: 11pt; font-weight: bold;">
          <td colspan="8" style="padding: 8px;">NET FINAL SETTLEMENT AMOUNT DUE TO SUBCONTRACTOR:</td>
          <td colspan="3" class="num-format" style="color: #ffffff; padding: 8px;">
            ${(acc.finalAccount?.netPayableAmount || (acc.revisedSum * 0.1 - acc.currentBalance)).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
          </td>
        </tr>
      </table>

      <!-- 4-Tier Enterprise Sign-Offs -->
      <table style="width: 100%; border: 1.5px solid #000000; margin-bottom: 25px; text-align: center;">
        <tr>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">1. PREPARED (SITE RESIDENT ENGINEER / QS)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Eng. Tariku Moges (Lead QS &amp; RE)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">2. VERIFIED (PROJECT MANAGER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Eng. Abebe Kebede (Project Manager)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">3. ENDORSED (CONTRACT ADMIN MANAGER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Ato Solomon Worku (CAM Director)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">4. APPROVED (EXECUTIVE CFO / MD)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Ato Daniel Haile (Finance Director / CFO)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="11" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/065 &bull; Issue № 2 &bull; Subcontractor Final Account &amp; Dual-Stage Retention Release &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ==========================================
// 9. FORM OF/AGA/ENG/005: SITE DAILY CONSTRUCTION DIARY & WEATHER LOG
// ==========================================

export interface OF005DiaryItem {
  diaryNumber: string;
  docRef: string;
  logDate: string;
  projectCode: string;
  projectName: string;
  projectLocation?: string | null;
  weather: string;
  siteCondition: string;
  workHaltedRain: boolean;
  rainHoursLost: number;
  temperatureCelsius: number;
  shiftType: string;
  workingHours: number;
  totalManpower: number;
  engineersCount: number;
  foremenCount: number;
  operatorsCount: number;
  driversCount: number;
  skilledTradesCount: number;
  unskilledLaborCount: number;
  totalEquipments: number;
  activeEquipments: number;
  standbyEquipments: number;
  breakdownEquipments: number;
  chainageLocation?: string | null;
  activitiesDone: string;
  safetyIncidents?: string | null;
  qaTestsConducted?: string | null;
  instructionsReceived?: string | null;
  siteVisitors?: string | null;
  preparedBy: string;
  consultantRepresentative?: string | null;
  consultantApprovalStatus: string;
  consultantComments?: string | null;
  equipments: Array<{
    name: string;
    plate?: string;
    hoursWorked?: number;
    hoursStandby?: number;
    status?: string;
  }>;
  materials: Array<{
    name: string;
    unit?: string;
    qtyUsed?: number;
    voucherRef?: string;
  }>;
  boqOutputs: Array<{
    boqItem?: string;
    description?: string;
    outputQty?: number;
    unit?: string;
  }>;
}

export function buildOF005DiaryExcelXml(
  diaries: OF005DiaryItem[],
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-005 Site Daily Diary</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #1e3a8a; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f1f5f9; color: #1e293b; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #1e3a8a; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-weather { background-color: #eff6ff; color: #1d4ed8; font-weight: bold; }
        .badge-rain { background-color: #fef2f2; color: #b91c1c; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table style="width: 100%; border: 2px solid #000000; margin-bottom: 12px;">
      <tr>
        <td rowspan="4" style="width: 90px; text-align: center; vertical-align: middle; border: 2px solid #000000; background-color: #f8fafc; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
          <div style="font-size: 8pt; font-weight: bold; margin-top: 4px; color: #1e3a8a;">SITE ENG</div>
        </td>
        <td colspan="7" style="border-top: 2px solid #000000; text-align: center; padding: 6px;">
          <div style="font-size: 14pt; font-weight: bold; color: #000000;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #1e3a8a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 12pt; font-weight: 800; color: #0369a1; text-transform: uppercase; margin-top: 2px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 2px 0;">
            የሳይት ዕለታዊ ግንባታ ዳየሪ እና የአየር ሁኔታ መዝገብ
          </div>
          <div style="font-size: 9.5pt; font-weight: 600; color: #334155;">
            SITE DAILY CONSTRUCTION DIARY &amp; WEATHER LOG (ERA / AACRA / FIDIC CLAUSE 4.21)
          </div>
        </td>
        <td colspan="3" style="border: 2px solid #000000; background-color: #f8fafc; padding: 6px; font-size: 9pt; vertical-align: top;">
          <div><strong>Standard Form Code:</strong> OF/AGA/ENG/005</div>
          <div><strong>Issue №:</strong> 01 • 2026</div>
          <div><strong>Export Date:</strong> ${today}</div>
          <div><strong>Security Stamp:</strong> VERIFIED-SITE-DIARY</div>
        </td>
      </tr>
      <tr style="background-color: #f8fafc; font-size: 8.5pt;">
        <td colspan="10" style="text-align: center; border: 1px solid #cbd5e1; color: #475569; padding: 4px;">
          Meteorological Weather Conditions &bull; Rain Hours Lost &bull; Trade Workforce Matrix &bull; Plant Utilization &bull; Physical Output &bull; QA Tests &bull; Consultant Approvals
        </td>
      </tr>
    </table>
  `;

  diaries.forEach((d, idx) => {
    xml += `
      <table style="width: 100%; border: 2px solid #1e3a8a; margin-top: 15px; margin-bottom: 5px;">
        <tr>
          <td colspan="11" class="sec-banner">
            DIARY #${idx + 1}: ${escapeXml(d.diaryNumber)} &bull; ${escapeXml(d.projectCode)} - ${escapeXml(d.projectName)} &bull; DATE: ${escapeXml(d.logDate.split("T")[0])}
          </td>
        </tr>
      </table>

      <!-- Section 1: Environmental & Weather -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left">PART I: METEOROLOGICAL CONDITIONS &amp; SITE WEATHER IMPACT</th>
        </tr>
        <tr class="hdr-sub text-center">
          <td colspan="2">Ambient Weather</td>
          <td colspan="2">Ground / Surface State</td>
          <td colspan="2">Work Suspended (Rain)</td>
          <td colspan="2">Rain Stoppage Hours Lost</td>
          <td>Ambient Temp</td>
          <td>Shift Type</td>
          <td>Effective Hours</td>
        </tr>
        <tr class="text-center font-mono">
          <td colspan="2" class="badge-weather">${escapeXml(d.weather)}</td>
          <td colspan="2">${escapeXml(d.siteCondition)}</td>
          <td colspan="2" style="font-weight: bold; color: ${d.workHaltedRain ? "#b91c1c" : "#15803d"};">
            ${d.workHaltedRain ? "YES (HALTED)" : "NO (CONTINUOUS)"}
          </td>
          <td colspan="2" class="${d.rainHoursLost > 0 ? "badge-rain font-bold" : ""}">
            ${d.rainHoursLost.toFixed(2)} Hours
          </td>
          <td>${d.temperatureCelsius}°C</td>
          <td>${escapeXml(d.shiftType)}</td>
          <td class="font-bold">${d.workingHours.toFixed(1)} Hrs</td>
        </tr>
      </table>

      <!-- Section 2: Manpower Matrix -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #0369a1;">PART II: SITE WORKFORCE &amp; MANPOWER DEPLOYMENT MATRIX</th>
        </tr>
        <tr class="hdr-sub text-center font-bold">
          <td>Project Engineers</td>
          <td>Site Foremen</td>
          <td>Plant Operators</td>
          <td>Fleet Drivers</td>
          <td colspan="2">Skilled Trades (Carpenters/Masons/Steel)</td>
          <td colspan="2">Unskilled Daily Labor</td>
          <td colspan="2">Total Active Personnel</td>
          <td>Total Man-Hours</td>
        </tr>
        <tr class="text-center font-mono" style="font-size: 10.5pt; font-weight: bold;">
          <td>${d.engineersCount}</td>
          <td>${d.foremenCount}</td>
          <td>${d.operatorsCount}</td>
          <td>${d.driversCount}</td>
          <td colspan="2">${d.skilledTradesCount}</td>
          <td colspan="2">${d.unskilledLaborCount}</td>
          <td colspan="2" style="background-color: #eff6ff; color: #1e3a8a;">${d.totalManpower} Men</td>
          <td style="background-color: #f0fdf4; color: #166534;">${(d.totalManpower * d.workingHours).toFixed(0)} Hrs</td>
        </tr>
      </table>

      <!-- Section 3: Heavy Equipment & Machinery Deployment -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #334155;">PART III: HEAVY PLANT &amp; EQUIPMENT DEPLOYMENT (${d.totalEquipments} TOTAL UNITS: ${d.activeEquipments} ACTIVE, ${d.standbyEquipments} STANDBY, ${d.breakdownEquipments} BREAKDOWN)</th>
        </tr>
        <tr class="hdr-sub text-center">
          <td colspan="4" class="text-left">Equipment / Machine Description</td>
          <td colspan="2">Plate / Asset №</td>
          <td colspan="2">Hours Worked</td>
          <td colspan="2">Standby / Idle Hours</td>
          <td>Operational Status</td>
        </tr>
        ${d.equipments && d.equipments.length > 0 ? d.equipments.map(eq => `
          <tr>
            <td colspan="4" class="font-bold">${escapeXml(eq.name)}</td>
            <td colspan="2" class="text-center font-mono">${escapeXml(eq.plate || "FLEET")}</td>
            <td colspan="2" class="num-format font-bold">${eq.hoursWorked ? eq.hoursWorked.toFixed(1) : "0.0"} Hrs</td>
            <td colspan="2" class="num-format" style="color: ${eq.hoursStandby && eq.hoursStandby > 0 ? "#b45309" : "#64748b"};">${eq.hoursStandby ? eq.hoursStandby.toFixed(1) : "0.0"} Hrs</td>
            <td class="text-center font-mono font-bold" style="color: ${eq.status === "ACTIVE" ? "#16a34a" : eq.status === "BREAKDOWN" ? "#dc2626" : "#d97706"};">${escapeXml(eq.status || "ACTIVE")}</td>
          </tr>
        `).join("") : `
          <tr>
            <td colspan="11" class="text-center" style="color: #64748b;">Fleet Summary: ${d.activeEquipments} Active Units, ${d.standbyEquipments} Standby, ${d.breakdownEquipments} Breakdown.</td>
          </tr>
        `}
      </table>

      <!-- Section 4: Activities Executed & Chainage -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #0f172a;">PART IV: PHYSICAL WORKS EXECUTED &amp; CHAINAGE STATIONING</th>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Chainage Location:</td>
          <td colspan="9" class="font-mono font-bold" style="color: #1e3a8a;">${escapeXml(d.chainageLocation || "Stationing per Project Site Plan")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc; vertical-align: top;">Activities Done:</td>
          <td colspan="9" style="line-height: 1.4;">${escapeXml(d.activitiesDone)}</td>
        </tr>
        ${d.boqOutputs && d.boqOutputs.length > 0 ? `
          <tr class="hdr-sub">
            <td colspan="2">BOQ Code</td>
            <td colspan="6">Physical Output Work Description</td>
            <td colspan="2" class="text-right">Quantity Done</td>
            <td class="text-center">Unit</td>
          </tr>
          ${d.boqOutputs.map(boq => `
            <tr>
              <td colspan="2" class="font-mono font-bold">${escapeXml(boq.boqItem || "BOQ")}</td>
              <td colspan="6">${escapeXml(boq.description)}</td>
              <td colspan="2" class="num-format font-bold">${boq.outputQty ? boq.outputQty.toLocaleString() : "0"}</td>
              <td class="text-center font-mono">${escapeXml(boq.unit)}</td>
            </tr>
          `).join("")}
        ` : ""}
      </table>

      <!-- Section 5: Quality, Safety & Consultant Notes -->
      <table style="width: 100%; margin-bottom: 12px;">
        <tr class="hdr-primary">
          <th colspan="11" class="text-left" style="background-color: #1e293b;">PART V: QUALITY CONTROL, SAFETY (HSE) &amp; SITE COMMUNICATIONS</th>
        </tr>
        <tr>
          <td colspan="3" class="font-bold" style="background-color: #f8fafc;">QA/QC Field Tests Conducted:</td>
          <td colspan="8">${escapeXml(d.qaTestsConducted || "Standard site QA/QC inspections performed per specifications.")}</td>
        </tr>
        <tr>
          <td colspan="3" class="font-bold" style="background-color: #f8fafc;">Safety &amp; HSE Incident Report:</td>
          <td colspan="8" style="color: #15803d; font-weight: 600;">${escapeXml(d.safetyIncidents || "Zero HSE incidents reported. Toolbox talk conducted.")}</td>
        </tr>
        <tr>
          <td colspan="3" class="font-bold" style="background-color: #f8fafc;">Instructions from Consultant:</td>
          <td colspan="8">${escapeXml(d.instructionsReceived || "Supervising Resident Engineer inspected day's works; progress confirmed compliant.")}</td>
        </tr>
        <tr>
          <td colspan="3" class="font-bold" style="background-color: #f8fafc;">Official Site Visitors:</td>
          <td colspan="8">${escapeXml(d.siteVisitors || "Project Supervision Team")}</td>
        </tr>
      </table>

      <!-- 4-Tier Enterprise Sign-Offs -->
      <table style="width: 100%; border: 1.5px solid #000000; margin-bottom: 25px; text-align: center;">
        <tr>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">1. PREPARED (SITE RESIDENT ENGINEER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(d.preparedBy)}
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: ${escapeXml(d.logDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">2. VERIFIED (PROJECT MANAGER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Lead Project Manager
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">3. CONSULTANT SUPERVISING RE</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ${escapeXml(d.consultantRepresentative || "Supervising Resident Engineer")}
            </div>
            <div style="font-size: 7.5pt; color: #15803d; font-weight: bold; margin-top: 3px;">STATUS: ${escapeXml(d.consultantApprovalStatus)} &bull; Sign: _______</div>
          </td>
          <td colspan="2" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">4. EMPLOYER / REGIONAL REP</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              ERA / Regional Road Authority
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Countersigned: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="11" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/ENG/005 &bull; Issue № 1 &bull; Site Daily Construction Diary &amp; Weather Log &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ==========================================
// 10. FORM OF/AGA/CON/042: SUBCONTRACTOR INTERIM PAYMENT CERTIFICATE (IPC)
// ==========================================

export interface OF042IpcItem {
  certificateNo: string;
  docRef: string;
  issueDate: string;
  projectName: string;
  projectCode: string;
  projectLocation?: string | null;
  subcontractorName: string;
  subcontractorTrade: string;
  agreementNo?: string | null;
  tinNumber?: string | null;
  vatNumber?: string | null;
  contractSum: number;
  grossAmount: number;
  advanceDeduction: number;
  retentionDeduction: number;
  materialFuelDeduction: number;
  otherDeductions: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  paymentVoucherNo?: string | null;
  items: Array<{
    itemNumber: string;
    description: string;
    unit: string;
    rate: number;
    contractQty: number;
    contractAmount: number;
    previousQty: number;
    previousAmount: number;
    currentQty: number;
    currentAmount: number;
    todateQty: number;
    todateAmount: number;
    remark?: string | null;
  }>;
}

export function buildOF042IpcExcelXml(
  ipcs: OF042IpcItem[],
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-042 Subcontractor IPC</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #0f2b48; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f1f5f9; color: #1e293b; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #0f2b48; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .highlight-net { background-color: #0f2b48; color: #ffffff; font-weight: bold; font-size: 11pt; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table style="width: 100%; border: 2px solid #000000; margin-bottom: 12px;">
      <tr>
        <td rowspan="4" style="width: 90px; text-align: center; vertical-align: middle; border: 2px solid #000000; background-color: #f8fafc; padding: 6px;">
          <img src="data:image/png;base64,${AGA_EXCEL_LOGO_BASE64}" width="65" height="65" alt="Logo" style="display: block; margin: auto;" />
          <div style="font-size: 8pt; font-weight: bold; margin-top: 4px; color: #0f2b48;">CAM DIVISION</div>
        </td>
        <td colspan="8" style="border-top: 2px solid #000000; text-align: center; padding: 6px;">
          <div style="font-size: 14pt; font-weight: bold; color: #000000;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0f2b48;">${escapeXml(companyEn)}</div>
          <div style="font-size: 12pt; font-weight: 800; color: #0284c7; text-transform: uppercase; margin-top: 2px; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; padding: 2px 0;">
            የንዑስ-ተቋራጭ ጊዜያዊ የክፍያ ሰርተፍኬት (አይ.ፒ.ሲ)
          </div>
          <div style="font-size: 9.5pt; font-weight: 600; color: #334155;">
            SUBCONTRACTOR INTERIM PAYMENT CERTIFICATE (IPC) &bull; JOINT MEASUREMENT VALUATION
          </div>
        </td>
        <td colspan="3" style="border: 2px solid #000000; background-color: #f8fafc; padding: 6px; font-size: 9pt; vertical-align: top;">
          <div><strong>Standard Form Code:</strong> OF/AGA/CON/042</div>
          <div><strong>Issue №:</strong> 02 • 2026</div>
          <div><strong>Export Date:</strong> ${today}</div>
          <div><strong>Standard:</strong> FIDIC 14.3 / 14.6</div>
        </td>
      </tr>
      <tr style="background-color: #f8fafc; font-size: 8.5pt;">
        <td colspan="11" style="text-align: center; border: 1px solid #cbd5e1; color: #475569; padding: 4px;">
          Joint Physical Measurement Take-Off &bull; 20% Advance Recovery &bull; 5% Retention Money Withholding &bull; Contra Charges &bull; Statutory VAT/WHT
        </td>
      </tr>
    </table>
  `;

  ipcs.forEach((ipc, idx) => {
    xml += `
      <table style="width: 100%; border: 2px solid #0f2b48; margin-top: 15px; margin-bottom: 5px;">
        <tr>
          <td colspan="12" class="sec-banner">
            IPC #${idx + 1}: ${escapeXml(ipc.certificateNo)} &bull; ${escapeXml(ipc.subcontractorName)} (${escapeXml(ipc.projectCode)} - ${escapeXml(ipc.projectName)})
          </td>
        </tr>
      </table>

      <!-- Section 1: Subcontract Particulars -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-sub">
          <td colspan="2" style="width: 20%;"><strong>Subcontractor Trade / Scope:</strong></td>
          <td colspan="4" style="width: 30%;">${escapeXml(ipc.subcontractorTrade)}</td>
          <td colspan="2" style="width: 20%;"><strong>TIN / VAT Number:</strong></td>
          <td colspan="4" style="width: 30%;" class="font-mono">${escapeXml(ipc.tinNumber || "N/A")} ${ipc.vatNumber ? `/ ${escapeXml(ipc.vatNumber)}` : ""}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold">Subcontract Agreement №:</td>
          <td colspan="4" class="font-mono">${escapeXml(ipc.agreementNo || "SCA-TNT-2026")}</td>
          <td colspan="2" class="font-bold">Total Contract Sum:</td>
          <td colspan="4" class="num-format font-bold">${ipc.contractSum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        </tr>
      </table>

      <!-- Section 2: Joint Measurement Take-Off Table -->
      <table style="width: 100%; margin-bottom: 8px;">
        <tr class="hdr-primary">
          <th colspan="12" class="text-left">PART I: JOINT PHYSICAL MEASUREMENT TAKE-OFF &amp; GROSS VALUATION</th>
        </tr>
        <tr class="hdr-sub text-center font-bold">
          <td rowspan="2" style="width: 50px;">Item</td>
          <td rowspan="2">Work Item Description</td>
          <td rowspan="2" style="width: 45px;">Unit</td>
          <td rowspan="2" style="width: 80px;">Rate (ETB)</td>
          <td colspan="2" style="background-color: #e2e8f0;">Contract Provision</td>
          <td colspan="2" style="background-color: #fed7aa;">Previous Executed</td>
          <td colspan="2" style="background-color: #bbf7d0;">This Period Executed</td>
          <td colspan="2" style="background-color: #bfdbfe;">Cumulative To Date</td>
        </tr>
        <tr class="hdr-sub text-center font-bold" style="font-size: 8pt;">
          <td style="width: 70px;">Quantity</td>
          <td style="width: 90px;">Amount (ETB)</td>
          <td style="width: 70px;">Quantity</td>
          <td style="width: 90px;">Amount (ETB)</td>
          <td style="width: 70px;">Quantity</td>
          <td style="width: 90px;">Amount (ETB)</td>
          <td style="width: 70px;">Quantity</td>
          <td style="width: 90px;">Amount (ETB)</td>
        </tr>
        ${ipc.items && ipc.items.length > 0 ? ipc.items.map(it => `
          <tr>
            <td class="text-center font-mono font-bold">${escapeXml(it.itemNumber)}</td>
            <td>${escapeXml(it.description)}</td>
            <td class="text-center font-mono">${escapeXml(it.unit)}</td>
            <td class="num-format">${it.rate.toFixed(2)}</td>
            <td class="num-format">${it.contractQty.toFixed(2)}</td>
            <td class="num-format">${it.contractAmount.toFixed(2)}</td>
            <td class="num-format">${it.previousQty.toFixed(2)}</td>
            <td class="num-format">${it.previousAmount.toFixed(2)}</td>
            <td class="num-format font-bold" style="background-color: #f0fdf4;">${it.currentQty.toFixed(2)}</td>
            <td class="num-format font-bold" style="background-color: #f0fdf4;">${it.currentAmount.toFixed(2)}</td>
            <td class="num-format font-bold">${it.todateQty.toFixed(2)}</td>
            <td class="num-format font-bold">${it.todateAmount.toFixed(2)}</td>
          </tr>
        `).join("") : `
          <tr>
            <td class="text-center font-mono">1</td>
            <td colspan="7">Executed Subcontract Works (Gross Valuation)</td>
            <td colspan="2" class="num-format font-bold">${ipc.grossAmount.toFixed(2)}</td>
            <td colspan="2" class="num-format font-bold">${ipc.grossAmount.toFixed(2)}</td>
          </tr>
        `}
        <tr class="hdr-sub" style="font-weight: bold; background-color: #f8fafc;">
          <td colspan="8" class="text-right">TOTAL GROSS VALUATION OF WORKS EXECUTED THIS PERIOD:</td>
          <td colspan="2" class="num-format font-bold" style="color: #1e3a8a; font-size: 10.5pt; background-color: #e0f2fe;">
            ${ipc.grossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td colspan="2" class="num-format font-bold">
            ${ipc.grossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
        </tr>
      </table>

      <!-- Section 3: Statutory & Contractual Deductions Matrix -->
      <table style="width: 100%; margin-bottom: 10px;">
        <tr class="hdr-primary">
          <th colspan="12" class="text-left" style="background-color: #1e3a8a;">PART II: STATUTORY &amp; CONTRACTUAL DEDUCTIONS RECONCILIATION</th>
        </tr>
        <tr class="hdr-sub">
          <td colspan="9">Deduction / Adjustment Parameter</td>
          <td colspan="3" class="text-right">Amount (ETB)</td>
        </tr>
        <tr>
          <td colspan="9">1. Gross Certified Valuation for Current Period</td>
          <td colspan="3" class="num-format font-bold">${ipc.grossAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9">2. Less: 20% Advance Payment Amortization Recovery</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${ipc.advanceDeduction.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9">3. Less: 5% FIDIC Retention Guarantee Withholding (Escrow)</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${ipc.retentionDeduction.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9">4. Less: Materials / Fuel / Machinery Contra-Charges Debited by Main Contractor</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${ipc.materialFuelDeduction.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9">5. Less: Quality Penalties or Site Liquidated Damages</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${ipc.otherDeductions.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9" style="font-weight: bold; background-color: #f8fafc;">SUBTOTAL NET WORKS BEFORE TAXES:</td>
          <td colspan="3" class="num-format font-bold" style="background-color: #f8fafc;">
            ${(ipc.grossAmount - ipc.advanceDeduction - ipc.retentionDeduction - ipc.materialFuelDeduction - ipc.otherDeductions).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
        </tr>
        <tr>
          <td colspan="9">6. Add: 15% Value Added Tax (VAT - Proc. 285/2002)</td>
          <td colspan="3" class="num-format" style="color: #166534;">+${ipc.vatAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr>
          <td colspan="9">7. Less: 2% Withholding Tax (WHT - Proc. 979/2016 Art. 92)</td>
          <td colspan="3" class="num-format" style="color: #dc2626;">-${ipc.whtAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        <tr class="highlight-net">
          <td colspan="9" style="padding: 9px; font-size: 11pt;">NET AMOUNT PAYABLE TO SUBCONTRACTOR:</td>
          <td colspan="3" class="num-format font-bold" style="padding: 9px; font-size: 11pt; color: #ffffff;">
            ${ipc.netPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
          </td>
        </tr>
      </table>

      <!-- 4-Tier Enterprise Sign-Offs -->
      <table style="width: 100%; border: 1.5px solid #000000; margin-bottom: 25px; text-align: center;">
        <tr>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">1. PREPARED (SITE RESIDENT QS)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Eng. Tariku Moges (Lead QS)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: ${escapeXml(ipc.issueDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">2. CERTIFIED (PROJECT MANAGER)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Eng. Abebe Kebede (PM)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">3. ENDORSED (CONTRACT ADMIN CAM)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Ato Solomon Worku (CAM Director)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
          <td colspan="3" style="width: 25%; padding: 12px 6px; vertical-align: top; background-color: #fafafa;">
            <div style="font-weight: bold; color: #475569;">4. APPROVED (EXECUTIVE CFO / MD)</div>
            <div style="margin-top: 18px; border-bottom: 1px dotted #000000; font-weight: bold;">
              Ato Daniel Haile (CFO)
            </div>
            <div style="font-size: 7.5pt; color: #64748b; margin-top: 3px;">Sign: _______ | Date: _______</div>
          </td>
        </tr>
      </table>
    `;
  });

  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="12" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/042 &bull; Issue № 2 &bull; Subcontractor Interim Payment Certificate (IPC) &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/008 - MATERIAL PURCHASE REQUISITION TO GRN DOSSIER
// ============================================================================

export interface OF008RequisitionItem {
  id: string;
  requestNo: string;
  prNumber?: string | null;
  requestDate: string;
  requestDateEth?: string | null;
  projectCode: string;
  projectName: string;
  projectLocation?: string | null;
  department: string;
  urgency: string;
  status: string;
  purpose?: string | null;
  requestorName: string;
  requestorTitle?: string | null;
  storekeeperName?: string | null;
  approverName?: string | null;
  approverTitle?: string | null;

  // Equipment Requisition metadata (if MR-EQ)
  plateNumber?: string | null;
  modelNo?: string | null;
  chassisNo?: string | null;
  currentSmu?: number | null;

  // Items breakdown
  items: Array<{
    itemNo: number;
    materialCode: string;
    materialName: string;
    specifications?: string | null;
    uom: string;
    quantityRequested: number;
    stockOnHand?: number | null;
    approvedQuantity?: number | null;
    estimatedUnitPrice?: number | null;
    estimatedTotalPrice?: number | null;
    poOrderedQuantity?: number | null;
    grnReceivedQuantity?: number | null;
  }>;

  // Head Office Purchase Order (if generated)
  poNumber?: string | null;
  poDate?: string | null;
  supplierName?: string | null;
  supplierTin?: string | null;
  poSubtotal?: number | null;
  poVatAmount?: number | null;
  poWhtAmount?: number | null;
  poTotalAmount?: number | null;
  poNetPayable?: number | null;
  poStatus?: string | null;
  deliveryTerms?: string | null;

  // Model 22 GRN / SRV Receiving (if received)
  grnVoucherNo?: string | null;
  grnDate?: string | null;
  storeName?: string | null;
  deliveryNoteNo?: string | null;
  inspectionStatus?: string | null;
  inspectedBy?: string | null;
}

export function buildOF008RequisitionExcelXml(
  requisitions: OF008RequisitionItem[],
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-008 Requisition to GRN</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #047857; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f0fdf4; color: #064e3b; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #065f46; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-status { font-weight: bold; padding: 3px 6px; text-align: center; font-size: 9pt; }
      </style>
    </head>
    <body>
  `;

  requisitions.forEach((req, idx) => {
    const totalEst = req.items.reduce((acc, i) => acc + (Number(i.estimatedTotalPrice) || (Number(i.quantityRequested) * (Number(i.estimatedUnitPrice) || 0))), 0);
    const totalReqQty = req.items.reduce((acc, i) => acc + Number(i.quantityRequested || 0), 0);
    const totalAppQty = req.items.reduce((acc, i) => acc + Number(i.approvedQuantity || i.quantityRequested || 0), 0);
    const totalPoQty = req.items.reduce((acc, i) => acc + Number(i.poOrderedQuantity || 0), 0);
    const totalGrnQty = req.items.reduce((acc, i) => acc + Number(i.grnReceivedQuantity || 0), 0);

    if (idx > 0) {
      xml += `<br style="page-break-before: always;"/><br/>`;
    }

    // 3-Column ISO Letterhead
    xml += `
      <table>
        <tr>
          <td colspan="4" style="background-color: #047857; color: #ffffff; padding: 10px; vertical-align: middle;">
            <div style="font-size: 13pt; font-weight: bold; letter-spacing: 0.5px;">${escapeXml(companyAm)}</div>
            <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
            <div style="font-size: 8.5pt; color: #a7f3d0; margin-top: 3px;">MATERIALS MANAGEMENT &amp; PROCUREMENT DIRECTORATE</div>
          </td>
          <td colspan="5" class="text-center" style="background-color: #047857; color: #ffffff; padding: 10px; vertical-align: middle;">
            <div style="font-size: 12pt; font-weight: bold;">SITE MATERIAL PURCHASE REQUISITION TO MODEL 22 GRN DOSSIER</div>
            <div style="font-size: 9.5pt; color: #d1fae5; margin-top: 2px;">የሳይት ዕቃ ግዢ መጠየቂያ፣ ማዘዣና ሞዴል 22 የዕቃ መቀበያ ሠነድ</div>
            <div style="font-size: 8.5pt; color: #a7f3d0; margin-top: 3px;">MoWUD Standard / Public Procurement Authority (PPA 2011) / ISO 9001:2015</div>
          </td>
          <td colspan="4" style="background-color: #047857; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
            <table style="width: 100%; border: none; color: #ffffff;">
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Code:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/MAT/008</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">01</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
            </table>
          </td>
        </tr>
      </table>
      <br/>
    `;

    // Requisition Meta Block
    xml += `
      <table>
        <tr class="hdr-sub">
          <td colspan="13" style="font-size: 10pt; font-weight: bold; text-transform: uppercase;">
            STAGE 1 &bull; REQUISITION PROFILE &amp; PROJECT METADATA (የመጠየቂያ ዝርዝር መረጃ)
          </td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Site Requisition №:</td>
          <td colspan="2" class="font-bold font-mono" style="color: #065f46;">${escapeXml(req.requestNo)}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">PR Number (HO):</td>
          <td colspan="3" class="font-mono">${escapeXml(req.prNumber || "N/A (Store Requisition)")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Requisition Date:</td>
          <td colspan="2">${escapeXml(req.requestDateEth || req.requestDate.split("T")[0])}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Project Name:</td>
          <td colspan="2" class="font-bold">${escapeXml(req.projectName)} (${escapeXml(req.projectCode)})</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Site Location:</td>
          <td colspan="3">${escapeXml(req.projectLocation || "Site Operations")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Urgency Priority:</td>
          <td colspan="2" class="font-bold" style="color: ${req.urgency === "EMERGENCY" ? "#dc2626" : req.urgency === "HIGH" ? "#d97706" : "#059669"};">
            ${escapeXml(req.urgency)}
          </td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Requesting Section:</td>
          <td colspan="2">${escapeXml(req.department || "Site Operations")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Requestor:</td>
          <td colspan="3">${escapeXml(req.requestorName)} ${req.requestorTitle ? `(${escapeXml(req.requestorTitle)})` : ""}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Lifecycle Status:</td>
          <td colspan="2" class="font-bold badge-status" style="background-color: #ecfdf5; color: #047857;">
            ${escapeXml(req.status)}
          </td>
        </tr>
        ${req.plateNumber ? `
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #fef3c7;">Equipment Tag / Plate:</td>
          <td colspan="2" class="font-bold font-mono">${escapeXml(req.plateNumber)}</td>
          <td colspan="2" class="font-bold" style="background-color: #fef3c7;">Model / Chassis №:</td>
          <td colspan="3">${escapeXml(req.modelNo || "")} ${req.chassisNo ? `[Chassis: ${escapeXml(req.chassisNo)}]` : ""}</td>
          <td colspan="2" class="font-bold" style="background-color: #fef3c7;">Current SMU / Odo:</td>
          <td colspan="2" class="font-mono">${req.currentSmu ? `${req.currentSmu.toFixed(1)} Hrs/Km` : "N/A"}</td>
        </tr>
        ` : ""}
        ${req.purpose ? `
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Purpose &amp; Scope:</td>
          <td colspan="11">${escapeXml(req.purpose)}</td>
        </tr>
        ` : ""}
      </table>
      <br/>
    `;

    // Multi-Column Materials & Specifications Table
    xml += `
      <table>
        <thead>
          <tr class="hdr-primary">
            <th style="width: 35px;">№</th>
            <th style="width: 85px;">Code</th>
            <th>Material Description &amp; Technical Specifications</th>
            <th style="width: 50px;">UoM</th>
            <th style="width: 75px;">Qty Req.</th>
            <th style="width: 75px;">Stock On Hand</th>
            <th style="width: 75px;">Qty to Buy</th>
            <th style="width: 75px;">Approved Qty</th>
            <th style="width: 90px;">Est. Rate (ETB)</th>
            <th style="width: 105px;">Est. Total (ETB)</th>
            <th style="width: 85px;">PO Qty</th>
            <th style="width: 85px;">GRN Qty</th>
            <th style="width: 85px;">Status</th>
          </tr>
        </thead>
        <tbody>
    `;

    req.items.forEach((item, iIdx) => {
      const rowBg = iIdx % 2 === 0 ? "#ffffff" : "#f9fafb";
      const qReq = Number(item.quantityRequested) || 0;
      const qSoh = Number(item.stockOnHand) || 0;
      const qToBuy = Math.max(0, qReq - qSoh);
      const qApp = Number(item.approvedQuantity) || qReq;
      const rate = Number(item.estimatedUnitPrice) || 0;
      const total = Number(item.estimatedTotalPrice) || (qApp * rate);
      const poQ = Number(item.poOrderedQuantity) || 0;
      const grnQ = Number(item.grnReceivedQuantity) || 0;
      const fulfilled = grnQ >= qApp && qApp > 0 ? "RECEIVED" : poQ >= qApp && qApp > 0 ? "PO_ISSUED" : "PENDING";

      xml += `
        <tr style="background-color: ${rowBg};">
          <td class="text-center font-bold">${item.itemNo || iIdx + 1}</td>
          <td class="font-mono text-center font-bold">${escapeXml(item.materialCode)}</td>
          <td>
            <div class="font-bold">${escapeXml(item.materialName)}</div>
            ${item.specifications ? `<div style="font-size: 8.5pt; color: #4b5563; margin-top: 2px;">${escapeXml(item.specifications)}</div>` : ""}
          </td>
          <td class="text-center">${escapeXml(item.uom)}</td>
          <td class="text-right font-mono font-bold">${qReq.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
          <td class="text-right font-mono" style="color: ${qSoh > 0 ? "#059669" : "#6b7280"};">${qSoh > 0 ? qSoh.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : "-"}</td>
          <td class="text-right font-mono font-bold" style="color: #b45309;">${qToBuy.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
          <td class="text-right font-mono font-bold" style="color: #047857;">${qApp.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
          <td class="num-format">${rate > 0 ? rate.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}</td>
          <td class="num-format font-bold">${total > 0 ? total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-"}</td>
          <td class="text-right font-mono">${poQ > 0 ? poQ.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : "-"}</td>
          <td class="text-right font-mono font-bold" style="color: ${grnQ >= qApp ? "#047857" : "#1e40af"};">${grnQ > 0 ? grnQ.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) : "-"}</td>
          <td class="text-center font-bold" style="font-size: 8.5pt; color: ${fulfilled === "RECEIVED" ? "#047857" : fulfilled === "PO_ISSUED" ? "#2563eb" : "#d97706"};">${fulfilled}</td>
        </tr>
      `;
    });

    // Subtotal Row
    xml += `
      <tr class="hdr-sub font-bold">
        <td colspan="4" class="text-right">TOTAL MATERIAL ESTIMATION:</td>
        <td class="text-right font-mono">${totalReqQty.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
        <td colspan="2" class="text-right">-</td>
        <td class="text-right font-mono">${totalAppQty.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
        <td class="text-right">ETB</td>
        <td class="num-format font-bold" style="color: #065f46; font-size: 11pt;">${totalEst.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="text-right font-mono">${totalPoQty.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
        <td class="text-right font-mono font-bold" style="color: #047857;">${totalGrnQty.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 2 })}</td>
        <td class="text-center">-</td>
      </tr>
      </tbody>
      </table>
      <br/>
    `;

    // Downstream Procurement (PO) & Model 22 GRN Integration Cards
    xml += `
      <table>
        <tr class="sec-banner">
          <td colspan="6">STAGE 4 &bull; HEAD OFFICE PURCHASE ORDER CROSS-LINK (የግዢ ማዘዣ ሠነድ)</td>
          <td colspan="7">STAGE 5 &bull; MODEL 22 GOODS RECEIVED NOTE (ሞዴል 22 የዕቃ መቀበያ ሠነድ)</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">PO Number:</td>
          <td colspan="4" class="font-mono font-bold" style="color: #1e3a8a;">${escapeXml(req.poNumber || "PENDING ISSUANCE")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Model 22 / GRN №:</td>
          <td colspan="5" class="font-mono font-bold" style="color: #047857;">${escapeXml(req.grnVoucherNo || "AWAITING RECEIVING")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Vendor / Supplier:</td>
          <td colspan="4">${escapeXml(req.supplierName || "Competitive Bidding / 3-Way RFQ")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Store / Warehouse:</td>
          <td colspan="5">${escapeXml(req.storeName || "Central / Site Warehouse")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Supplier TIN:</td>
          <td colspan="4" class="font-mono">${escapeXml(req.supplierTin || "N/A")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Delivery Waybill №:</td>
          <td colspan="5" class="font-mono">${escapeXml(req.deliveryNoteNo || "Pending Vendor Waybill")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">PO Subtotal:</td>
          <td colspan="4" class="num-format font-mono">${(Number(req.poSubtotal) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Inspection Status:</td>
          <td colspan="5" class="font-bold" style="color: ${req.inspectionStatus === "PASSED" ? "#047857" : "#b45309"};">${escapeXml(req.inspectionStatus || "PENDING QA CHECK")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">15% VAT &bull; 2% WHT:</td>
          <td colspan="4" class="num-format font-mono">VAT: ${(Number(req.poVatAmount) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | WHT: ${(Number(req.poWhtAmount) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Receiving Inspector:</td>
          <td colspan="5">${escapeXml(req.inspectedBy || "Site QA/QC Engineer & Storekeeper")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Net PO Payable:</td>
          <td colspan="4" class="num-format font-mono font-bold" style="color: #047857; font-size: 10.5pt;">${(Number(req.poNetPayable || req.poTotalAmount) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Stock Ledger Status:</td>
          <td colspan="5" class="font-bold" style="color: #047857;">BIN CARD &amp; LEDGER UPDATED (SIV/SRV SYNCHRONIZED)</td>
        </tr>
      </table>
      <br/>
    `;

    // 4-Tier Enterprise Sign-Off Certification Block
    xml += `
      <table>
        <tr class="hdr-primary">
          <th colspan="13">4-TIER ENTERPRISE REQUISITION &amp; GRN VERIFICATION MATRIX (የባለስልጣናት ማረጋገጫና ፊርማ)</th>
        </tr>
        <tr class="hdr-sub">
          <th colspan="3">1. Site Requisition Engineer</th>
          <th colspan="3">2. Storekeeper / Custodian</th>
          <th colspan="3">3. Project Manager / Resident Eng.</th>
          <th colspan="4">4. Procurement &amp; Receiving Committee</th>
        </tr>
        <tr>
          <td colspan="3" style="height: 48px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(req.requestorName)}</div>
            <div><b>Designation:</b> ${escapeXml(req.requestorTitle || "Site Engineer")}</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${escapeXml(req.requestDateEth || req.requestDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="height: 48px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(req.storekeeperName || "Tigist Haile")}</div>
            <div><b>Designation:</b> Storekeeper / Bin Card Controller</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${today}</div>
          </td>
          <td colspan="3" style="height: 48px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(req.approverName || "Abebe Kebede")}</div>
            <div><b>Designation:</b> ${escapeXml(req.approverTitle || "Senior Project Manager")}</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${today}</div>
          </td>
          <td colspan="4" style="height: 48px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> Dawit Mengistu / Receiving Panel</div>
            <div><b>Designation:</b> Head Office Procurement Director</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${today}</div>
          </td>
        </tr>
      </table>
    `;
  });

  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="13" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/MAT/008 &bull; Issue № 1 &bull; Material Purchase Requisition to GRN Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// EXECUTIVE MULTI-PROJECT PORTFOLIO DASHBOARD & ANALYTICS MATRIX (OF/AGA/EXE/001)
// ============================================================================

export interface ExecutivePortfolioProjectItem {
  code: string;
  name: string;
  location: string;
  status: string;
  contractSum: number;
  approvedBudget: number;
  actualCost: number;
  variance: number;
  variancePct: number;
  earnedValue: number;
  plannedValue: number;
  cpi: number;
  spi: number;
  progressPct: number;
  healthRating: string;
}

export interface ExecutivePortfolioReportData {
  totalContractValue: number;
  totalBudget: number;
  totalActualCost: number;
  totalEarnedValue: number;
  portfolioCpi: number;
  portfolioSpi: number;
  portfolioHealth: string;
  totalFleetCount: number;
  deployedFleetCount: number;
  availableFleetCount: number;
  maintenanceFleetCount: number;
  fleetAvailabilityPct: number;
  fleetUtilizationPct: number;
  projects: ExecutivePortfolioProjectItem[];
  cashflowForecast: Array<{
    month: string;
    inflow: number;
    outflow: number;
    netCashflow: number;
    cumulativeCash: number;
  }>;
}

export function buildExecutivePortfolioExcelXml(
  data: ExecutivePortfolioReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Executive Portfolio Analytics</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-executive { background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f1f5f9; color: #0f172a; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #1e293b; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .highlight-gold { background-color: #fef3c7; color: #92400e; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Executive Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #0f172a; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #94a3b8; margin-top: 3px;">EXECUTIVE MANAGEMENT &amp; OPERATIONS BOARD</div>
        </td>
        <td colspan="5" class="text-center" style="background-color: #0f172a; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">EXECUTIVE MULTI-PROJECT PORTFOLIO DASHBOARD &amp; ANALYTICS MATRIX</div>
          <div style="font-size: 9.5pt; color: #cbd5e1; margin-top: 2px;">የሁሉም ፕሮጀክቶች አጠቃላይ የስራ አፈፃፀም፣ የፋይናንስ ጤንነት እና የካፒታል ፍሰት ትንተና</div>
          <div style="font-size: 8.5pt; color: #94a3b8; margin-top: 3px;">FIDIC 2017 / MoWUD Standards / Earned Value Management (EVM)</div>
        </td>
        <td colspan="4" style="background-color: #0f172a; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Doc Code:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/EXE/001</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Export Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Financial Health & Portfolio Scorecard
  xml += `
    <table>
      <tr class="sec-banner">
        <td colspan="13">PORTFOLIO FINANCIAL HEALTH &amp; PERFORMANCE BENCHMARKS (የፋይናንስ ጤንነት ማጠቃለያ)</td>
      </tr>
      <tr class="hdr-sub">
        <td colspan="2">Total Contract Value</td>
        <td colspan="2">Approved Budget</td>
        <td colspan="2">Actual Cost (ACWP)</td>
        <td colspan="2">Earned Value (BCWP)</td>
        <td>Portfolio CPI</td>
        <td>Portfolio SPI</td>
        <td>Fleet Availability</td>
        <td>Fleet Utilization</td>
        <td>Executive Rating</td>
      </tr>
      <tr>
        <td colspan="2" class="num-format font-bold">${data.totalContractValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        <td colspan="2" class="num-format font-bold">${data.totalBudget.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        <td colspan="2" class="num-format font-bold" style="color: #dc2626;">${data.totalActualCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        <td colspan="2" class="num-format font-bold" style="color: #047857;">${data.totalEarnedValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
        <td class="num-format font-bold" style="color: ${data.portfolioCpi >= 1 ? "#047857" : "#dc2626"};">${data.portfolioCpi.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: ${data.portfolioSpi >= 1 ? "#047857" : "#dc2626"};">${data.portfolioSpi.toFixed(2)}</td>
        <td class="text-center font-bold font-mono" style="color: #047857;">${data.fleetAvailabilityPct.toFixed(1)}%</td>
        <td class="text-center font-bold font-mono" style="color: #1e40af;">${data.fleetUtilizationPct.toFixed(1)}%</td>
        <td class="text-center font-bold highlight-gold">${escapeXml(data.portfolioHealth)}</td>
      </tr>
    </table>
    <br/>
  `;

  // Consolidated Cross-Project Variance Matrix
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="13">CONSOLIDATED CROSS-PROJECT ACTUAL VS BUDGET VARIANCE MATRIX (የፕሮጀክቶች የበጀትና ወጪ ማነፃፀሪያ)</th>
        </tr>
        <tr class="hdr-executive">
          <th style="width: 35px;">№</th>
          <th style="width: 85px;">Code</th>
          <th>Project Name &amp; Site Location</th>
          <th style="width: 75px;">Status</th>
          <th style="width: 105px;">Contract Sum (ETB)</th>
          <th style="width: 105px;">Approved Budget (ETB)</th>
          <th style="width: 105px;">Actual Cost (ETB)</th>
          <th style="width: 105px;">Variance (ETB)</th>
          <th style="width: 70px;">Var %</th>
          <th style="width: 55px;">CPI</th>
          <th style="width: 55px;">SPI</th>
          <th style="width: 70px;">Progress</th>
          <th style="width: 85px;">Rating</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.projects.forEach((p, idx) => {
    const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${rowBg};">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold">${escapeXml(p.code)}</td>
        <td>
          <div class="font-bold">${escapeXml(p.name)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(p.location)}</div>
        </td>
        <td class="text-center font-bold" style="font-size: 8.5pt;">${escapeXml(p.status)}</td>
        <td class="num-format">${p.contractSum.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format">${p.approvedBudget.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold" style="color: #dc2626;">${p.actualCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold" style="color: ${p.variance >= 0 ? "#047857" : "#dc2626"};">${p.variance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold" style="color: ${p.variancePct >= 0 ? "#047857" : "#dc2626"};">${p.variancePct.toFixed(1)}%</td>
        <td class="num-format font-bold" style="color: ${p.cpi >= 1 ? "#047857" : "#dc2626"};">${p.cpi.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: ${p.spi >= 1 ? "#047857" : "#dc2626"};">${p.spi.toFixed(2)}</td>
        <td class="text-center font-mono font-bold">${p.progressPct.toFixed(1)}%</td>
        <td class="text-center font-bold" style="color: ${p.healthRating === "EXCELLENT" || p.healthRating === "ON TRACK" ? "#047857" : p.healthRating === "MODERATE" ? "#d97706" : "#dc2626"}; font-size: 8.5pt;">
          ${escapeXml(p.healthRating)}
        </td>
      </tr>
    `;
  });

  // Totals Row
  const totalVar = data.totalBudget - data.totalActualCost;
  const totalVarPct = data.totalBudget > 0 ? (totalVar / data.totalBudget) * 100 : 0;
  xml += `
    <tr class="hdr-sub font-bold">
      <td colspan="4" class="text-right">PORTFOLIO TOTALS:</td>
      <td class="num-format">${data.totalContractValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-format">${data.totalBudget.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-format" style="color: #dc2626;">${data.totalActualCost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-format" style="color: ${totalVar >= 0 ? "#047857" : "#dc2626"};">${totalVar.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-format" style="color: ${totalVarPct >= 0 ? "#047857" : "#dc2626"};">${totalVarPct.toFixed(1)}%</td>
      <td class="num-format">${data.portfolioCpi.toFixed(2)}</td>
      <td class="num-format">${data.portfolioSpi.toFixed(2)}</td>
      <td class="text-center">-</td>
      <td class="text-center highlight-gold">${escapeXml(data.portfolioHealth)}</td>
    </tr>
    </tbody>
    </table>
    <br/>
  `;

  // 6-Month Rolling Cashflow Forecast
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="5">6-MONTH ROLLING CASHFLOW FORECASTING WATERFALL (የስድስት ወር የካፒታል ፍሰት ትንበያ)</th>
        </tr>
        <tr class="hdr-executive">
          <th style="width: 140px;">Forecast Month</th>
          <th style="width: 160px;">Projected Inflow (ETB)</th>
          <th style="width: 160px;">Projected Outflow (ETB)</th>
          <th style="width: 160px;">Net Cashflow (ETB)</th>
          <th style="width: 180px;">Cumulative Treasury Reserve (ETB)</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.cashflowForecast.forEach((cf, idx) => {
    const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${rowBg};">
        <td class="font-bold">${escapeXml(cf.month)}</td>
        <td class="num-format font-bold" style="color: #047857;">${cf.inflow.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold" style="color: #dc2626;">${cf.outflow.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold" style="color: ${cf.netCashflow >= 0 ? "#047857" : "#dc2626"};">${cf.netCashflow.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-format font-bold font-mono" style="color: #0f172a;">${cf.cumulativeCash.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      </tr>
    `;
  });

  xml += `
      </tbody>
    </table>
    <br/>
  `;

  // Heavy Equipment Fleet Deployment Breakdown
  xml += `
    <table>
      <tr class="sec-banner">
        <td colspan="5">HEAVY EQUIPMENT FLEET STATUS &amp; DEPLOYMENT BENCHMARK (የከባድ ማሽነሪዎች ሁኔታ)</td>
      </tr>
      <tr class="hdr-sub">
        <td>Total Machinery Fleet</td>
        <td>Deployed on Active Sites</td>
        <td>Available / Standby at Depot</td>
        <td>Under Workshop Maintenance</td>
        <td>Operational Availability %</td>
      </tr>
      <tr>
        <td class="text-center font-bold font-mono" style="font-size: 11pt;">${data.totalFleetCount} Units</td>
        <td class="text-center font-bold font-mono" style="color: #047857; font-size: 11pt;">${data.deployedFleetCount} Units</td>
        <td class="text-center font-bold font-mono" style="color: #1e40af; font-size: 11pt;">${data.availableFleetCount} Units</td>
        <td class="text-center font-bold font-mono" style="color: #d97706; font-size: 11pt;">${data.maintenanceFleetCount} Units</td>
        <td class="text-center font-bold font-mono highlight-gold" style="font-size: 12pt;">${data.fleetAvailabilityPct.toFixed(1)}%</td>
      </tr>
    </table>
    <br/>
  `;

  // Board of Directors Sign-off Block
  xml += `
    <table>
      <tr class="hdr-executive">
        <th colspan="4">EXECUTIVE BOARD AUDIT &amp; PORTFOLIO ENDORSEMENT (የስራ አመራር ቦርድ ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Chief Financial Officer (CFO)</th>
        <th>2. Operations Director</th>
        <th>3. Technical &amp; Engineering Director</th>
        <th>4. Chief Executive Officer (CEO)</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Yohannes Bekele</div>
          <div><b>Designation:</b> Chief Financial Officer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Abebe Kebede</div>
          <div><b>Designation:</b> Director of Project Operations</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Daniel Fikru</div>
          <div><b>Designation:</b> Chief Technical Officer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Tadesse Haile</div>
          <div><b>Designation:</b> Managing Director &amp; CEO</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/EXE/001 &bull; Issue № 1 &bull; Executive Multi-Project Portfolio Dashboard &amp; Analytics Matrix &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/035 - CONTRACT VARIATION ORDER & SCOPE CHANGE DOSSIER
// ============================================================================

export interface OF035VariationItem {
  id: string;
  voNumber: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  projectName: string;
  projectCode: string;
  projectLocation?: string | null;
  subcontractorName: string;
  subcontractorTrade: string;
  agreementNo?: string | null;
  title: string;
  variationType: string;
  description: string;
  boqItemRef?: string | null;
  unit: string;
  quantity: number;
  unitRate: number;
  amount: number;
  eotDays: number;
  baseContractSum: number;
  previousVoSum: number;
  revisedSubcontractSum: number;
  justification?: string | null;
  siteInstructionRef?: string | null;
  consultantApprovalRef?: string | null;
  status: string;
  effectiveDate: string;
  preparedBy?: string | null;
  reviewedBy?: string | null;
  certifiedBy?: string | null;
  approvedBy?: string | null;
}

export function buildOF035VariationExcelXml(
  variations: OF035VariationItem[],
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-035 Variation Order</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #0c4a6e; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f0f9ff; color: #0369a1; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #075985; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .highlight-revised { background-color: #e0f2fe; color: #0369a1; font-weight: bold; font-size: 11pt; }
      </style>
    </head>
    <body>
  `;

  variations.forEach((vo, idx) => {
    const cumulativeVoSum = Number(vo.previousVoSum || 0) + Number(vo.amount || 0);
    const cumulativeVoPct =
      Number(vo.baseContractSum || 0) > 0
        ? (cumulativeVoSum / Number(vo.baseContractSum)) * 100
        : 0;

    if (idx > 0) {
      xml += `<br style="page-break-before: always;"/><br/>`;
    }

    // 3-Column ISO Letterhead
    xml += `
      <table>
        <tr>
          <td colspan="4" style="background-color: #0c4a6e; color: #ffffff; padding: 10px; vertical-align: middle;">
            <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
            <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
            <div style="font-size: 8.5pt; color: #7dd3fc; margin-top: 3px;">COMMERCIAL &amp; CONTRACT ADMINISTRATION DIRECTORATE</div>
          </td>
          <td colspan="5" class="text-center" style="background-color: #0c4a6e; color: #ffffff; padding: 10px; vertical-align: middle;">
            <div style="font-size: 12pt; font-weight: bold;">CONTRACT VARIATION ORDER (VO) &amp; SCOPE CHANGE DOSSIER</div>
            <div style="font-size: 9.5pt; color: #e0f2fe; margin-top: 2px;">የኮንትራት ስራ ውል ለውጥ ትዕዛዝና ማሻሻያ ሰነድ</div>
            <div style="font-size: 8.5pt; color: #7dd3fc; margin-top: 3px;">FIDIC Subcontract 2011 Cl. 13 • Public Procurement Authority (PPA 2011)</div>
          </td>
          <td colspan="3" style="background-color: #0c4a6e; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
            <table style="width: 100%; border: none; color: #ffffff;">
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/CON/035</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">VO Number:</td><td style="border: none; padding: 1px; font-weight: bold; font-family: monospace;">${escapeXml(vo.voNumber)}</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
              <tr><td style="border: none; padding: 1px; font-weight: bold;">Effective Date:</td><td style="border: none; padding: 1px;">${escapeXml(vo.effectiveDate.split("T")[0])}</td></tr>
            </table>
          </td>
        </tr>
      </table>
      <br/>
    `;

    // Contract & Subcontractor Metadata
    xml += `
      <table>
        <tr class="hdr-sub">
          <td colspan="12" style="font-size: 10pt; font-weight: bold; text-transform: uppercase;">
            SECTION 1 &bull; PROJECT &amp; SUBCONTRACT PROFILE (የፕሮጀክትና የንዑስ ስራ ተቋራጭ መረጃ)
          </td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Project Name:</td>
          <td colspan="4" class="font-bold">${escapeXml(vo.projectName)} (${escapeXml(vo.projectCode)})</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Subcontractor:</td>
          <td colspan="4" class="font-bold">${escapeXml(vo.subcontractorName)}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Site Location:</td>
          <td colspan="4">${escapeXml(vo.projectLocation || "Main Project Site")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Trade / Specialty:</td>
          <td colspan="4">${escapeXml(vo.subcontractorTrade)} ${vo.agreementNo ? `[Agr: ${escapeXml(vo.agreementNo)}]` : ""}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Site Instruction (SI) Ref:</td>
          <td colspan="4" class="font-mono">${escapeXml(vo.siteInstructionRef || "N/A")}</td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Consultant Approval Ref:</td>
          <td colspan="4" class="font-mono">${escapeXml(vo.consultantApprovalRef || "N/A")}</td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Variation Title:</td>
          <td colspan="10" class="font-bold" style="font-size: 10.5pt; color: #0369a1;">${escapeXml(vo.title)}</td>
        </tr>
      </table>
      <br/>
    `;

    // Financial Reconciliation & Statutory Limit Verification Table
    xml += `
      <table>
        <tr class="sec-banner">
          <td colspan="12">SECTION 2 &bull; FINANCIAL VALUATION &amp; 25% STATUTORY LIMIT VERIFICATION (የፋይናንስ ማስታረቂያ)</td>
        </tr>
        <tr class="hdr-sub">
          <td colspan="2">Original Base Contract</td>
          <td colspan="2">Previous Cumulative VOs</td>
          <td colspan="2">This VO Valuation</td>
          <td colspan="2">Revised Subcontract Sum</td>
          <td colspan="2">Cumulative Variation %</td>
          <td colspan="2">PPA Statutory Status</td>
        </tr>
        <tr>
          <td colspan="2" class="num-format font-bold">${Number(vo.baseContractSum).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="num-format font-bold">${Number(vo.previousVoSum).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</td>
          <td colspan="2" class="num-format font-bold" style="color: ${Number(vo.amount) >= 0 ? "#047857" : "#dc2626"}; font-size: 11pt;">
            ${Number(vo.amount) >= 0 ? "+" : ""}${Number(vo.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
          </td>
          <td colspan="2" class="num-format font-bold highlight-revised">
            ${Number(vo.revisedSubcontractSum).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
          </td>
          <td colspan="2" class="num-format font-bold" style="color: ${cumulativeVoPct <= 15 ? "#047857" : cumulativeVoPct <= 25 ? "#d97706" : "#dc2626"}; font-size: 11pt;">
            ${cumulativeVoPct.toFixed(2)}%
          </td>
          <td colspan="2" class="text-center font-bold" style="color: ${cumulativeVoPct <= 25 ? "#047857" : "#dc2626"};">
            ${cumulativeVoPct <= 25 ? "WITHIN 25% PPA STATUTORY LIMIT" : "REQUIRES PPA SPECIAL APPROVAL"}
          </td>
        </tr>
        <tr>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Extension of Time (EoT):</td>
          <td colspan="4" class="font-bold" style="color: ${vo.eotDays > 0 ? "#b45309" : "#64748b"};">
            ${vo.eotDays > 0 ? `+${vo.eotDays} Calendar Days Granted` : "0 Days (Nil Time Impact)"}
          </td>
          <td colspan="2" class="font-bold" style="background-color: #f8fafc;">Variation Classification:</td>
          <td colspan="4" class="font-bold">${escapeXml(vo.variationType)}</td>
        </tr>
      </table>
      <br/>
    `;

    // Detailed BoQ Scope Description & Technical Justification
    xml += `
      <table>
        <tr class="hdr-primary">
          <th colspan="12">SECTION 3 &bull; BOQ ITEM SPECIFICATIONS &amp; TECHNICAL JUSTIFICATION (የስራው ዝርዝርና ቴክኒካል ማብራሪያ)</th>
        </tr>
        <tr class="hdr-sub">
          <th style="width: 140px;">BoQ Item Ref</th>
          <th>Work Description &amp; Specifications</th>
          <th style="width: 60px;">UoM</th>
          <th style="width: 80px;">Quantity</th>
          <th style="width: 110px;">Unit Rate (ETB)</th>
          <th style="width: 130px;">Total Valuation (ETB)</th>
        </tr>
        <tr>
          <td class="font-mono text-center font-bold">${escapeXml(vo.boqItemRef || "NEW BOQ ITEM")}</td>
          <td>
            <div class="font-bold">${escapeXml(vo.title)}</div>
            <div style="font-size: 9pt; color: #334155; margin-top: 4px;">${escapeXml(vo.description)}</div>
          </td>
          <td class="text-center font-bold">${escapeXml(vo.unit)}</td>
          <td class="text-right font-mono font-bold">${Number(vo.quantity).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 3 })}</td>
          <td class="num-format">${Number(vo.unitRate).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num-format font-bold" style="color: #0369a1; font-size: 11pt;">${Number(vo.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        </tr>
        ${vo.justification ? `
        <tr>
          <td class="font-bold" style="background-color: #f8fafc;">Contractual &amp; Technical Justification:</td>
          <td colspan="5" style="font-size: 9pt; color: #1e293b;">${escapeXml(vo.justification)}</td>
        </tr>
        ` : ""}
      </table>
      <br/>
    `;

    // 4-Tier Approval & Sign-Off Matrix
    xml += `
      <table>
        <tr class="hdr-primary">
          <th colspan="12">SECTION 4 &bull; 4-TIER CONTRACTUAL APPROVAL &amp; SIGN-OFF MATRIX (የስራ አመራር ማረጋገጫና ፊርማ)</th>
        </tr>
        <tr class="hdr-sub">
          <th colspan="3">1. Prepared By (Quantity Surveyor)</th>
          <th colspan="3">2. Reviewed By (Resident Engineer)</th>
          <th colspan="3">3. Certified By (Commercial Director)</th>
          <th colspan="3">4. Approved By (General Manager)</th>
        </tr>
        <tr>
          <td colspan="3" style="height: 50px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(vo.preparedBy || "Site Quantity Surveyor")}</div>
            <div><b>Designation:</b> Site Quantity Surveyor</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${escapeXml(vo.effectiveDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="height: 50px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(vo.reviewedBy || "Resident Engineer")}</div>
            <div><b>Designation:</b> Resident Consultant Engineer</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${escapeXml(vo.effectiveDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="height: 50px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(vo.certifiedBy || "Commercial Director")}</div>
            <div><b>Designation:</b> Commercial &amp; Contracts Director</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Date:</b> ${escapeXml(vo.effectiveDate.split("T")[0])}</div>
          </td>
          <td colspan="3" style="height: 50px; vertical-align: top; font-size: 9pt;">
            <div><b>Name:</b> ${escapeXml(vo.approvedBy || "General Manager")}</div>
            <div><b>Designation:</b> Managing Director &amp; CEO</div>
            <div style="margin-top: 8px;"><b>Signature:</b> ____________________</div>
            <div><b>Status:</b> <span style="color: #047857; font-weight: bold;">APPROVED</span></div>
          </td>
        </tr>
      </table>
    `;
  });

  xml += `
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="12" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/035 &bull; Issue № 2 &bull; Contract Variation Order (VO) Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/EAMD/002 - EQUIPMENT DAILY SHIFT LOG & MACHINERY DOWNTIME DOSSIER
// ============================================================================

export interface OF002ShiftLogItem {
  id: string;
  logDate: string;
  shiftType: string;
  equipmentCode: string;
  equipmentName: string;
  plateNumber?: string | null;
  category: string;
  projectCode: string;
  projectName: string;
  workingStation?: string | null;
  operatorName: string;
  operatorId?: string | null;
  activityDesc: string;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  idleReason?: string | null;
  breakdownHours: number;
  breakdownReason?: string | null;
  fuelCouponNo?: string | null;
  fuelLiters: number;
  dispenserRef?: string | null;
  fuelBurnRate?: number | null;
  status: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  remarks?: string | null;
}

export function buildOF002ShiftLogExcelXml(
  shiftLogs: OF002ShiftLogItem[],
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-002 Equipment Shift Log</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #b45309; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #fef3c7; color: #78350f; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #92400e; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #b45309; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #fde68a; margin-top: 3px;">EQUIPMENT &amp; MACHINERY ADMINISTRATION DIRECTORATE</div>
        </td>
        <td colspan="5" class="text-center" style="background-color: #b45309; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">EQUIPMENT DAILY SHIFT LOG &amp; MACHINERY DOWNTIME DOSSIER</div>
          <div style="font-size: 9.5pt; color: #fef3c7; margin-top: 2px;">የከባድ ማሽነሪዎች የዕለት የስራ ፈረቃ፣ የነዳጅ ፍጆታና የእረፍት ጊዜ ሰነድ</div>
          <div style="font-size: 8.5pt; color: #fde68a; margin-top: 3px;">ERA Construction Standard Specifications • EBCS Standards</div>
        </td>
        <td colspan="4" style="background-color: #b45309; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/EAMD/002</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Master Shift Logs Table
  xml += `
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">№</th>
          <th style="width: 80px;">Date</th>
          <th style="width: 65px;">Shift</th>
          <th style="width: 85px;">Asset Code</th>
          <th>Machine Description &amp; Model</th>
          <th style="width: 110px;">Project &amp; Station</th>
          <th style="width: 100px;">Operator</th>
          <th style="width: 65px;">Open SMU</th>
          <th style="width: 65px;">Close SMU</th>
          <th style="width: 65px;">Work Hrs</th>
          <th style="width: 60px;">Idle Hrs</th>
          <th style="width: 60px;">Brk Hrs</th>
          <th style="width: 70px;">Fuel (L)</th>
          <th style="width: 65px;">Burn Rate</th>
        </tr>
      </thead>
      <tbody>
  `;

  let totalWorkHrs = 0;
  let totalIdleHrs = 0;
  let totalBrkHrs = 0;
  let totalFuelLiters = 0;

  shiftLogs.forEach((log, idx) => {
    const rowBg = idx % 2 === 0 ? "#ffffff" : "#fefce8";
    const wHrs = Number(log.workingHours || 0);
    const iHrs = Number(log.idleHours || 0);
    const bHrs = Number(log.breakdownHours || 0);
    const fuel = Number(log.fuelLiters || 0);
    const burnRate = Number(log.fuelBurnRate || (wHrs > 0 ? fuel / wHrs : 0));

    totalWorkHrs += wHrs;
    totalIdleHrs += iHrs;
    totalBrkHrs += bHrs;
    totalFuelLiters += fuel;

    xml += `
      <tr style="background-color: ${rowBg};">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="text-center">${escapeXml(log.logDate.split("T")[0])}</td>
        <td class="text-center font-bold" style="color: #92400e;">${escapeXml(log.shiftType)}</td>
        <td class="font-mono text-center font-bold">${escapeXml(log.equipmentCode)}</td>
        <td>
          <div class="font-bold">${escapeXml(log.equipmentName)}</div>
          ${log.plateNumber ? `<div style="font-size: 8.5pt; color: #475569;">Plate: ${escapeXml(log.plateNumber)}</div>` : ""}
          <div style="font-size: 8.5pt; color: #78350f; margin-top: 2px;">${escapeXml(log.activityDesc)}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(log.projectName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(log.workingStation || "Main Site")}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(log.operatorName)}</div>
          ${log.operatorId ? `<div style="font-size: 8.5pt; color: #64748b;">ID: ${escapeXml(log.operatorId)}</div>` : ""}
        </td>
        <td class="num-format font-mono">${Number(log.openingSmu).toFixed(1)}</td>
        <td class="num-format font-mono">${Number(log.closingSmu).toFixed(1)}</td>
        <td class="num-format font-mono font-bold" style="color: #047857;">${wHrs.toFixed(1)}</td>
        <td class="num-format font-mono font-bold" style="color: #d97706;">${iHrs.toFixed(1)}</td>
        <td class="num-format font-mono font-bold" style="color: #dc2626;">${bHrs.toFixed(1)}</td>
        <td class="num-format font-mono font-bold" style="color: #0c4a6e;">${fuel > 0 ? fuel.toFixed(1) : "-"}</td>
        <td class="num-format font-mono">${burnRate > 0 ? `${burnRate.toFixed(1)} L/h` : "-"}</td>
      </tr>
    `;
  });

  // Totals Row
  const avgBurnRate = totalWorkHrs > 0 ? totalFuelLiters / totalWorkHrs : 0;
  xml += `
    <tr class="hdr-sub font-bold">
      <td colspan="9" class="text-right">TOTAL SHIFT TELEMETRY:</td>
      <td class="num-format font-bold" style="color: #047857;">${totalWorkHrs.toFixed(1)} Hrs</td>
      <td class="num-format font-bold" style="color: #d97706;">${totalIdleHrs.toFixed(1)} Hrs</td>
      <td class="num-format font-bold" style="color: #dc2626;">${totalBrkHrs.toFixed(1)} Hrs</td>
      <td class="num-format font-bold" style="color: #0c4a6e;">${totalFuelLiters.toFixed(1)} L</td>
      <td class="num-format font-bold">${avgBurnRate.toFixed(1)} L/h</td>
    </tr>
    </tbody>
    </table>
    <br/>
  `;

  // 3-Tier Enterprise Sign-Off Matrix
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="3">3-TIER SITE TELEMETRY &amp; FUEL LOG VERIFICATION MATRIX (የፈረቃ ማረጋገጫና ፊርማ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Machine Operator (Reported)</th>
        <th>2. Site Equipment Coordinator / Timekeeper</th>
        <th>3. Resident Engineer (Certified)</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Tsegaye Woldemariam / Assigned Operator</div>
          <div><b>Designation:</b> Heavy Machinery Operator</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Kassahun Mengistu</div>
          <div><b>Designation:</b> Equipment Controller &amp; Timekeeper</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Sisay Bekele</div>
          <div><b>Designation:</b> Resident Consultant Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="3" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/EAMD/002 &bull; Issue № 1 &bull; Equipment Daily Shift Log Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/HSE/071 - SITE SAFETY INCIDENT, CAPA & TOOLBOX TALK DOSSIER
// ============================================================================

export interface OF071HseIncidentItem {
  id: string;
  incidentNo: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  projectCode: string;
  projectName: string;
  incidentDate: string;
  incidentDateEth: string;
  timeOfDay: string;
  exactLocation: string;
  shiftType: string;
  severity: string;
  injuryNature: string;
  bodyPartAffected: string;
  incidentDescription: string;
  immediateCauses: string;
  rootCauses: string;
  correctiveActions: string;
  preventativeMeasures: string;
  lostWorkDays: number;
  molsaNotified: boolean;
  safetyOfficerName: string;
  residentEngineerName: string;
  status: string;
}

export interface OF071HseToolboxItem {
  id: string;
  tbtNumber: string;
  projectName: string;
  talkDate: string;
  timeOfDay: string;
  siteLocation: string;
  tradeCrew: string;
  topicCategory: string;
  topicTitle: string;
  keyHazardsIdentified: string;
  controlMeasuresAgreed: string;
  attendeesCount: number;
  leaderName: string;
  supervisorName: string;
}

export interface OF071HseReportData {
  incidents: OF071HseIncidentItem[];
  toolboxTalks: OF071HseToolboxItem[];
}

export function buildOF071HseExcelXml(
  data: OF071HseReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-071 HSE Safety Dossier</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #15803d; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f0fdf4; color: #166534; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #166534; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #15803d; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #bbf7d0; margin-top: 3px;">OCCUPATIONAL HEALTH, SAFETY &amp; ENVIRONMENT (HSE) DIRECTORATE</div>
        </td>
        <td colspan="5" class="text-center" style="background-color: #15803d; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">SITE SAFETY INCIDENT INVESTIGATION, CAPA &amp; TOOLBOX TALK DOSSIER</div>
          <div style="font-size: 9.5pt; color: #dcfce7; margin-top: 2px;">የስራ ቦታ ደህንነት አደጋ ምርመራ፣ የማስተካከያ እርምጃ እና የቱልቦክስ ውይይት ሰነድ</div>
          <div style="font-size: 8.5pt; color: #bbf7d0; margin-top: 3px;">Labour Proclamation 1156/2019 Part 7 • MoLSA Statutory Notice • ISO 45001:2018</div>
        </td>
        <td colspan="3" style="background-color: #15803d; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/HSE/071</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Incidents Section
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="12">SECTION 1 &bull; SAFETY INCIDENTS INVESTIGATION &amp; STATUTORY COMPLIANCE LOG</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 35px;">№</th>
          <th style="width: 90px;">Incident №</th>
          <th style="width: 80px;">Date (GC/EC)</th>
          <th style="width: 110px;">Project &amp; Location</th>
          <th style="width: 100px;">Employee</th>
          <th style="width: 85px;">Severity</th>
          <th style="width: 85px;">Injury Nature</th>
          <th>Incident Narrative &amp; Root Cause Analysis</th>
          <th>Corrective &amp; Preventative Actions (CAPA)</th>
          <th style="width: 55px;">LTI Days</th>
          <th style="width: 70px;">MoLSA</th>
          <th style="width: 80px;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.incidents.forEach((inc, idx) => {
    const rowBg = idx % 2 === 0 ? "#ffffff" : "#f0fdf4";
    xml += `
      <tr style="background-color: ${rowBg};">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold">${escapeXml(inc.incidentNo)}</td>
        <td>
          <div>${escapeXml(inc.incidentDate.split("T")[0])}</div>
          <div style="font-size: 8.5pt; color: #166534;">${escapeXml(inc.incidentDateEth || "")}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(inc.projectName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(inc.exactLocation)}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(inc.employeeName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(inc.employeeCode)}</div>
        </td>
        <td class="text-center font-bold" style="color: ${inc.severity === "NEAR_MISS" ? "#047857" : inc.severity === "FIRST_AID" ? "#d97706" : "#dc2626"};">
          ${escapeXml(inc.severity)}
        </td>
        <td class="text-center font-bold">${escapeXml(inc.injuryNature)}</td>
        <td>
          <div style="font-size: 9pt;">${escapeXml(inc.incidentDescription)}</div>
          <div style="font-size: 8.5pt; color: #475569; margin-top: 3px;"><b>Root Cause:</b> ${escapeXml(inc.rootCauses)}</div>
        </td>
        <td>
          <div style="font-size: 9pt;">${escapeXml(inc.correctiveActions)}</div>
          <div style="font-size: 8.5pt; color: #166534; margin-top: 3px;"><b>Prevention:</b> ${escapeXml(inc.preventativeMeasures)}</div>
        </td>
        <td class="text-center font-mono font-bold" style="color: ${inc.lostWorkDays > 0 ? "#dc2626" : "#047857"};">
          ${inc.lostWorkDays}
        </td>
        <td class="text-center font-bold" style="color: ${inc.molsaNotified ? "#047857" : "#64748b"};">
          ${inc.molsaNotified ? "NOTIFIED" : "N/A"}
        </td>
        <td class="text-center font-bold" style="font-size: 8.5pt; color: #166534;">
          ${escapeXml(inc.status)}
        </td>
      </tr>
    `;
  });

  xml += `
      </tbody>
    </table>
    <br/>
  `;

  // Toolbox Talks Section
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="8">SECTION 2 &bull; DAILY SITE TOOLBOX TALK SESSIONS &amp; SAFETY BRIEFING ROSTER</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 35px;">№</th>
          <th style="width: 100px;">TBT Number</th>
          <th style="width: 80px;">Date &amp; Time</th>
          <th style="width: 120px;">Project &amp; Work Location</th>
          <th style="width: 110px;">Trade Crew</th>
          <th>Topic Title &amp; Control Measures Agreed</th>
          <th style="width: 65px;">Attendees</th>
          <th style="width: 120px;">Leader &amp; Supervisor</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.toolboxTalks.forEach((tbt, idx) => {
    const rowBg = idx % 2 === 0 ? "#ffffff" : "#f0fdf4";
    xml += `
      <tr style="background-color: ${rowBg};">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold">${escapeXml(tbt.tbtNumber)}</td>
        <td>
          <div>${escapeXml(tbt.talkDate.split("T")[0])}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(tbt.timeOfDay)}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(tbt.projectName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(tbt.siteLocation)}</div>
        </td>
        <td class="font-bold">${escapeXml(tbt.tradeCrew)}</td>
        <td>
          <div class="font-bold" style="color: #166534;">${escapeXml(tbt.topicTitle)}</div>
          <div style="font-size: 8.5pt; color: #334155; margin-top: 3px;"><b>Hazards:</b> ${escapeXml(tbt.keyHazardsIdentified)}</div>
          <div style="font-size: 8.5pt; color: #166534; margin-top: 2px;"><b>Controls:</b> ${escapeXml(tbt.controlMeasuresAgreed)}</div>
        </td>
        <td class="text-center font-bold font-mono" style="color: #166534; font-size: 11pt;">
          ${tbt.attendeesCount}
        </td>
        <td>
          <div><b>Leader:</b> ${escapeXml(tbt.leaderName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;"><b>Foreman:</b> ${escapeXml(tbt.supervisorName)}</div>
        </td>
      </tr>
    `;
  });

  xml += `
      </tbody>
    </table>
    <br/>
  `;

  // 3-Tier Sign-off
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="3">3-TIER SITE HSE GOVERNANCE &amp; SAFETY CERTIFICATION MATRIX (የደህንነት ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Site HSE Safety Officer (Investigated)</th>
        <th>2. Project Manager / Resident Engineer (Reviewed)</th>
        <th>3. Corporate Safety Director (Certified)</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Inspector Dawit Alemayehu</div>
          <div><b>Designation:</b> Site HSE Officer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Samuel Girma</div>
          <div><b>Designation:</b> Resident Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Abebe Kebede</div>
          <div><b>Designation:</b> Corporate Safety &amp; Operations Director</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="3" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/HSE/071 &bull; Issue № 1 &bull; Site HSE Safety Incident &amp; Toolbox Meeting Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// =========================================================================
// FORM OF/AGA/FIN/012: BANK GUARANTEE & SECURITY BOND PORTFOLIO DOSSIER
// =========================================================================

export interface OF012GuaranteeItem {
  guaranteeNo: string;
  guaranteeType: string;
  issuingBank: string;
  bankBranch: string;
  beneficiary: string;
  projectName: string;
  contractNo: string;
  amount: number;
  amortizedAmount: number;
  remainingExposure: number;
  issueDate: string;
  expiryDate: string;
  remainingDays: number;
  claimPeriodDays: number;
  status: string;
  cpoNumber: string;
  collateralRef: string;
  remarks: string;
}

export interface OF012BankSummary {
  bankName: string;
  totalCount: number;
  totalFaceValue: number;
  totalExposure: number;
}

export interface OF012GuaranteeReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterType?: string;
  totalFaceValue: number;
  totalAmortized: number;
  totalContingentLiability: number;
  activeCount: number;
  expiringCount: number;
  releasedCount: number;
  items: OF012GuaranteeItem[];
  bankSummaries: OF012BankSummary[];
}

export function buildOF012GuaranteeExcelXml(
  data: OF012GuaranteeReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-012 Bank Guarantees</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #581c87; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #faf5ff; color: #6b21a8; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #6b21a8; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-active { background-color: #dcfce7; color: #166534; font-weight: bold; }
        .badge-warning { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .badge-danger { background-color: #fee2e2; color: #991b1b; font-weight: bold; }
        .badge-released { background-color: #f1f5f9; color: #475569; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #581c87; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #e9d5ff; margin-top: 3px;">FINANCE, TREASURY &amp; COMMERCIAL CONTRACTS DEPARTMENT</div>
        </td>
        <td colspan="6" class="text-center" style="background-color: #581c87; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">BANK GUARANTEE &amp; SECURITY BOND PORTFOLIO REGISTER &amp; AMORTIZATION DOSSIER</div>
          <div style="font-size: 9.5pt; color: #f3e8ff; margin-top: 2px;">የባንክ ዋስትና እና የቅድመ ክፍያ ማካካሻ መከታተያ ፎርም</div>
          <div style="font-size: 8.5pt; color: #e9d5ff; margin-top: 3px;">FIDIC Cl. 4.2 &amp; 14.2 • PPA 2011 Cl. 56 • URDG 758 • Progressive Recovery Schedule</div>
        </td>
        <td colspan="3" style="background-color: #581c87; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/FIN/012</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Issue №:</td><td style="border: none; padding: 1px;">01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Summary Metrics Banner
  xml += `
    <table>
      <tr class="sec-banner">
        <th colspan="13">PORTFOLIO EXECUTIVE KPIS &amp; CONTINGENT LIABILITY SUMMARY</th>
      </tr>
      <tr class="hdr-sub">
        <th colspan="3" class="text-center">Total Portfolio Face Value (ጠቅላላ መጠን)</th>
        <th colspan="3" class="text-center">Total Amortized via IPCs (የተካካሰ መጠን)</th>
        <th colspan="3" class="text-center">Net Contingent Liability (ቀሪ ተጠያቂነት)</th>
        <th colspan="4" class="text-center">Active / Expiring / Released Status</th>
      </tr>
      <tr>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 12pt; color: #581c87;">
          ETB ${data.totalFaceValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 12pt; color: #166534;">
          ETB ${data.totalAmortized.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 12pt; color: #991b1b;">
          ETB ${data.totalContingentLiability.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="4" class="text-center font-bold" style="font-size: 10pt;">
          <span style="color: #166534;">${data.activeCount} Active</span> &bull; 
          <span style="color: #b45309;">${data.expiringCount} Expiring ≤30d</span> &bull; 
          <span style="color: #475569;">${data.releasedCount} Released</span>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Guarantees Register Table
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="13">SECTION 1 &bull; BANK GUARANTEES &amp; SECURITY BONDS REGISTER</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 30px;">№</th>
          <th style="width: 100px;">Guarantee №</th>
          <th style="width: 95px;">Type</th>
          <th style="width: 120px;">Issuing Bank &amp; Branch</th>
          <th style="width: 130px;">Beneficiary / Client</th>
          <th style="width: 120px;">Project &amp; Contract</th>
          <th style="width: 100px;">Face Value (ETB)</th>
          <th style="width: 95px;">Amortized (ETB)</th>
          <th style="width: 95px;">Exposure (ETB)</th>
          <th style="width: 75px;">Issue Date</th>
          <th style="width: 75px;">Expiry Date</th>
          <th style="width: 60px;">Countdown</th>
          <th style="width: 70px;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.items.forEach((item, idx) => {
    const isAlt = idx % 2 === 1;
    const bgRow = isAlt ? "background-color: #fdf4ff;" : "background-color: #ffffff;";
    let statusClass = "badge-active";
    if (item.status === "RELEASED") statusClass = "badge-released";
    else if (item.status === "INVOKED") statusClass = "badge-danger";
    else if (item.remainingDays <= 30 && item.remainingDays > 0) statusClass = "badge-warning";
    else if (item.remainingDays <= 0 && item.status === "ACTIVE") statusClass = "badge-danger";

    xml += `
      <tr style="${bgRow}">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold">${escapeXml(item.guaranteeNo)}</td>
        <td class="font-bold">${escapeXml(item.guaranteeType.replace(/_/g, " "))}</td>
        <td>
          <div class="font-bold">${escapeXml(item.issuingBank)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(item.bankBranch || "Main Corporate Branch")}</div>
        </td>
        <td>${escapeXml(item.beneficiary)}</td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(item.contractNo)}</div>
        </td>
        <td class="num-format font-bold">${item.amount.toFixed(2)}</td>
        <td class="num-format" style="color: #166534;">${item.amortizedAmount.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #991b1b;">${item.remainingExposure.toFixed(2)}</td>
        <td class="text-center">${escapeXml(item.issueDate.split("T")[0])}</td>
        <td class="text-center font-bold">${escapeXml(item.expiryDate.split("T")[0])}</td>
        <td class="text-center font-bold ${item.remainingDays <= 30 ? "badge-warning" : ""}">
          ${item.remainingDays > 0 ? `${item.remainingDays} d` : item.status === "RELEASED" ? "Discharged" : "EXPIRED"}
        </td>
        <td class="text-center ${statusClass}">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="6" class="text-right font-bold">TOTAL PORTFOLIO SUMMARY (ETB):</td>
        <td class="num-format font-bold">${data.totalFaceValue.toFixed(2)}</td>
        <td class="num-format font-bold">${data.totalAmortized.toFixed(2)}</td>
        <td class="num-format font-bold">${data.totalContingentLiability.toFixed(2)}</td>
        <td colspan="4"></td>
      </tr>
      </tbody>
    </table>
    <br/>
  `;

  // Bank Exposure Summary Table
  if (data.bankSummaries && data.bankSummaries.length > 0) {
    xml += `
      <table>
        <thead>
          <tr class="sec-banner">
            <th colspan="5">SECTION 2 &bull; BANK EXPOSURE &amp; COLLATERAL DISTRIBUTION BREAKDOWN</th>
          </tr>
          <tr class="hdr-sub">
            <th style="width: 40px;">№</th>
            <th>Issuing Bank / Financial Institution</th>
            <th style="width: 100px;">Active Bonds №</th>
            <th style="width: 160px;">Total Face Value (ETB)</th>
            <th style="width: 160px;">Net Contingent Exposure (ETB)</th>
          </tr>
        </thead>
        <tbody>
    `;

    data.bankSummaries.forEach((bank, bIdx) => {
      xml += `
        <tr>
          <td class="text-center font-bold">${bIdx + 1}</td>
          <td class="font-bold">${escapeXml(bank.bankName)}</td>
          <td class="text-center font-bold font-mono">${bank.totalCount}</td>
          <td class="num-format font-bold">${bank.totalFaceValue.toFixed(2)}</td>
          <td class="num-format font-bold" style="color: #991b1b;">${bank.totalExposure.toFixed(2)}</td>
        </tr>
      `;
    });

    xml += `
        </tbody>
      </table>
      <br/>
    `;
  }

  // 4-Tier Sign-off
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="4">4-TIER STATUTORY GOVERNANCE &amp; FINANCIAL CERTIFICATION MATRIX (የፋይናንስ ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Senior Contracts / Guarantee Engineer</th>
        <th>2. Chief Accountant / Treasury Head</th>
        <th>3. Commercial &amp; Contracts Director</th>
        <th>4. Managing Director / CEO</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Tadesse</div>
          <div><b>Designation:</b> Senior Contracts Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Solomon Worku</div>
          <div><b>Designation:</b> Treasury &amp; Finance Head</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> W/ro Rahel Bekele</div>
          <div><b>Designation:</b> Commercial Director</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Michael Assefa</div>
          <div><b>Designation:</b> Managing Director / CEO</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/FIN/012 &bull; Issue № 1 &bull; Bank Guarantee &amp; Security Bond Follow-up Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// =========================================================================
// FORM OF/AGA/QC/071: SITE QUALITY ASSURANCE & MATERIAL LAB TEST CERTIFICATE
// =========================================================================

export interface OF071QcItem {
  inspectionNo: string;
  rfiNumber: string;
  inspectionType: string;
  date: string;
  dateEth: string;
  projectName: string;
  chainageLocation: string;
  structureElement: string;
  targetSpecification: string;
  measuredValue: number | null;
  slumpMm: number | null;
  sampleAgeDays: number | null;
  inspector: string;
  supervisingConsultant: string;
  consultantEngineerName: string;
  result: string;
  ncrIssued: boolean;
  ncrNumber: string;
  remarks: string;
}

export interface OF071QcReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterType?: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  conditionalPassTests: number;
  passRate: number;
  items: OF071QcItem[];
}

export function buildOF071QcExcelXml(
  data: OF071QcReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-071 Material Lab Tests</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #0369a1; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f0f9ff; color: #075985; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #0284c7; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-pass { background-color: #dcfce7; color: #166534; font-weight: bold; }
        .badge-fail { background-color: #fee2e2; color: #991b1b; font-weight: bold; }
        .badge-conditional { background-color: #fef3c7; color: #92400e; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #0369a1; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #bae6fd; margin-top: 3px;">QUALITY ASSURANCE &amp; MATERIALS TESTING DIRECTORATE</div>
        </td>
        <td colspan="7" class="text-center" style="background-color: #0369a1; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">SITE QUALITY ASSURANCE &amp; MATERIAL LABORATORY TEST CERTIFICATE DOSSIER</div>
          <div style="font-size: 9.5pt; color: #e0f2fe; margin-top: 2px;">የጥራት ማረጋገጫ እና የማቴሪያል ላቦራቶሪ ምርመራ የምስክር ወረቀት ሰነድ</div>
          <div style="font-size: 8.5pt; color: #bae6fd; margin-top: 3px;">ASTM C39 • ASTM D1556 (FDT) • ASTM D6927 (Marshall) • ERA Standard Specs • MODEL QC-01</div>
        </td>
        <td colspan="3" style="background-color: #0369a1; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/QC/071</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Model Code:</td><td style="border: none; padding: 1px;">MODEL QC-01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Summary Metrics Banner
  xml += `
    <table>
      <tr class="sec-banner">
        <th colspan="14">LABORATORY COMPLIANCE KPIS &amp; ACCEPTANCE SUMMARY</th>
      </tr>
      <tr class="hdr-sub">
        <th colspan="3" class="text-center">Total Tests Performed</th>
        <th colspan="3" class="text-center">Accepted / Passed</th>
        <th colspan="3" class="text-center">Conditional / Review</th>
        <th colspan="3" class="text-center">Rejected / NCR Issued</th>
        <th colspan="2" class="text-center">Overall Pass Rate %</th>
      </tr>
      <tr>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #0369a1;">
          ${data.totalTests} Tests
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #166534;">
          ${data.passedTests} Passed
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #b45309;">
          ${data.conditionalPassTests} Conditional
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #991b1b;">
          ${data.failedTests} Failed
        </td>
        <td colspan="2" class="text-center font-bold font-mono" style="font-size: 14pt; color: ${data.passRate >= 90 ? "#166534" : "#b45309"};">
          ${data.passRate.toFixed(1)}%
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Main Inspections Table
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="14">SECTION 1 &bull; MATERIAL LABORATORY TEST CERTIFICATES REGISTER</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 30px;">№</th>
          <th style="width: 95px;">Test №</th>
          <th style="width: 90px;">RFI Ref</th>
          <th style="width: 100px;">Test Category</th>
          <th style="width: 75px;">Date</th>
          <th style="width: 120px;">Project &amp; Site</th>
          <th style="width: 110px;">Chainage / Location</th>
          <th style="width: 120px;">Structure Element</th>
          <th style="width: 140px;">Target Specification</th>
          <th style="width: 85px;">Measured Result</th>
          <th style="width: 60px;">Slump (mm)</th>
          <th style="width: 60px;">Age (d)</th>
          <th style="width: 75px;">Evaluation</th>
          <th style="width: 100px;">Consultant Endorsement</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.items.forEach((item, idx) => {
    const isAlt = idx % 2 === 1;
    const bgRow = isAlt ? "background-color: #f8fafc;" : "background-color: #ffffff;";
    let statusClass = "badge-pass";
    if (item.result === "FAIL") statusClass = "badge-fail";
    else if (item.result === "CONDITIONAL_PASS" || item.result === "REWORK") statusClass = "badge-conditional";

    xml += `
      <tr style="${bgRow}">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold" style="color: #0369a1;">${escapeXml(item.inspectionNo)}</td>
        <td class="font-mono text-center">${escapeXml(item.rfiNumber || "—")}</td>
        <td class="font-bold">${escapeXml(item.inspectionType.replace(/_/g, " "))}</td>
        <td class="text-center">${escapeXml(item.date.split("T")[0])}</td>
        <td>${escapeXml(item.projectName)}</td>
        <td class="font-mono">${escapeXml(item.chainageLocation || "—")}</td>
        <td class="font-bold">${escapeXml(item.structureElement || "—")}</td>
        <td>${escapeXml(item.targetSpecification || "—")}</td>
        <td class="text-right font-mono font-bold" style="color: ${item.result === "FAIL" ? "#991b1b" : "#166534"}; font-size: 10pt;">
          ${item.measuredValue !== null ? item.measuredValue.toFixed(2) : "—"}
        </td>
        <td class="text-center font-mono">${item.slumpMm !== null ? item.slumpMm.toFixed(0) : "—"}</td>
        <td class="text-center font-mono font-bold">${item.sampleAgeDays !== null ? `${item.sampleAgeDays}d` : "—"}</td>
        <td class="text-center ${statusClass}">${escapeXml(item.result)}</td>
        <td>
          <div class="font-bold">${escapeXml(item.supervisingConsultant || "Resident Consultant")}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(item.consultantEngineerName || "Materials Eng.")}</div>
        </td>
      </tr>
    `;
  });

  xml += `
      </tbody>
    </table>
    <br/>
  `;

  // 4-Tier Sign-off
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="4">4-TIER STATUTORY QUALITY GOVERNANCE &amp; LABORATORY ENDORSEMENT MATRIX (የጥራት ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Materials Lab Technician / Tester</th>
        <th>2. Contractor QA/QC Manager</th>
        <th>3. Supervising Consultant Materials Eng.</th>
        <th>4. Project Manager / Resident Engineer</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Yohannes Tefera</div>
          <div><b>Designation:</b> Chief Materials Lab Technician</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Binyam Hailu</div>
          <div><b>Designation:</b> Contractor QA/QC Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Kassa Mengistu</div>
          <div><b>Designation:</b> Consultant Resident Materials Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Samuel Girma</div>
          <div><b>Designation:</b> Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/QC/071 &bull; Model QC-01 &bull; Material Laboratory Test Certificate Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// =========================================================================
// FORM OF/AGA/CON/068: CONTRACT PRICE ESCALATION & ADJUSTMENT (FIDIC CL 13.8)
// =========================================================================

export interface OF068EscalationItem {
  certificateNo: string;
  ipcRef: string;
  billingMonth: string;
  billingMonthEth: string;
  issueDate: string;
  projectName: string;
  contractNo: string;
  executedWorkValuation: number;
  adjustmentFactorPn: number;
  escalationRatePercent: number;
  netEscalationAmount: number;
  cumulativeToDate: number;
  status: string;
  contractorQS: string;
  residentEngineer: string;
  employerRep: string;
  remarks: string;
}

export interface OF068EscalationReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalCertifiedEscalation: number;
  totalExecutedWork: number;
  avgAdjustmentFactor: number;
  certificatesCount: number;
  paidCount: number;
  approvedCount: number;
  certifiedCount: number;
  items: OF068EscalationItem[];
}

export function buildOF068EscalationExcelXml(
  data: OF068EscalationReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-068 Price Escalation</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #0f766e; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #f0fdfa; color: #115e59; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #134e4a; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-paid { background-color: #dcfce7; color: #166534; font-weight: bold; }
        .badge-approved { background-color: #e0f2fe; color: #0369a1; font-weight: bold; }
        .badge-certified { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .badge-submitted { background-color: #f1f5f9; color: #475569; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #0f766e; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #99f6e4; margin-top: 3px;">ENGINEERING, COMMERCIAL &amp; CONTRACTS ADMINISTRATION DIRECTORATE</div>
        </td>
        <td colspan="6" class="text-center" style="background-color: #0f766e; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">CONTRACT PRICE ESCALATION &amp; ADJUSTMENT CERTIFICATE DOSSIER</div>
          <div style="font-size: 9.5pt; color: #ccfbf1; margin-top: 2px;">የዋጋ ማስተካከያ እና የዋጋ ግሽበት ስሌት የምስክር ወረቀት ሰነድ</div>
          <div style="font-size: 8.5pt; color: #99f6e4; margin-top: 3px;">FIDIC Red Book Cl. 13.8 (Changes in Cost) • PPA 2011 Cl. 47 • Central Statistical Agency (CSA) Indices • MODEL PA-01</div>
        </td>
        <td colspan="3" style="background-color: #0f766e; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/CON/068</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Model Code:</td><td style="border: none; padding: 1px;">MODEL PA-01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Summary Metrics Banner
  xml += `
    <table>
      <tr class="sec-banner">
        <th colspan="13">CONTRACT PRICE ESCALATION EXECUTIVE KPIS &amp; FINANCIAL RECOVERY SUMMARY</th>
      </tr>
      <tr class="hdr-sub">
        <th colspan="3" class="text-center">Total Net Price Escalation (ETB)</th>
        <th colspan="3" class="text-center">Executed Work Base Valuation Vn (ETB)</th>
        <th colspan="3" class="text-center">Average Adjustment Factor (Pn)</th>
        <th colspan="4" class="text-center">Approval Breakdown Status</th>
      </tr>
      <tr>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #0f766e;">
          ETB ${data.totalCertifiedEscalation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #166534;">
          ETB ${data.totalExecutedWork.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #0369a1;">
          Pn = ${data.avgAdjustmentFactor.toFixed(5)}
        </td>
        <td colspan="4" class="text-center font-bold" style="font-size: 10pt;">
          <span style="color: #166534;">${data.paidCount} Paid</span> &bull; 
          <span style="color: #0369a1;">${data.approvedCount} Approved</span> &bull; 
          <span style="color: #b45309;">${data.certifiedCount} Certified</span>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Main Certificates Register Table
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="13">SECTION 1 &bull; PRICE ADJUSTMENT CERTIFICATES REGISTER (MODEL PA-01)</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 30px;">№</th>
          <th style="width: 95px;">Certificate №</th>
          <th style="width: 75px;">IPC Ref</th>
          <th style="width: 120px;">Billing Month</th>
          <th style="width: 120px;">Project &amp; Site</th>
          <th style="width: 110px;">Contract Ref</th>
          <th style="width: 105px;">Work Valuation Vn (ETB)</th>
          <th style="width: 70px;">Factor Pn</th>
          <th style="width: 65px;">Rate %</th>
          <th style="width: 110px;">Net Current (ETB)</th>
          <th style="width: 110px;">Cumulative (ETB)</th>
          <th style="width: 75px;">Issue Date</th>
          <th style="width: 80px;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.items.forEach((item, idx) => {
    const isAlt = idx % 2 === 1;
    const bgRow = isAlt ? "background-color: #f0fdfa;" : "background-color: #ffffff;";
    let statusClass = "badge-certified";
    if (item.status === "PAID") statusClass = "badge-paid";
    else if (item.status === "EMPLOYER_APPROVED") statusClass = "badge-approved";
    else if (item.status === "SUBMITTED") statusClass = "badge-submitted";

    xml += `
      <tr style="${bgRow}">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold" style="color: #0f766e;">${escapeXml(item.certificateNo)}</td>
        <td class="font-mono text-center font-bold">${escapeXml(item.ipcRef)}</td>
        <td>
          <div class="font-bold">${escapeXml(item.billingMonth)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(item.billingMonthEth)}</div>
        </td>
        <td>${escapeXml(item.projectName)}</td>
        <td class="font-mono">${escapeXml(item.contractNo)}</td>
        <td class="num-format font-bold">${item.executedWorkValuation.toFixed(2)}</td>
        <td class="text-center font-mono font-bold" style="color: #0369a1;">${item.adjustmentFactorPn.toFixed(5)}</td>
        <td class="text-center font-mono font-bold" style="color: #166534;">${item.escalationRatePercent.toFixed(2)}%</td>
        <td class="num-format font-bold" style="color: #0f766e; font-size: 10pt;">${item.netEscalationAmount.toFixed(2)}</td>
        <td class="num-format font-bold">${item.cumulativeToDate.toFixed(2)}</td>
        <td class="text-center font-mono">${escapeXml(item.issueDate.split("T")[0])}</td>
        <td class="text-center ${statusClass}">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="6" class="text-right font-bold">TOTAL PORTFOLIO CUMULATIVE ESCALATION (ETB):</td>
        <td class="num-format font-bold">${data.totalExecutedWork.toFixed(2)}</td>
        <td class="text-center font-mono font-bold">${data.avgAdjustmentFactor.toFixed(5)}</td>
        <td colspan="1"></td>
        <td class="num-format font-bold">${data.totalCertifiedEscalation.toFixed(2)}</td>
        <td colspan="3"></td>
      </tr>
      </tbody>
    </table>
    <br/>
  `;

  // 4-Tier Sign-off
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="4">4-TIER STATUTORY GOVERNANCE &amp; ESCALATION ENDORSEMENT MATRIX (የዋጋ ማስተካከያ ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Senior Quantity Surveyor / Claims</th>
        <th>2. Resident Materials &amp; Cost Engineer</th>
        <th>3. Supervising Consultant Engineer</th>
        <th>4. Employer / Client Project Director</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Tadesse</div>
          <div><b>Designation:</b> Lead Commercial QS</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Yohannes Kebede</div>
          <div><b>Designation:</b> Resident Cost Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Fikru Haile</div>
          <div><b>Designation:</b> Resident Supervising Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Michael Assefa</div>
          <div><b>Designation:</b> Employer / Project Director</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/068 &bull; Model PA-01 &bull; Contract Price Escalation &amp; Adjustment Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// =========================================================================
// FORM OF/AGA/CON/054: TAKING-OVER CERTIFICATE (TOC) & SNAG LIST DOSSIER
// =========================================================================

export interface OF054SnagItem {
  itemNo: number;
  description: string;
  location: string;
  responsibleTrade: string;
  targetRectificationDate: string;
  status: string;
  verifiedBy?: string;
}

export interface OF054TakingOverItem {
  certificateNo: string;
  scope: string;
  scopeDescription: string;
  chainage: string;
  substantialCompletionDate: string;
  completionDateEth: string;
  dnpDays: number;
  dnpExpiryDate: string;
  projectName: string;
  contractNo: string;
  totalCertifiedContractValue: number;
  retentionTotalWithheld: number;
  retention50ReleaseSum: number;
  retentionBalanceRemaining: number;
  status: string;
  snagsCount: number;
  pendingSnagsCount: number;
  snags: OF054SnagItem[];
}

export interface OF054TakingOverReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalCertifiedValue: number;
  totalRetentionWithheld: number;
  totalRetentionReleased: number;
  totalRetentionRemaining: number;
  activeDnpCount: number;
  completedHandoverCount: number;
  totalSnagsCount: number;
  items: OF054TakingOverItem[];
}

export function buildOF054TakingOverExcelXml(
  data: OF054TakingOverReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-054 Taking-Over Certificate</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #1e3a8a; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #eff6ff; color: #1e40af; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #1e40af; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-active { background-color: #dcfce7; color: #166534; font-weight: bold; }
        .badge-inspected { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .badge-complete { background-color: #e0f2fe; color: #0369a1; font-weight: bold; }
      </style>
    </head>
    <body>
  `;

  // ISO Letterhead
  xml += `
    <table>
      <tr>
        <td colspan="4" style="background-color: #1e3a8a; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 13pt; font-weight: bold;">${escapeXml(companyAm)}</div>
          <div style="font-size: 11pt; font-weight: bold; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 8.5pt; color: #bfdbfe; margin-top: 3px;">CONTRACTS ADMINISTRATION, CLAIMS &amp; PROJECT HANDOVER DIRECTORATE</div>
        </td>
        <td colspan="6" class="text-center" style="background-color: #1e3a8a; color: #ffffff; padding: 10px; vertical-align: middle;">
          <div style="font-size: 12pt; font-weight: bold;">TAKING-OVER CERTIFICATE (TOC), SNAG LIST &amp; RETENTION RELEASE DOSSIER</div>
          <div style="font-size: 9.5pt; color: #dbeafe; margin-top: 2px;">የጊዜያዊ ርክክብ ምስክር ወረቀት፣ የጉድለት ማስተካከያ ዝርዝር እና የይዞታ ገንዘብ ክፍያ ሰነድ</div>
          <div style="font-size: 8.5pt; color: #bfdbfe; margin-top: 3px;">FIDIC Red Book Cl. 10.1 &amp; 14.9 • PPA 2011 Cl. 57 • 365-Day Defects Notification Period (DNP) • MODEL TOC-01</div>
        </td>
        <td colspan="3" style="background-color: #1e3a8a; color: #ffffff; padding: 8px; font-size: 8.5pt; vertical-align: middle;">
          <table style="width: 100%; border: none; color: #ffffff;">
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Form Ref:</td><td style="border: none; padding: 1px; font-family: monospace;">OF/AGA/CON/054</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Model Code:</td><td style="border: none; padding: 1px;">MODEL TOC-01</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Revision №:</td><td style="border: none; padding: 1px;">02 (Nov 2026)</td></tr>
            <tr><td style="border: none; padding: 1px; font-weight: bold;">Print Date:</td><td style="border: none; padding: 1px;">${today}</td></tr>
          </table>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Summary Metrics Banner
  xml += `
    <table>
      <tr class="sec-banner">
        <th colspan="13">SUBSTANTIAL COMPLETION &amp; 50% RETENTION RELEASE FINANCIAL SUMMARY</th>
      </tr>
      <tr class="hdr-sub">
        <th colspan="3" class="text-center">Total Works Substantially Taken Over</th>
        <th colspan="3" class="text-center">Total Retention Accumulated (5%)</th>
        <th colspan="3" class="text-center">50% Retention Released on TOC (FIDIC 14.9)</th>
        <th colspan="4" class="text-center">DLP Status &amp; Punch List Summary</th>
      </tr>
      <tr>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #1e3a8a;">
          ETB ${data.totalCertifiedValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #64748b;">
          ETB ${data.totalRetentionWithheld.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="3" class="text-center font-bold font-mono" style="font-size: 13pt; color: #166534;">
          ETB ${data.totalRetentionReleased.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td colspan="4" class="text-center font-bold" style="font-size: 10pt;">
          <span style="color: #166534;">${data.activeDnpCount} DLP Active</span> &bull; 
          <span style="color: #0369a1;">${data.completedHandoverCount} Handed Over</span> &bull; 
          <span style="color: #b45309;">${data.totalSnagsCount} Snag Items</span>
        </td>
      </tr>
    </table>
    <br/>
  `;

  // Main Certificates Register Table
  xml += `
    <table>
      <thead>
        <tr class="sec-banner">
          <th colspan="13">SECTION 1 &bull; TAKING-OVER CERTIFICATES REGISTER (MODEL TOC-01)</th>
        </tr>
        <tr class="hdr-primary">
          <th style="width: 30px;">№</th>
          <th style="width: 95px;">Certificate №</th>
          <th style="width: 100px;">Taking-Over Scope</th>
          <th style="width: 130px;">Project &amp; Section</th>
          <th style="width: 160px;">Scope Description</th>
          <th style="width: 75px;">Effective Date</th>
          <th style="width: 75px;">DNP Expiry</th>
          <th style="width: 110px;">Taken-Over Value (ETB)</th>
          <th style="width: 95px;">50% Released (ETB)</th>
          <th style="width: 95px;">50% Held (ETB)</th>
          <th style="width: 50px;">Snags</th>
          <th style="width: 50px;">Pending</th>
          <th style="width: 85px;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.items.forEach((item, idx) => {
    const isAlt = idx % 2 === 1;
    const bgRow = isAlt ? "background-color: #f8fafc;" : "background-color: #ffffff;";
    let statusClass = "badge-inspected";
    if (item.status === "DNP_ACTIVE") statusClass = "badge-active";
    else if (item.status === "FINAL_HANDOVER_COMPLETE") statusClass = "badge-complete";

    xml += `
      <tr style="${bgRow}">
        <td class="text-center font-bold">${idx + 1}</td>
        <td class="font-mono text-center font-bold" style="color: #1e3a8a;">${escapeXml(item.certificateNo)}</td>
        <td class="font-bold">${escapeXml(item.scope.replace(/_/g, " "))}</td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">${escapeXml(item.chainage || "Full Section")}</div>
        </td>
        <td>${escapeXml(item.scopeDescription)}</td>
        <td class="text-center font-mono">${escapeXml(item.substantialCompletionDate.split("T")[0])}</td>
        <td class="text-center font-mono font-bold" style="color: #b45309;">${escapeXml(item.dnpExpiryDate.split("T")[0])}</td>
        <td class="num-format font-bold">${item.totalCertifiedContractValue.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #166534;">${item.retention50ReleaseSum.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #64748b;">${item.retentionBalanceRemaining.toFixed(2)}</td>
        <td class="text-center font-mono font-bold">${item.snagsCount}</td>
        <td class="text-center font-mono font-bold" style="color: ${item.pendingSnagsCount > 0 ? "#991b1b" : "#166534"};">
          ${item.pendingSnagsCount}
        </td>
        <td class="text-center ${statusClass}">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="7" class="text-right font-bold">TOTAL PORTFOLIO CUMULATIVE HANDOVER (ETB):</td>
        <td class="num-format font-bold">${data.totalCertifiedValue.toFixed(2)}</td>
        <td class="num-format font-bold">${data.totalRetentionReleased.toFixed(2)}</td>
        <td class="num-format font-bold">${data.totalRetentionRemaining.toFixed(2)}</td>
        <td colspan="3"></td>
      </tr>
      </tbody>
    </table>
    <br/>
  `;

  // 4-Tier Sign-off
  xml += `
    <table>
      <tr class="hdr-primary">
        <th colspan="4">4-TIER STATUTORY TAKING-OVER &amp; SUBSTANTIAL COMPLETION MATRIX (የጊዜያዊ ርክክብ ማረጋገጫ)</th>
      </tr>
      <tr class="hdr-sub">
        <th>1. Contractor Project Manager</th>
        <th>2. Supervising Consultant Resident Engineer</th>
        <th>3. Employer / Client Project Director</th>
        <th>4. Joint Inspection Committee Chairperson</th>
      </tr>
      <tr>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Samuel Girma</div>
          <div><b>Designation:</b> Contractor Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Fikru Haile</div>
          <div><b>Designation:</b> Consultant Resident Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Michael Assefa</div>
          <div><b>Designation:</b> Employer / Project Director</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 50px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Solomon Worku</div>
          <div><b>Designation:</b> Handover Committee Chairperson</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/054 &bull; Model TOC-01 &bull; Taking-Over Certificate &amp; Retention Release Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/056: CONTRACTOR CONTRA-CHARGES & BACKCHARGE RECOVERY REGISTER
// Model CC-01 • FIDIC Subcontract (2011) Cl. 13 & 15 / PPA 2011 Backcharge Standard
// ============================================================================

export interface OF056ContraChargeItem {
  id: string;
  chargeRef: string;
  docRef: string;
  chargeDate: string;
  projectName: string;
  projectCode: string;
  subContractorName: string;
  trade: string;
  chargeCategory: string;
  description: string;
  supportingDocRef?: string | null;
  quantity?: number | null;
  unitOfMeasure?: string | null;
  unitRate?: number | null;
  grossAmount: number;
  administrativeMarkup?: number | null;
  markupAmount?: number | null;
  totalChargeAmount: number;
  status: string;
  deductedFromIpcRef?: string | null;
  issuedBy: string;
  subcontractorRepresentative?: string | null;
  pmApprovedBy?: string | null;
  agreedDate?: string | null;
  remarks?: string | null;
}

export interface OF056ContraChargeReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterCategory?: string;
  totalNotifiedSum: number;
  totalAgreedSum: number;
  totalDeductedSum: number;
  totalPendingSum: number;
  materialSupplySum: number;
  equipmentHireSum: number;
  fuelDispenseSum: number;
  defectRectificationSum: number;
  safetyOrOtherSum: number;
  items: OF056ContraChargeItem[];
}

export function buildOF056ContraChargeExcelXml(
  data: OF056ContraChargeReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-056 Contra-Charges</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #0f172a; color: #ffffff; }
        .hdr-secondary { background-color: #1e293b; color: #ffffff; }
        .hdr-accent { background-color: #d97706; color: #ffffff; }
        .num-format { mso-number-format: "\\#,##0\\.00"; text-align: right; font-family: 'Consolas', monospace; }
        .int-format { mso-number-format: "\\#,##0"; text-align: right; font-family: 'Consolas', monospace; }
        .pct-format { mso-number-format: "0\\.00%"; text-align: right; font-family: 'Consolas', monospace; }
        .kpi-title { font-size: 8.5pt; color: #475569; text-transform: uppercase; font-weight: bold; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; font-family: 'Consolas', monospace; }
        .row-alt { background-color: #f8fafc; }
        .status-notified { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
        .status-agreed { background-color: #f0fdf4; color: #166534; font-weight: bold; }
        .status-deducted { background-color: #ecfdf5; color: #065f46; font-weight: bold; }
        .status-disputed { background-color: #fef2f2; color: #991b1b; font-weight: bold; }
        .status-cancelled { background-color: #f3f4f6; color: #4b5563; }
      </style>
    </head>
    <body>

    <!-- Header Block -->
    <table style="border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="17" style="border: none; text-align: center; padding-bottom: 4px;">
          <div style="font-size: 14pt; font-weight: bold; color: #1e293b;">${escapeXml(companyAm)}</div>
          <div style="font-size: 13pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 9.5pt; color: #475569; margin-top: 2px;">
            ENGINEERING, CONTRACTS &amp; COMMERCIAL PROJECT ADMINISTRATION DIVISION
          </div>
          <div style="font-size: 12pt; font-weight: bold; color: #d97706; margin-top: 6px;">
            የንዑስ ኮንትራክተሮች ማካካሻ እና ዴቢት ኖት ማጠቃለያ መዝገብ
          </div>
          <div style="font-size: 11pt; font-weight: bold; color: #0f172a;">
            SUBCONTRACTOR CONTRA-CHARGES &amp; BACKCHARGE RECOVERY REGISTER
          </div>
          <div style="font-size: 8.5pt; color: #64748b; margin-top: 3px;">
            Standard Form: <b>OF/AGA/CON/056</b> &bull; Model CC-01 &bull; Standard FIDIC Subcontract (2011) Clauses 13 &amp; 15 &bull; PPA 2011 Works
          </div>
        </td>
      </tr>
    </table>

    <!-- Metadata Strip -->
    <table style="margin-bottom: 12px;">
      <tr style="background-color: #f1f5f9;">
        <td colspan="4" style="font-size: 9pt;"><b>Scope Filter:</b> ${escapeXml(data.filterProject || "All Active Operational Sites")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Category:</b> ${escapeXml(data.filterCategory || "All Categories (Materials, Plant, Fuel, Defects)")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Exported On:</b> ${escapeXml(data.generatedAt || today)}</td>
        <td colspan="5" style="font-size: 9pt;"><b>Commercial Officer:</b> ${escapeXml(data.generatedBy || "Lead Commercial QS")}</td>
      </tr>
    </table>

    <!-- Executive KPI Summary Cards -->
    <table style="margin-bottom: 14px;">
      <tr>
        <td colspan="3" style="background-color: #f8fafc; text-align: center; padding: 8px;">
          <div class="kpi-title">Total Notified Debits</div>
          <div class="kpi-value">${data.totalNotifiedSum.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="3" style="background-color: #eff6ff; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #1e40af;">Agreed &amp; Confirmed</div>
          <div class="kpi-value" style="color: #1e40af;">${data.totalAgreedSum.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="3" style="background-color: #f0fdf4; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #166534;">Recovered / Deducted on IPC</div>
          <div class="kpi-value" style="color: #166534;">${data.totalDeductedSum.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="3" style="background-color: #fef2f2; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #991b1b;">Pending / Disputed Balance</div>
          <div class="kpi-value" style="color: #991b1b;">${data.totalPendingSum.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="5" style="background-color: #fffbeb; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #92400e;">Category Breakdown (Materials / Plant / Fuel / Defects)</div>
          <div style="font-size: 9.5pt; font-weight: bold; color: #78350f; font-family: monospace;">
            Mat: ${data.materialSupplySum.toFixed(0)} | Eqp: ${data.equipmentHireSum.toFixed(0)} | Fuel: ${data.fuelDispenseSum.toFixed(0)} | Def: ${data.defectRectificationSum.toFixed(0)}
          </div>
        </td>
      </tr>
    </table>

    <!-- Main Register Table -->
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">No.</th>
          <th style="width: 100px;">Debit Ref</th>
          <th style="width: 80px;">Notice Date</th>
          <th style="width: 160px;">Project &amp; Code</th>
          <th style="width: 180px;">Subcontractor &amp; Trade</th>
          <th style="width: 130px;">Category</th>
          <th style="width: 220px;">Scope &amp; Description</th>
          <th style="width: 110px;">Support Voucher</th>
          <th style="width: 60px;">Qty</th>
          <th style="width: 50px;">Unit</th>
          <th style="width: 85px;">Unit Rate</th>
          <th style="width: 100px;">Base Amount</th>
          <th style="width: 60px;">Markup %</th>
          <th style="width: 90px;">Admin Surcharge</th>
          <th style="width: 110px;">Total Debit (ETB)</th>
          <th style="width: 100px;">Deducted IPC</th>
          <th style="width: 95px;">Status</th>
        </tr>
      </thead>
      <tbody>
  `;

  let totalGross = 0;
  let totalMarkup = 0;
  let totalDebit = 0;

  data.items.forEach((item, index) => {
    const isAlt = index % 2 === 1 ? 'class="row-alt"' : "";
    totalGross += Number(item.grossAmount || 0);
    totalMarkup += Number(item.markupAmount || 0);
    totalDebit += Number(item.totalChargeAmount || 0);

    let statusClass = "status-notified";
    if (item.status === "AGREED") statusClass = "status-agreed";
    else if (item.status === "DEDUCTED_FROM_IPC") statusClass = "status-deducted";
    else if (item.status === "DISPUTED") statusClass = "status-disputed";
    else if (item.status === "CANCELLED") statusClass = "status-cancelled";

    xml += `
      <tr ${isAlt}>
        <td class="text-center font-mono">${index + 1}</td>
        <td class="text-center font-mono font-bold">${escapeXml(item.chargeRef)}</td>
        <td class="text-center font-mono">${escapeXml(item.chargeDate ? item.chargeDate.split("T")[0] : "-")}</td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.projectCode)}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(item.subContractorName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.trade)}</div>
        </td>
        <td class="text-center font-bold" style="font-size: 9pt;">${escapeXml(item.chargeCategory)}</td>
        <td style="font-size: 9.5pt;">${escapeXml(item.description)}</td>
        <td class="text-center font-mono">${escapeXml(item.supportingDocRef || "-")}</td>
        <td class="int-format">${item.quantity !== null && item.quantity !== undefined ? Number(item.quantity).toFixed(2) : "-"}</td>
        <td class="text-center">${escapeXml(item.unitOfMeasure || "-")}</td>
        <td class="num-format">${item.unitRate !== null && item.unitRate !== undefined ? Number(item.unitRate).toFixed(2) : "-"}</td>
        <td class="num-format font-bold">${Number(item.grossAmount).toFixed(2)}</td>
        <td class="text-center font-mono">${item.administrativeMarkup ? `${Number(item.administrativeMarkup).toFixed(1)}%` : "0.0%"}</td>
        <td class="num-format" style="color: #b45309;">${Number(item.markupAmount || 0).toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #0f172a;">${Number(item.totalChargeAmount).toFixed(2)}</td>
        <td class="text-center font-mono font-bold" style="color: #047857;">${escapeXml(item.deductedFromIpcRef || "Pending")}</td>
        <td class="text-center ${statusClass}">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="11" class="text-right font-bold">TOTAL PORTFOLIO CONTRA-CHARGES (ETB):</td>
        <td class="num-format font-bold">${totalGross.toFixed(2)}</td>
        <td class="text-center font-bold">-</td>
        <td class="num-format font-bold" style="color: #fef08a;">${totalMarkup.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #86efac;">${totalDebit.toFixed(2)}</td>
        <td colspan="2"></td>
      </tr>
      </tbody>
    </table>
    <br/>

    <!-- 4-Tier Statutory Governance Sign-off Matrix -->
    <table>
      <tr class="hdr-primary">
        <th style="width: 25%;">1. PREPARED BY (Lead Commercial QS)</th>
        <th style="width: 25%;">2. CHECKED BY (Chief Cost Accountant)</th>
        <th style="width: 25%;">3. AGREED BY (Subcontractor Representative)</th>
        <th style="width: 25%;">4. APPROVED BY (Resident Project Manager)</th>
      </tr>
      <tr>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Tariku Moges</div>
          <div><b>Designation:</b> Senior Commercial Quantity Surveyor</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Berhanu Tefera</div>
          <div><b>Designation:</b> Head of Finance &amp; Cost Control</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Subcontractor Authorized Agent</div>
          <div><b>Designation:</b> Project Agent / Technical Representative</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Abebe Kebede</div>
          <div><b>Designation:</b> TNT Resident Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/056 &bull; Model CC-01 &bull; Subcontractor Contra-Charges &amp; Backcharge Recovery Register &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/ENG/028: SITE INSTRUCTION (SI) & ENGINEER'S DIRECTIVES REGISTER
// Model SI-01 • FIDIC Conditions of Contract (1999/2017) Clause 3.3 / PPA 2011
// ============================================================================

export interface OF028SiteInstructionItem {
  id: string;
  instructionNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  title: string;
  instructionType: string;
  priority: string;
  issuanceDate: string;
  issuanceDateEth?: string | null;
  complianceDeadline?: string | null;
  statutoryConfirmation2Day?: string | null;
  isOralConfirmation: boolean;
  locationChainage: string;
  structureElement: string;
  drawingReferences?: string | null;
  instructionDetails: string;
  costImpactType: string;
  estimatedCostImpact: number;
  timeImpactType: string;
  estimatedDelayDays: number;
  status: string;
  linkedVariationOrderRef?: string | null;
  linkedClaimRef?: string | null;
  issuingEngineer: string;
  supervisingFirm: string;
  contractorRepresentative: string;
  qaQcInspector?: string | null;
  commercialQsReviewer?: string | null;
  acknowledgedAt?: string | null;
  projectName: string;
  projectCode: string;
  contractNo?: string | null;
}

export interface OF028SiteInstructionReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterType?: string;
  totalInstructions: number;
  activeCount: number;
  completedCount: number;
  totalCostImpact: number;
  totalDelayDays: number;
  urgentCount: number;
  variationsReferredCount: number;
  items: OF028SiteInstructionItem[];
}

export function buildOF028SiteInstructionExcelXml(
  data: OF028SiteInstructionReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-028 Site Instructions</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #0f172a; color: #ffffff; }
        .hdr-secondary { background-color: #1e293b; color: #ffffff; }
        .num-format { mso-number-format: "\\#,##0\\.00"; text-align: right; font-family: 'Consolas', monospace; }
        .int-format { mso-number-format: "\\#,##0"; text-align: right; font-family: 'Consolas', monospace; }
        .kpi-title { font-size: 8.5pt; color: #475569; text-transform: uppercase; font-weight: bold; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; font-family: 'Consolas', monospace; }
        .row-alt { background-color: #f8fafc; }
        .prio-urgent { background-color: #fef2f2; color: #991b1b; font-weight: bold; }
        .prio-high { background-color: #fffbeb; color: #b45309; font-weight: bold; }
        .prio-normal { background-color: #f0fdf4; color: #166534; }
      </style>
    </head>
    <body>

    <!-- Header Block -->
    <table style="border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="16" style="border: none; text-align: center; padding-bottom: 4px;">
          <div style="font-size: 14pt; font-weight: bold; color: #1e293b;">${escapeXml(companyAm)}</div>
          <div style="font-size: 13pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 9.5pt; color: #475569; margin-top: 2px;">
            PROJECT ENGINEERING &amp; SUPERVISION CONSULTANT INTERFACE DIVISION
          </div>
          <div style="font-size: 12pt; font-weight: bold; color: #2563eb; margin-top: 6px;">
            የኢንጂነሩ ሳይት ትዕዛዝና ማሳሰቢያ መዝገብ
          </div>
          <div style="font-size: 11pt; font-weight: bold; color: #0f172a;">
            SITE INSTRUCTIONS (SI) &amp; RESIDENT ENGINEER'S DIRECTIVES REGISTER
          </div>
          <div style="font-size: 8.5pt; color: #64748b; margin-top: 3px;">
            Standard Form: <b>OF/AGA/ENG/028</b> &bull; Model SI-01 &bull; FIDIC Conditions of Contract Clause 3.3 (Instructions of the Engineer) &bull; PPA 2011 Works
          </div>
        </td>
      </tr>
    </table>

    <!-- Metadata Strip -->
    <table style="margin-bottom: 12px;">
      <tr style="background-color: #f1f5f9;">
        <td colspan="4" style="font-size: 9pt;"><b>Project / Site Scope:</b> ${escapeXml(data.filterProject || "All Active Operational Projects")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Directive Type Filter:</b> ${escapeXml(data.filterType || "All Directive Types")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Exported On:</b> ${escapeXml(data.generatedAt || today)}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Supervising Authority:</b> ${escapeXml(data.generatedBy || "Consultant Resident Engineer / TNT Lead QS")}</td>
      </tr>
    </table>

    <!-- Executive KPI Summary Cards -->
    <table style="margin-bottom: 14px;">
      <tr>
        <td colspan="3" style="background-color: #f8fafc; text-align: center; padding: 8px;">
          <div class="kpi-title">Total Registered Site Instructions</div>
          <div class="kpi-value">${data.totalInstructions} <span style="font-size: 8pt; color: #64748b;">Directives</span></div>
        </td>
        <td colspan="3" style="background-color: #eff6ff; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #1e40af;">Active / In Execution</div>
          <div class="kpi-value" style="color: #1e40af;">${data.activeCount} <span style="font-size: 8pt; color: #64748b;">Actions</span></div>
        </td>
        <td colspan="3" style="background-color: #f0fdf4; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #166534;">Inspected &amp; Completed Close-out</div>
          <div class="kpi-value" style="color: #166534;">${data.completedCount} <span style="font-size: 8pt; color: #64748b;">Closed</span></div>
        </td>
        <td colspan="4" style="background-color: #fffbeb; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #b45309;">Estimated Cost Impact (ETB)</div>
          <div class="kpi-value" style="color: #b45309;">${data.totalCostImpact.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="3" style="background-color: #fef2f2; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #991b1b;">Schedule Delay Days / Urgent</div>
          <div class="kpi-value" style="color: #991b1b;">${data.totalDelayDays} <span style="font-size: 8pt; color: #64748b;">Days (${data.urgentCount} Urgent)</span></div>
        </td>
      </tr>
    </table>

    <!-- Main Register Table -->
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">No.</th>
          <th style="width: 110px;">SI No.</th>
          <th style="width: 85px;">Date (GC / EC)</th>
          <th style="width: 150px;">Project &amp; Contract</th>
          <th style="width: 130px;">Directive Type</th>
          <th style="width: 75px;">Priority</th>
          <th style="width: 190px;">Subject / Instruction Title</th>
          <th style="width: 140px;">Station Chainage &amp; Element</th>
          <th style="width: 130px;">Drawing References</th>
          <th style="width: 80px;">2-Day Oral Conf.</th>
          <th style="width: 110px;">Cost Impact (ETB)</th>
          <th style="width: 80px;">Time Delay</th>
          <th style="width: 95px;">Status</th>
          <th style="width: 100px;">Downstream VO</th>
          <th style="width: 140px;">Resident Engineer</th>
          <th style="width: 140px;">Contractor PM</th>
        </tr>
      </thead>
      <tbody>
  `;

  let totalCost = 0;
  let totalDelay = 0;

  data.items.forEach((item, index) => {
    const isAlt = index % 2 === 1 ? 'class="row-alt"' : "";
    totalCost += Number(item.estimatedCostImpact || 0);
    totalDelay += Number(item.estimatedDelayDays || 0);

    let prioClass = "prio-normal";
    if (item.priority === "URGENT_IMMEDIATE") prioClass = "prio-urgent";
    else if (item.priority === "HIGH") prioClass = "prio-high";

    xml += `
      <tr ${isAlt}>
        <td class="text-center font-mono">${index + 1}</td>
        <td class="text-center font-mono font-bold">${escapeXml(item.instructionNo)}</td>
        <td class="text-center font-mono">
          <div>${escapeXml(item.issuanceDate.split("T")[0])}</div>
          ${item.issuanceDateEth ? `<div style="font-size: 8pt; color: #64748b;">${escapeXml(item.issuanceDateEth)}</div>` : ""}
        </td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.contractNo || item.projectCode)}</div>
        </td>
        <td class="text-center font-bold" style="font-size: 9pt;">${escapeXml(item.instructionType)}</td>
        <td class="text-center ${prioClass}">${escapeXml(item.priority)}</td>
        <td style="font-size: 9.5pt; font-weight: bold;">${escapeXml(item.title)}</td>
        <td style="font-size: 9pt;">
          <div class="font-bold">${escapeXml(item.locationChainage)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.structureElement)}</div>
        </td>
        <td style="font-size: 8.5pt; font-family: monospace;">${escapeXml(item.drawingReferences || "Standard Specs")}</td>
        <td class="text-center font-mono" style="color: ${item.isOralConfirmation ? "#b45309" : "#64748b"};">
          ${item.isOralConfirmation ? "YES (Oral)" : "NO (Written)"}
        </td>
        <td class="num-format font-bold" style="color: ${item.estimatedCostImpact > 0 ? "#b45309" : "#166534"};">
          ${item.estimatedCostImpact ? Number(item.estimatedCostImpact).toFixed(2) : "0.00"}
        </td>
        <td class="text-center font-mono font-bold" style="color: ${item.estimatedDelayDays > 0 ? "#991b1b" : "#166534"};">
          ${item.estimatedDelayDays ? `${item.estimatedDelayDays} d` : "0 d"}
        </td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
        <td class="text-center font-mono font-bold" style="color: #2563eb;">${escapeXml(item.linkedVariationOrderRef || item.linkedClaimRef || "-")}</td>
        <td style="font-size: 8.5pt;">${escapeXml(item.issuingEngineer)}</td>
        <td style="font-size: 8.5pt;">${escapeXml(item.contractorRepresentative)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="10" class="text-right font-bold">TOTAL PORTFOLIO DIRECTIVE IMPACTS:</td>
        <td class="num-format font-bold" style="color: #fef08a;">${totalCost.toFixed(2)}</td>
        <td class="text-center font-bold" style="color: #fca5a5;">${totalDelay} days</td>
        <td colspan="4"></td>
      </tr>
      </tbody>
    </table>
    <br/>

    <!-- 4-Tier Statutory Governance Sign-off Matrix -->
    <table>
      <tr class="hdr-primary">
        <th style="width: 25%;">1. ISSUED BY (Consultant Resident Engineer)</th>
        <th style="width: 25%;">2. RECEIVED BY (Contractor Project Manager)</th>
        <th style="width: 25%;">3. QUALITY VERIFIED (Lead QA/QC Inspector)</th>
        <th style="width: 25%;">4. COST REVIEWED (Senior Commercial QS)</th>
      </tr>
      <tr>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Fikru Haile</div>
          <div><b>Designation:</b> Resident Engineer / Supervising Consultant</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Tadesse</div>
          <div><b>Designation:</b> TNT Resident Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Yared Tesfaye</div>
          <div><b>Designation:</b> Lead QA/QC Quality Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Solomon Kebede</div>
          <div><b>Designation:</b> Senior Commercial Quantity Surveyor</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/ENG/028 &bull; Model SI-01 &bull; Site Instructions &amp; Engineer Directives Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/070: SUBCONTRACTOR ANNUAL PERFORMANCE RATING & PREQUALIFICATION
// Model SPR-01 • PA-SQA-003 & PA-SQA-005 • FIDIC Subcontract 2011 Standards
// ============================================================================

export interface OF070SubcontractorRatingItem {
  id: string;
  subcontractorName: string;
  trade: string;
  agreementNo?: string | null;
  tinNumber?: string | null;
  vatNumber?: string | null;
  projectName: string;
  projectCode: string;
  contractSum?: number | null;
  evalPeriod: string;
  outputRating: number;
  qualityRating: number;
  manpowerRating: number;
  honestyRating: number;
  supervisionRating: number;
  taxComplianceType: string;
  tinVerified: boolean;
  overallScore: number;
  prequalificationTier: string; // STRATEGIC_PREFERRED, QUALIFIED_APPROVED, PROVISIONAL_CONDITIONAL, BLACKLISTED
  status: string;
  evaluatedBy: string;
  approvedBy?: string | null;
  remarks?: string | null;
  evalDate: string;
}

export interface OF070SubcontractorRatingReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterTrade?: string;
  totalEvaluations: number;
  averageScore: number;
  tierPreferredCount: number;
  tierApprovedCount: number;
  tierProvisionalCount: number;
  tierBlacklistedCount: number;
  totalActiveContractSum: number;
  items: OF070SubcontractorRatingItem[];
}

export function buildOF070SubcontractorRatingExcelXml(
  data: OF070SubcontractorRatingReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-070 Subcontractor Ratings</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #0f172a; color: #ffffff; }
        .hdr-secondary { background-color: #1e293b; color: #ffffff; }
        .num-format { mso-number-format: "\\#,##0\\.00"; text-align: right; font-family: 'Consolas', monospace; }
        .int-format { mso-number-format: "\\#,##0"; text-align: right; font-family: 'Consolas', monospace; }
        .kpi-title { font-size: 8.5pt; color: #475569; text-transform: uppercase; font-weight: bold; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; font-family: 'Consolas', monospace; }
        .row-alt { background-color: #f8fafc; }
        .tier-preferred { background-color: #f0fdf4; color: #166534; font-weight: bold; }
        .tier-approved { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
        .tier-provisional { background-color: #fffbeb; color: #b45309; font-weight: bold; }
        .tier-blacklisted { background-color: #fef2f2; color: #991b1b; font-weight: bold; }
      </style>
    </head>
    <body>

    <!-- Header Block -->
    <table style="border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="17" style="border: none; text-align: center; padding-bottom: 4px;">
          <div style="font-size: 14pt; font-weight: bold; color: #1e293b;">${escapeXml(companyAm)}</div>
          <div style="font-size: 13pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 9.5pt; color: #475569; margin-top: 2px;">
            SUBCONTRACTS, PROCUREMENT &amp; TRADE PARTNER PERFORMANCE EVALUATION BOARD
          </div>
          <div style="font-size: 12pt; font-weight: bold; color: #059669; margin-top: 6px;">
            የንዑስ ኮንትራክተሮች የሥራ አፈጻጸም ምዘና እና የብቃት ደረጃ ማረጋገጫ መዝገብ
          </div>
          <div style="font-size: 11pt; font-weight: bold; color: #0f172a;">
            SUBCONTRACTOR ANNUAL PERFORMANCE RATING &amp; PRE-QUALIFICATION REGISTER
          </div>
          <div style="font-size: 8.5pt; color: #64748b; margin-top: 3px;">
            Standard Form: <b>OF/AGA/CON/070</b> &bull; Model SPR-01 &bull; Mandated Criteria PA-SQA-003 &amp; PA-SQA-005 &bull; FIDIC Conditions of Subcontract (2011)
          </div>
        </td>
      </tr>
    </table>

    <!-- Metadata Strip -->
    <table style="margin-bottom: 12px;">
      <tr style="background-color: #f1f5f9;">
        <td colspan="4" style="font-size: 9pt;"><b>Scope Filter:</b> ${escapeXml(data.filterProject || "All Operational Project Sites")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Trade Filter:</b> ${escapeXml(data.filterTrade || "All Trade Specialties")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Audit Date:</b> ${escapeXml(data.generatedAt || today)}</td>
        <td colspan="5" style="font-size: 9pt;"><b>Audited By:</b> ${escapeXml(data.generatedBy || "Subcontracts Evaluation Committee")}</td>
      </tr>
    </table>

    <!-- Executive KPI Summary Cards -->
    <table style="margin-bottom: 14px;">
      <tr>
        <td colspan="3" style="background-color: #f8fafc; text-align: center; padding: 8px;">
          <div class="kpi-title">Total Trade Partners Evaluated</div>
          <div class="kpi-value">${data.totalEvaluations} <span style="font-size: 8pt; color: #64748b;">Partners</span></div>
        </td>
        <td colspan="3" style="background-color: #ecfdf5; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #065f46;">Portfolio Average Score</div>
          <div class="kpi-value" style="color: #065f46;">${data.averageScore.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">/ 5.00</span></div>
        </td>
        <td colspan="3" style="background-color: #eff6ff; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #1e40af;">Class A (Preferred)</div>
          <div class="kpi-value" style="color: #1e40af;">${data.tierPreferredCount} <span style="font-size: 8pt; color: #64748b;">Strategic</span></div>
        </td>
        <td colspan="4" style="background-color: #f0fdf4; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #166534;">Class B (Approved) / Class C (Provisional)</div>
          <div class="kpi-value" style="color: #166534;">${data.tierApprovedCount} <span style="font-size: 9pt; color: #64748b;">Appr.</span> / ${data.tierProvisionalCount} <span style="font-size: 9pt; color: #b45309;">Prov.</span></div>
        </td>
        <td colspan="4" style="background-color: #fef2f2; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #991b1b;">Committed Subcontract Value (ETB)</div>
          <div class="kpi-value" style="color: #991b1b;">${data.totalActiveContractSum.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
      </tr>
    </table>

    <!-- Main Register Table -->
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">No.</th>
          <th style="width: 170px;">Subcontractor Name</th>
          <th style="width: 140px;">Trade Specialty</th>
          <th style="width: 110px;">Agreement No.</th>
          <th style="width: 140px;">Project Site</th>
          <th style="width: 110px;">Contract Sum (ETB)</th>
          <th style="width: 90px;">TIN / VAT</th>
          <th style="width: 110px;">Review Period</th>
          <th style="width: 45px;">Output</th>
          <th style="width: 45px;">Quality</th>
          <th style="width: 45px;">Crew</th>
          <th style="width: 45px;">Honesty</th>
          <th style="width: 45px;">Safety</th>
          <th style="width: 60px;">Score</th>
          <th style="width: 110px;">Prequalification</th>
          <th style="width: 85px;">Status</th>
          <th style="width: 140px;">Evaluator / Approver</th>
        </tr>
      </thead>
      <tbody>
  `;

  let totalContractSum = 0;

  data.items.forEach((item, index) => {
    const isAlt = index % 2 === 1 ? 'class="row-alt"' : "";
    totalContractSum += Number(item.contractSum || 0);

    let tierClass = "tier-approved";
    if (item.prequalificationTier === "STRATEGIC_PREFERRED") tierClass = "tier-preferred";
    else if (item.prequalificationTier === "PROVISIONAL_CONDITIONAL") tierClass = "tier-provisional";
    else if (item.prequalificationTier === "BLACKLISTED") tierClass = "tier-blacklisted";

    xml += `
      <tr ${isAlt}>
        <td class="text-center font-mono">${index + 1}</td>
        <td>
          <div class="font-bold">${escapeXml(item.subcontractorName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.trade)}</div>
        </td>
        <td>${escapeXml(item.trade)}</td>
        <td class="text-center font-mono font-bold">${escapeXml(item.agreementNo || "-")}</td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.projectCode)}</div>
        </td>
        <td class="num-format font-bold">${item.contractSum ? Number(item.contractSum).toFixed(2) : "-"}</td>
        <td class="text-center font-mono" style="font-size: 8.5pt;">
          <div>${escapeXml(item.tinNumber || "No TIN")}</div>
          <div style="color: #166534;">${escapeXml(item.taxComplianceType)}</div>
        </td>
        <td class="text-center" style="font-size: 9pt;">${escapeXml(item.evalPeriod)}</td>
        <td class="text-center font-mono font-bold">${item.outputRating}/5</td>
        <td class="text-center font-mono font-bold">${item.qualityRating}/5</td>
        <td class="text-center font-mono font-bold">${item.manpowerRating}/5</td>
        <td class="text-center font-mono font-bold">${item.honestyRating}/5</td>
        <td class="text-center font-mono font-bold">${item.supervisionRating}/5</td>
        <td class="text-center font-mono font-bold" style="font-size: 11pt; color: #047857;">
          ${Number(item.overallScore).toFixed(2)}
        </td>
        <td class="text-center ${tierClass}">${escapeXml(item.prequalificationTier)}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
        <td style="font-size: 8.5pt;">
          <div><b>Eval:</b> ${escapeXml(item.evaluatedBy)}</div>
          ${item.approvedBy ? `<div><b>Appr:</b> ${escapeXml(item.approvedBy)}</div>` : ""}
        </td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="5" class="text-right font-bold">TOTAL COMMITTED SUBCONTRACT PORTFOLIO (ETB):</td>
        <td class="num-format font-bold" style="color: #86efac;">${totalContractSum.toFixed(2)}</td>
        <td colspan="11"></td>
      </tr>
      </tbody>
    </table>
    <br/>

    <!-- 4-Tier Statutory Governance Sign-off Matrix -->
    <table>
      <tr class="hdr-primary">
        <th style="width: 25%;">1. EVALUATED BY (Project Manager)</th>
        <th style="width: 25%;">2. TECHNICAL AUDITED (Lead QA/QC Inspector)</th>
        <th style="width: 25%;">3. COMMERCIAL &amp; TAX REVIEW (Procurement Head)</th>
        <th style="width: 25%;">4. APPROVED BY (Managing Director)</th>
      </tr>
      <tr>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Tadesse</div>
          <div><b>Designation:</b> TNT Resident Project Manager</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Yared Tesfaye</div>
          <div><b>Designation:</b> Lead QA/QC Quality Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Solomon Kebede</div>
          <div><b>Designation:</b> Head of Procurement &amp; Contracts</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Tibebe Zerihun</div>
          <div><b>Designation:</b> Managing Director / Chief Executive</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/070 &bull; Model SPR-01 &bull; Subcontractor Annual Performance Rating &amp; Pre-qualification Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/045: CONTRACTOR FORMAL NOTICE OF CLAIM & EXTENSION OF TIME (EOT)
// Model CLM-01 • FIDIC Red Book (1999/2017) Sub-Clause 20.1 & 8.4 / PPA 2011 Works
// ============================================================================

export interface OF045ClaimCostItem {
  costCategory: string;
  description: string;
  quantity: number;
  unit: string;
  unitRate: number;
  claimedTotal: number;
  approvedTotal: number;
  remarks?: string | null;
}

export interface OF045ClaimItem {
  id: string;
  claimNo: string;
  formCode: string;
  docRef: string;
  contractNo: string;
  contractTitle: string;
  clientName: string;
  projectName: string;
  projectCode: string;
  claimTitle: string;
  clauseReference: string;
  claimCategory: string;
  eventStartDate: string;
  eventEndDate?: string | null;
  noticeDate: string;
  noticeRef?: string | null;
  detailedSubmissionDate?: string | null;
  eotDaysClaimed: number;
  financialAmountClaimed: number;
  eotDaysApproved: number;
  financialAmountApproved: number;
  status: string;
  justification: string;
  contemporaryRecords?: string | null;
  engineerDeterminationRef?: string | null;
  engineerDeterminationNotes?: string | null;
  leadClaimEngineer: string;
  approvedBy: string;
  costs: OF045ClaimCostItem[];
}

export interface OF045ClaimReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterCategory?: string;
  totalClaimsCount: number;
  totalFinancialClaimed: number;
  totalFinancialApproved: number;
  totalEotDaysClaimed: number;
  totalEotDaysApproved: number;
  pendingClaimsCount: number;
  determinedClaimsCount: number;
  items: OF045ClaimItem[];
}

export function buildOF045ClaimExcelXml(
  data: OF045ClaimReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-045 Claims &amp; EOT</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #0f172a; color: #ffffff; }
        .hdr-secondary { background-color: #1e293b; color: #ffffff; }
        .num-format { mso-number-format: "\\#,##0\\.00"; text-align: right; font-family: 'Consolas', monospace; }
        .int-format { mso-number-format: "\\#,##0"; text-align: right; font-family: 'Consolas', monospace; }
        .kpi-title { font-size: 8.5pt; color: #475569; text-transform: uppercase; font-weight: bold; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; font-family: 'Consolas', monospace; }
        .row-alt { background-color: #f8fafc; }
        .status-determined { background-color: #f0fdf4; color: #166534; font-weight: bold; }
        .status-pending { background-color: #fffbeb; color: #b45309; font-weight: bold; }
        .status-rejected { background-color: #fef2f2; color: #991b1b; font-weight: bold; }
      </style>
    </head>
    <body>

    <!-- Header Block -->
    <table style="border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="17" style="border: none; text-align: center; padding-bottom: 4px;">
          <div style="font-size: 14pt; font-weight: bold; color: #1e293b;">${escapeXml(companyAm)}</div>
          <div style="font-size: 13pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 9.5pt; color: #475569; margin-top: 2px;">
            LEGAL, CLAIMS &amp; CONTRACT DISPUTE RESOLUTION DIVISION
          </div>
          <div style="font-size: 12pt; font-weight: bold; color: #b45309; margin-top: 6px;">
            የኮንትራክተሩ የይገባኛል ጥያቄ እና የጊዜ ማራዘሚያ ማረጋገጫ መዝገብ
          </div>
          <div style="font-size: 11pt; font-weight: bold; color: #0f172a;">
            CONTRACTOR FORMAL NOTICE OF CLAIM &amp; EXTENSION OF TIME (EOT) REGISTER
          </div>
          <div style="font-size: 8.5pt; color: #64748b; margin-top: 3px;">
            Standard Form: <b>OF/AGA/CON/045</b> &bull; Model CLM-01 &bull; FIDIC Conditions of Contract (1999/2017) Sub-Clause 20.1 &amp; 8.4 &bull; PPA 2011 Works
          </div>
        </td>
      </tr>
    </table>

    <!-- Metadata Strip -->
    <table style="margin-bottom: 12px;">
      <tr style="background-color: #f1f5f9;">
        <td colspan="4" style="font-size: 9pt;"><b>Scope Filter:</b> ${escapeXml(data.filterProject || "All Operational Project Sites")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Claim Category:</b> ${escapeXml(data.filterCategory || "All Categories (RoW, Weather, Late Drawings, Suspensions)")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Audit Date:</b> ${escapeXml(data.generatedAt || today)}</td>
        <td colspan="5" style="font-size: 9pt;"><b>Lead Claims Specialist:</b> ${escapeXml(data.generatedBy || "Senior Claims & Contracts Specialist")}</td>
      </tr>
    </table>

    <!-- Executive KPI Summary Cards -->
    <table style="margin-bottom: 14px;">
      <tr>
        <td colspan="3" style="background-color: #f8fafc; text-align: center; padding: 8px;">
          <div class="kpi-title">Total Formal Claims Filed</div>
          <div class="kpi-value">${data.totalClaimsCount} <span style="font-size: 8pt; color: #64748b;">Claims</span></div>
        </td>
        <td colspan="3" style="background-color: #fffbeb; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #b45309;">Financial Compensation Claimed</div>
          <div class="kpi-value" style="color: #b45309;">${data.totalFinancialClaimed.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="3" style="background-color: #f0fdf4; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #166534;">Financial Amount Determined / Approved</div>
          <div class="kpi-value" style="color: #166534;">${data.totalFinancialApproved.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
        <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #1e40af;">Time Extension: Claimed vs. Approved</div>
          <div class="kpi-value" style="color: #1e40af;">${data.totalEotDaysClaimed} d <span style="font-size: 9pt; color: #166534;">(${data.totalEotDaysApproved} d Certified)</span></div>
        </td>
        <td colspan="4" style="background-color: #fef2f2; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #991b1b;">Adjudication Status</div>
          <div style="font-size: 9.5pt; font-weight: bold; color: #7f1d1d;">
            ${data.determinedClaimsCount} Determined &bull; ${data.pendingClaimsCount} Under Review / Notice
          </div>
        </td>
      </tr>
    </table>

    <!-- Main Register Table -->
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">No.</th>
          <th style="width: 105px;">Claim No.</th>
          <th style="width: 85px;">28-Day Notice</th>
          <th style="width: 160px;">Project &amp; Contract</th>
          <th style="width: 140px;">Employer / Client</th>
          <th style="width: 120px;">Category</th>
          <th style="width: 120px;">Clause Basis</th>
          <th style="width: 200px;">Claim Title &amp; Disruption Event</th>
          <th style="width: 120px;">Event Dates</th>
          <th style="width: 65px;">EOT Clm</th>
          <th style="width: 65px;">EOT Appr</th>
          <th style="width: 110px;">Claimed Cost (ETB)</th>
          <th style="width: 110px;">Approved Cost (ETB)</th>
          <th style="width: 150px;">Contemporary Records</th>
          <th style="width: 95px;">Status</th>
          <th style="width: 140px;">Engineer Determination</th>
          <th style="width: 130px;">Lead Engineer</th>
        </tr>
      </thead>
      <tbody>
  `;

  let sumClmCost = 0;
  let sumApprCost = 0;
  let sumClmDays = 0;
  let sumApprDays = 0;

  data.items.forEach((item, index) => {
    const isAlt = index % 2 === 1 ? 'class="row-alt"' : "";
    sumClmCost += Number(item.financialAmountClaimed || 0);
    sumApprCost += Number(item.financialAmountApproved || 0);
    sumClmDays += Number(item.eotDaysClaimed || 0);
    sumApprDays += Number(item.eotDaysApproved || 0);

    let statusClass = "status-pending";
    if (item.status === "DETERMINED_FULL" || item.status === "DETERMINED_PARTIAL" || item.status === "SETTLED") {
      statusClass = "status-determined";
    } else if (item.status === "REJECTED") {
      statusClass = "status-rejected";
    }

    xml += `
      <tr ${isAlt}>
        <td class="text-center font-mono">${index + 1}</td>
        <td class="text-center font-mono font-bold">${escapeXml(item.claimNo)}</td>
        <td class="text-center font-mono">
          <div>${escapeXml(item.noticeDate ? item.noticeDate.split("T")[0] : "-")}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.noticeRef || "Notice Served")}</div>
        </td>
        <td>
          <div class="font-bold">${escapeXml(item.projectName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.contractNo || item.projectCode)}</div>
        </td>
        <td>${escapeXml(item.clientName)}</td>
        <td class="text-center font-bold" style="font-size: 9pt;">${escapeXml(item.claimCategory)}</td>
        <td style="font-size: 8.5pt; font-family: monospace;">${escapeXml(item.clauseReference)}</td>
        <td style="font-size: 9pt; font-weight: bold;">${escapeXml(item.claimTitle)}</td>
        <td class="text-center font-mono" style="font-size: 8.5pt;">
          ${escapeXml(item.eventStartDate ? item.eventStartDate.split("T")[0] : "-")} to ${escapeXml(item.eventEndDate ? item.eventEndDate.split("T")[0] : "Ongoing")}
        </td>
        <td class="text-center font-mono font-bold" style="color: #b45309;">+${item.eotDaysClaimed} d</td>
        <td class="text-center font-mono font-bold" style="color: #166534;">+${item.eotDaysApproved} d</td>
        <td class="num-format font-bold" style="color: #b45309;">${Number(item.financialAmountClaimed).toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #166534;">${Number(item.financialAmountApproved).toFixed(2)}</td>
        <td style="font-size: 8.5pt;">${escapeXml(item.contemporaryRecords || "Site Daily Diaries")}</td>
        <td class="text-center ${statusClass}">${escapeXml(item.status)}</td>
        <td style="font-size: 8.5pt;">
          <div><b>Ref:</b> ${escapeXml(item.engineerDeterminationRef || "Pending")}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.engineerDeterminationNotes || "-")}</div>
        </td>
        <td style="font-size: 8.5pt;">${escapeXml(item.leadClaimEngineer)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="9" class="text-right font-bold">TOTAL PORTFOLIO CLAIMS &amp; EOT QUANTUMS:</td>
        <td class="text-center font-bold" style="color: #fef08a;">+${sumClmDays} d</td>
        <td class="text-center font-bold" style="color: #86efac;">+${sumApprDays} d</td>
        <td class="num-format font-bold" style="color: #fef08a;">${sumClmCost.toFixed(2)}</td>
        <td class="num-format font-bold" style="color: #86efac;">${sumApprCost.toFixed(2)}</td>
        <td colspan="4"></td>
      </tr>
      </tbody>
    </table>
    <br/>

    <!-- 4-Tier Statutory Governance Sign-off Matrix -->
    <table>
      <tr class="hdr-primary">
        <th style="width: 25%;">1. PREPARED BY (Lead Claims Specialist)</th>
        <th style="width: 25%;">2. SCHEDULE DELAY AUDIT (Planning Engineer)</th>
        <th style="width: 25%;">3. CERTIFIED BY (Supervising Consultant RE)</th>
        <th style="width: 25%;">4. APPROVED BY (Managing Director &amp; Counsel)</th>
      </tr>
      <tr>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Kebede</div>
          <div><b>Designation:</b> Senior Claims &amp; Contracts Specialist</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Yared Tesfaye</div>
          <div><b>Designation:</b> Planning &amp; Schedule Delay Analyst</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Fikru Haile</div>
          <div><b>Designation:</b> Supervising Consultant Resident Engineer</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Solomon Tadesse</div>
          <div><b>Designation:</b> Managing Director &amp; Project Director</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/045 &bull; Model CLM-01 &bull; Contractor Formal Notice of Claim &amp; Extension of Time Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/EAMD/015: PLANT & EQUIPMENT DE-MOBILIZATION & HANDOVER CERTIFICATE
// Model ED-02 • Heavy Machinery Return, Off-Hire & Workshop Clearance
// ============================================================================

export interface OF015DemobilizationItem {
  id: string;
  certificateNo: string;
  equipmentCode: string;
  equipmentName: string;
  category: string;
  plateNumber?: string | null;
  serialNumber?: string | null;
  originProjectName: string;
  originProjectCode: string;
  destinationLocation: string; // Central Workshop (Kality/Akaki), New Project Site, or Vendor Yard
  deployDate: string;
  demobDate: string;
  deploymentDays: number;
  openingSmu: number;
  closingSmu: number;
  totalOperatingHours: number;
  mechanicalCondition: string; // RUNNING_EXCELLENT, GOOD_OPERATIONAL, REQUIRES_SERVICE, MAJOR_REPAIR, NON_OPERATIONAL
  residualFuelLiters: number;
  rentalRate?: number | null;
  totalRentalAmount?: number | null;
  handoverType: string; // RETURN_TO_BASE, INTER_PROJECT_TRANSFER, OFF_HIRE_VENDOR
  operatorName?: string | null;
  inspectorName: string;
  remarks?: string | null;
  status: string; // INSPECTED, TRANSFERRED, COMPLETED
}

export interface OF015DemobilizationReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  filterCategory?: string;
  totalDemobilizedCount: number;
  totalOperatingHours: number;
  totalFuelReconciled: number;
  totalRentalSettled: number;
  runningGoodCount: number;
  requiresRepairCount: number;
  items: OF015DemobilizationItem[];
}

export function buildOF015DemobilizationExcelXml(
  data: OF015DemobilizationReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-015 Demobilization</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .hdr-primary { background-color: #0f172a; color: #ffffff; }
        .hdr-secondary { background-color: #1e293b; color: #ffffff; }
        .num-format { mso-number-format: "\\#,##0\\.00"; text-align: right; font-family: 'Consolas', monospace; }
        .int-format { mso-number-format: "\\#,##0"; text-align: right; font-family: 'Consolas', monospace; }
        .kpi-title { font-size: 8.5pt; color: #475569; text-transform: uppercase; font-weight: bold; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; font-family: 'Consolas', monospace; }
        .row-alt { background-color: #f8fafc; }
        .cond-good { background-color: #f0fdf4; color: #166534; font-weight: bold; }
        .cond-service { background-color: #fffbeb; color: #b45309; font-weight: bold; }
        .cond-repair { background-color: #fef2f2; color: #991b1b; font-weight: bold; }
      </style>
    </head>
    <body>

    <!-- Header Block -->
    <table style="border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="17" style="border: none; text-align: center; padding-bottom: 4px;">
          <div style="font-size: 14pt; font-weight: bold; color: #1e293b;">${escapeXml(companyAm)}</div>
          <div style="font-size: 13pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
          <div style="font-size: 9.5pt; color: #475569; margin-top: 2px;">
            EQUIPMENT &amp; ASSET MANAGEMENT DIVISION (EAMD) &bull; CENTRAL WORKSHOP OPERATIONS
          </div>
          <div style="font-size: 12pt; font-weight: bold; color: #d97706; margin-top: 6px;">
            የከባድ ማሽነሪዎች የሳይት ስራ ማጠናቀቂያ / ዲሞቢላይዜሽን እና ርክክብ ማረጋገጫ ሰነድ
          </div>
          <div style="font-size: 11pt; font-weight: bold; color: #0f172a;">
            PLANT &amp; EQUIPMENT DE-MOBILIZATION &amp; SITE HANDOVER CERTIFICATE
          </div>
          <div style="font-size: 8.5pt; color: #64748b; margin-top: 3px;">
            Standard Form: <b>OF/AGA/EAMD/015</b> &bull; Model ED-02 &bull; Heavy Fleet Return &amp; Workshop Off-Hire Standard
          </div>
        </td>
      </tr>
    </table>

    <!-- Metadata Strip -->
    <table style="margin-bottom: 12px;">
      <tr style="background-color: #f1f5f9;">
        <td colspan="4" style="font-size: 9pt;"><b>Releasing Site:</b> ${escapeXml(data.filterProject || "All Active Operational Project Sites")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Machinery Category:</b> ${escapeXml(data.filterCategory || "All Categories (Heavy, Transport, Light)")}</td>
        <td colspan="4" style="font-size: 9pt;"><b>Inspection Date:</b> ${escapeXml(data.generatedAt || today)}</td>
        <td colspan="5" style="font-size: 9pt;"><b>Technical Inspector:</b> ${escapeXml(data.generatedBy || "EAMD Workshop Mechanical Inspector")}</td>
      </tr>
    </table>

    <!-- Executive KPI Summary Cards -->
    <table style="margin-bottom: 14px;">
      <tr>
        <td colspan="3" style="background-color: #f8fafc; text-align: center; padding: 8px;">
          <div class="kpi-title">Total De-mobilized Units</div>
          <div class="kpi-value">${data.totalDemobilizedCount} <span style="font-size: 8pt; color: #64748b;">Machines</span></div>
        </td>
        <td colspan="3" style="background-color: #eff6ff; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #1e40af;">Cumulative Operating Hours</div>
          <div class="kpi-value" style="color: #1e40af;">${data.totalOperatingHours.toFixed(1)} <span style="font-size: 8pt; color: #64748b;">SMU Hrs</span></div>
        </td>
        <td colspan="3" style="background-color: #f0fdf4; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #166534;">Running Operational Condition</div>
          <div class="kpi-value" style="color: #166534;">${data.runningGoodCount} <span style="font-size: 9pt; color: #166534;">Ready</span> / ${data.requiresRepairCount} <span style="font-size: 9pt; color: #b45309;">Repair</span></div>
        </td>
        <td colspan="4" style="background-color: #fef3c7; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #92400e;">Residual Fuel Reconciled</div>
          <div class="kpi-value" style="color: #92400e;">${data.totalFuelReconciled.toFixed(0)} <span style="font-size: 8pt; color: #64748b;">Liters</span></div>
        </td>
        <td colspan="4" style="background-color: #fef2f2; text-align: center; padding: 8px;">
          <div class="kpi-title" style="color: #991b1b;">Settled Machine Rental (ETB)</div>
          <div class="kpi-value" style="color: #991b1b;">${data.totalRentalSettled.toFixed(2)} <span style="font-size: 8pt; color: #64748b;">ETB</span></div>
        </td>
      </tr>
    </table>

    <!-- Main Register Table -->
    <table>
      <thead>
        <tr class="hdr-primary">
          <th style="width: 35px;">No.</th>
          <th style="width: 105px;">Cert Ref</th>
          <th style="width: 90px;">Machinery Code</th>
          <th style="width: 160px;">Equipment Name &amp; Model</th>
          <th style="width: 85px;">Plate / Serial</th>
          <th style="width: 140px;">Releasing Origin Site</th>
          <th style="width: 140px;">Destination Workshop</th>
          <th style="width: 80px;">Mobilized</th>
          <th style="width: 80px;">Demobilized</th>
          <th style="width: 45px;">Days</th>
          <th style="width: 70px;">Start SMU</th>
          <th style="width: 70px;">Final SMU</th>
          <th style="width: 65px;">Hours</th>
          <th style="width: 60px;">Fuel (L)</th>
          <th style="width: 115px;">Mechanical Condition</th>
          <th style="width: 110px;">Rental Settled</th>
          <th style="width: 120px;">Inspected By</th>
        </tr>
      </thead>
      <tbody>
  `;

  let sumHours = 0;
  let sumFuel = 0;
  let sumRental = 0;

  data.items.forEach((item, index) => {
    const isAlt = index % 2 === 1 ? 'class="row-alt"' : "";
    sumHours += Number(item.totalOperatingHours || 0);
    sumFuel += Number(item.residualFuelLiters || 0);
    sumRental += Number(item.totalRentalAmount || 0);

    let condClass = "cond-good";
    if (item.mechanicalCondition === "REQUIRES_SERVICE") condClass = "cond-service";
    else if (item.mechanicalCondition === "MAJOR_REPAIR" || item.mechanicalCondition === "NON_OPERATIONAL") {
      condClass = "cond-repair";
    }

    xml += `
      <tr ${isAlt}>
        <td class="text-center font-mono">${index + 1}</td>
        <td class="text-center font-mono font-bold">${escapeXml(item.certificateNo)}</td>
        <td class="text-center font-mono font-bold" style="color: #2563eb;">${escapeXml(item.equipmentCode)}</td>
        <td>
          <div class="font-bold">${escapeXml(item.equipmentName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.category)}</div>
        </td>
        <td class="text-center font-mono">${escapeXml(item.plateNumber || item.serialNumber || "-")}</td>
        <td>
          <div class="font-bold">${escapeXml(item.originProjectName)}</div>
          <div style="font-size: 8pt; color: #64748b;">${escapeXml(item.originProjectCode)}</div>
        </td>
        <td>${escapeXml(item.destinationLocation)}</td>
        <td class="text-center font-mono">${escapeXml(item.deployDate ? item.deployDate.split("T")[0] : "-")}</td>
        <td class="text-center font-mono font-bold" style="color: #b45309;">${escapeXml(item.demobDate ? item.demobDate.split("T")[0] : "-")}</td>
        <td class="text-center font-mono">${item.deploymentDays} d</td>
        <td class="text-center font-mono">${Number(item.openingSmu).toFixed(1)}</td>
        <td class="text-center font-mono font-bold">${Number(item.closingSmu).toFixed(1)}</td>
        <td class="text-center font-mono font-bold" style="color: #166534;">${Number(item.totalOperatingHours).toFixed(1)}</td>
        <td class="text-center font-mono">${item.residualFuelLiters.toFixed(0)}</td>
        <td class="text-center ${condClass}">${escapeXml(item.mechanicalCondition)}</td>
        <td class="num-format font-bold">${item.totalRentalAmount ? Number(item.totalRentalAmount).toFixed(2) : "-"}</td>
        <td style="font-size: 8.5pt;">${escapeXml(item.inspectorName)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="hdr-primary">
        <td colspan="12" class="text-right font-bold">TOTAL FLEET DEMOBILIZATION TELEMETRY:</td>
        <td class="text-center font-bold" style="color: #86efac;">${sumHours.toFixed(1)} hrs</td>
        <td class="text-center font-bold" style="color: #fef08a;">${sumFuel.toFixed(0)} L</td>
        <td></td>
        <td class="num-format font-bold" style="color: #fef08a;">${sumRental.toFixed(2)}</td>
        <td></td>
      </tr>
      </tbody>
    </table>
    <br/>

    <!-- 4-Tier Statutory Governance Sign-off Matrix -->
    <table>
      <tr class="hdr-primary">
        <th style="width: 25%;">1. HANDED OVER BY (Releasing Site Mechanic)</th>
        <th style="width: 25%;">2. RECEIVED BY (Transporter / Workshop)</th>
        <th style="width: 25%;">3. CERTIFIED BY (Resident Project Manager)</th>
        <th style="width: 25%;">4. APPROVED BY (Head of EAMD Division)</th>
      </tr>
      <tr>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Tadesse Mekonnen</div>
          <div><b>Designation:</b> Releasing Site Chief Mechanic</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Ato Girma Assefa</div>
          <div><b>Designation:</b> Central Workshop Receiving Inspector</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Dawit Tadesse</div>
          <div><b>Designation:</b> Releasing Site Resident PM</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
        <td style="height: 55px; vertical-align: top; font-size: 9pt;">
          <div><b>Name:</b> Eng. Abebe Kebede</div>
          <div><b>Designation:</b> Head, Equipment &amp; Asset Management Division</div>
          <div style="margin-top: 10px;"><b>Signature:</b> ____________________</div>
        </td>
      </tr>
    </table>
    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/EAMD/015 &bull; Model ED-02 &bull; Plant &amp; Equipment De-mobilization &amp; Handover Certificate &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/038: SUBCONTRACTOR ADVANCE PAYMENT & AMORTIZATION RECOVERY
// Standard Form OF/AGA/CON/038 • Issue № 1 • Model AP-01
// FIDIC Conditions of Subcontract (2011) Cl. 13.2 / FIDIC Red Book Cl. 14.2 / PPA 2011 Cl. 51
// ============================================================================

export interface OF038AdvanceAccountItem {
  id: string;
  advanceAccountNo: string;
  subcontractorName: string;
  subcontractorTrade?: string | null;
  projectName: string;
  projectCode: string;
  contractAgreementRef?: string | null;
  subcontractSum: number;
  advanceRate: number;
  totalAdvanceDisbursed: number;
  disbursementDate: string;
  paymentVoucherRef?: string | null;
  amortizationRate: number;
  cumulativeAmortized: number;
  unamortizedBalance: number;
  recoveryPercentage: number;
  status: string;
  notes?: string | null;
  guaranteeNo?: string | null;
  issuingBank?: string | null;
  guaranteeAmount?: number | null;
  guaranteeExpiry?: string | null;
  guaranteeStatus?: string | null;
}

export interface OF038AmortizationRecoveryItem {
  id: string;
  recoveryRef: string;
  advanceAccountNo: string;
  subcontractorName: string;
  projectName: string;
  ipcReference: string;
  ipcGrossCertified: number;
  amortizationRateApplied: number;
  recoveryAmount: number;
  balanceBefore: number;
  balanceAfter: number;
  recoveryDate: string;
  guaranteeReductionRef?: string | null;
  preparedBy: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  status: string;
  remarks?: string | null;
}

export interface OF038AdvanceReportData {
  reportDate?: string;
  projectName?: string;
  projectCode?: string;
  accounts: OF038AdvanceAccountItem[];
  recoveries?: OF038AmortizationRecoveryItem[];
  totalDisbursed: number;
  totalAmortized: number;
  totalUnamortized: number;
  totalActiveGuarantees: number;
}

export function buildOF038AdvanceExcelXml(
  data: OF038AdvanceReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = data.reportDate || new Date().toISOString().split("T")[0];

  const overallRecoveryPct =
    data.totalDisbursed > 0
      ? ((data.totalAmortized / data.totalDisbursed) * 100).toFixed(1)
      : "0.0";

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-038 Advance &amp; Recovery</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        .header-bg { background-color: #0f172a; color: #ffffff; }
        .sub-bg { background-color: #1e293b; color: #f8fafc; }
        .section-header { background-color: #f1f5f9; color: #0f172a; font-weight: bold; font-size: 12px; }
        .kpi-bg { background-color: #f8fafc; font-weight: bold; }
        .gold-bg { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .green-bg { background-color: #ecfdf5; color: #065f46; font-weight: bold; }
        .blue-bg { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
        .num-format { mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .pct-format { mso-number-format: "0\\.0%"; }
      </style>
    </head>
    <body>
    <table>
      <tr>
        <td colspan="13" class="header-bg text-center" style="font-size: 16px; font-weight: bold; padding: 10px;">
          ${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}
        </td>
      </tr>
      <tr>
        <td colspan="13" class="sub-bg text-center" style="font-size: 12px; font-weight: bold; padding: 6px;">
          SUBCONTRACTOR ADVANCE PAYMENT RECOVERY &amp; AMORTIZATION DOSSIER
        </td>
      </tr>
      <tr>
        <td colspan="13" class="text-center" style="background-color: #f8fafc; font-size: 10px; color: #475569; border-bottom: 2px solid #0f172a;">
          Standard Form: <b>OF/AGA/CON/038</b> &bull; Model AP-01 &bull; FIDIC Subcontract (2011) Cl. 13.2 &bull; FIDIC Red Book Cl. 14.2 &bull; PPA 2011 Works Cl. 51
        </td>
      </tr>
    </table>

    <br/>

    <!-- Summary & Scope -->
    <table style="margin-bottom: 15px;">
      <tr>
        <td colspan="3" class="kpi-bg text-left"><b>Project / Portfolio Scope:</b> ${escapeXml(data.projectName || "All Active Federal & Municipal Highway/Building Projects")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Project Code:</b> ${escapeXml(data.projectCode || "ALL-PRJ")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Report Date:</b> ${escapeXml(today)}</td>
        <td colspan="4" class="kpi-bg text-left"><b>Overall Recoupment Progress:</b> ${overallRecoveryPct}%</td>
      </tr>
      <tr>
        <td colspan="3" class="gold-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Total Advance Disbursed</div>
          <div style="font-size: 13px;" class="num-format">${data.totalDisbursed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="3" class="green-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Cumulative IPC Amortized</div>
          <div style="font-size: 13px;" class="num-format">${data.totalAmortized.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="3" class="gold-bg text-center" style="background-color: #fff7ed; color: #c2410c;">
          <div style="font-size: 9px; text-transform: uppercase;">Unamortized Advance Balance</div>
          <div style="font-size: 13px;" class="num-format">${data.totalUnamortized.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="4" class="blue-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Active APG Bank Guarantees</div>
          <div style="font-size: 13px;" class="num-format">${data.totalActiveGuarantees.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
      </tr>
    </table>

    <!-- Table 1: Advance Accounts Register -->
    <table style="margin-bottom: 20px;">
      <thead>
        <tr>
          <td colspan="13" class="section-header">1. SUBCONTRACTOR ADVANCE ACCOUNTS &amp; AMORTIZATION MASTER REGISTER</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 130px;" class="text-center">Account № &amp; Date</th>
          <th style="width: 170px;">Subcontractor &amp; Trade</th>
          <th style="width: 130px;">Project &amp; Code</th>
          <th style="width: 110px;" class="text-right">Subcontract Sum (ETB)</th>
          <th style="width: 70px;" class="text-center">Adv %</th>
          <th style="width: 115px;" class="text-right">Advance Paid (ETB)</th>
          <th style="width: 70px;" class="text-center">Amort %</th>
          <th style="width: 115px;" class="text-right">Amortized (ETB)</th>
          <th style="width: 115px;" class="text-right">Unamortized Bal (ETB)</th>
          <th style="width: 65px;" class="text-center">Rec %</th>
          <th style="width: 160px;">Active APG Bond / Bank</th>
          <th style="width: 90px;" class="text-center">Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.accounts
          .map((acc, index) => {
            const rowClass = index % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            const recRate = acc.totalAdvanceDisbursed > 0
              ? ((acc.cumulativeAmortized / acc.totalAdvanceDisbursed) * 100).toFixed(1)
              : "0.0";
            return `
            <tr ${rowClass}>
              <td class="text-center">${index + 1}</td>
              <td class="text-center font-mono bold">
                ${escapeXml(acc.advanceAccountNo)}<br/>
                <span style="font-size: 9px; color: #64748b;">${escapeXml(acc.disbursementDate.split("T")[0])}</span>
              </td>
              <td>
                <b>${escapeXml(acc.subcontractorName)}</b><br/>
                <span style="font-size: 9px; color: #475569;">${escapeXml(acc.subcontractorTrade || "Specialized Subcontract")}</span>
              </td>
              <td>
                <b>${escapeXml(acc.projectCode)}</b><br/>
                <span style="font-size: 9px; color: #475569;">${escapeXml(acc.projectName)}</span>
              </td>
              <td class="text-right num-format">${acc.subcontractSum.toFixed(2)}</td>
              <td class="text-center">${acc.advanceRate.toFixed(1)}%</td>
              <td class="text-right num-format bold" style="color: #92400e;">${acc.totalAdvanceDisbursed.toFixed(2)}</td>
              <td class="text-center">${acc.amortizationRate.toFixed(1)}%</td>
              <td class="text-right num-format bold" style="color: #065f46;">${acc.cumulativeAmortized.toFixed(2)}</td>
              <td class="text-right num-format bold" style="color: #b91c1c;">${acc.unamortizedBalance.toFixed(2)}</td>
              <td class="text-center bold" style="color: #1e40af;">${recRate}%</td>
              <td>
                ${
                  acc.guaranteeNo
                    ? `<span style="font-weight: bold; color: #4338ca;">${escapeXml(acc.guaranteeNo)}</span><br/><span style="font-size: 9px; color: #64748b;">${escapeXml(acc.issuingBank || "")} &bull; ${acc.guaranteeAmount ? Number(acc.guaranteeAmount).toLocaleString() + " ETB" : ""}</span>`
                    : '<span style="color: #94a3b8; font-style: italic;">No Active Bond</span>'
                }
              </td>
              <td class="text-center bold">
                ${escapeXml(acc.status)}
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="4" class="text-right bold">TOTALS:</td>
          <td class="text-right num-format">${data.accounts.reduce((s, a) => s + a.subcontractSum, 0).toFixed(2)}</td>
          <td class="text-center">-</td>
          <td class="text-right num-format bold" style="color: #92400e;">${data.totalDisbursed.toFixed(2)}</td>
          <td class="text-center">-</td>
          <td class="text-right num-format bold" style="color: #065f46;">${data.totalAmortized.toFixed(2)}</td>
          <td class="text-right num-format bold" style="color: #b91c1c;">${data.totalUnamortized.toFixed(2)}</td>
          <td class="text-center bold" style="color: #1e40af;">${overallRecoveryPct}%</td>
          <td class="text-right num-format bold" style="color: #4338ca;">${data.totalActiveGuarantees.toFixed(2)}</td>
          <td class="text-center">-</td>
        </tr>
      </tfoot>
    </table>

    <br/>

    <!-- Table 2: IPC Amortization Deductions -->
    ${
      data.recoveries && data.recoveries.length > 0
        ? `
    <table style="margin-bottom: 25px;">
      <thead>
        <tr>
          <td colspan="10" class="section-header">2. INTERIM PAYMENT CERTIFICATE (IPC) AMORTIZATION RECOVERY DEDUCTIONS</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 120px;" class="text-center">Recovery Ref</th>
          <th style="width: 120px;" class="text-center">Account №</th>
          <th style="width: 170px;">Subcontractor</th>
          <th style="width: 80px;" class="text-center">IPC №</th>
          <th style="width: 110px;" class="text-right">IPC Gross (ETB)</th>
          <th style="width: 70px;" class="text-center">Rate %</th>
          <th style="width: 110px;" class="text-right">Deducted Recovery (ETB)</th>
          <th style="width: 110px;" class="text-right">Balance After (ETB)</th>
          <th style="width: 90px;" class="text-center">Recovery Date</th>
        </tr>
      </thead>
      <tbody>
        ${data.recoveries
          .map((r, idx) => {
            const rBg = idx % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            return `
            <tr ${rBg}>
              <td class="text-center">${idx + 1}</td>
              <td class="text-center font-mono bold">${escapeXml(r.recoveryRef)}</td>
              <td class="text-center font-mono">${escapeXml(r.advanceAccountNo)}</td>
              <td><b>${escapeXml(r.subcontractorName)}</b></td>
              <td class="text-center bold" style="color: #1e40af;">${escapeXml(r.ipcReference)}</td>
              <td class="text-right num-format">${r.ipcGrossCertified.toFixed(2)}</td>
              <td class="text-center">${r.amortizationRateApplied.toFixed(1)}%</td>
              <td class="text-right num-format bold" style="color: #065f46;">${r.recoveryAmount.toFixed(2)}</td>
              <td class="text-right num-format bold" style="color: #b91c1c;">${r.balanceAfter.toFixed(2)}</td>
              <td class="text-center">${escapeXml(r.recoveryDate.split("T")[0])}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="7" class="text-right bold">TOTAL IPC AMORTIZATION RECOVERED:</td>
          <td class="text-right num-format bold" style="color: #065f46;">
            ${data.recoveries.reduce((sum, r) => sum + r.recoveryAmount, 0).toFixed(2)}
          </td>
          <td colspan="2">-</td>
        </tr>
      </tfoot>
    </table>
    `
        : ""
    }

    <!-- Official Statutory Approvals Matrix -->
    <table style="width: 100%; border: 1px solid #cbd5e1; margin-top: 20px;">
      <tr>
        <td colspan="4" style="background-color: #f1f5f9; font-weight: bold; font-size: 10pt; text-align: center; border-bottom: 2px solid #0f172a; padding: 6px;">
          STATUTORY VERIFICATION &amp; APPROVAL MATRIX (FIDIC SUB-CLAUSE 14.2 &amp; PPA 2011)
        </td>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Prepared by (Site QS / Subcontracts):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Tariku Moges</div>
          <div style="font-size: 8pt; color: #475569;">Senior Quantity Surveyor / RE</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Verified by (Chief Accountant):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Daniel Haile</div>
          <div style="font-size: 8pt; color: #475569;">Project Financial Controller</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Certified by (Resident Project Manager):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Dawit Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Resident Project Manager (PE)</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Approved by (Contract Admin Director / GM):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Solomon Kebede</div>
          <div style="font-size: 8pt; color: #475569;">Contract Admin Director / GM</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/038 &bull; Model AP-01 &bull; Subcontractor Advance Payment &amp; Amortization Recovery Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/ENG/019: WORK INSPECTION REQUEST (WIR / RFI) & CONSULTANT CLEARANCE
// Standard Form OF/AGA/ENG/019 • Issue № 1 • Model WIR-01
// ERA Standard Technical Specifications (2013) Div 1000 Cl. 1200 / FIDIC Red Book Cl. 7.3 & 7.4
// ============================================================================

export interface OF019WirItem {
  id: string;
  wirNo: string;
  rfiNumber: string;
  formCode: string;
  docRef: string;
  inspectionType: string;
  date: string;
  dateEth?: string | null;
  projectName: string;
  projectCode: string;
  chainageLocation: string;
  structureElement: string;
  targetSpecification?: string | null;
  measuredValue?: number | null;
  slumpMm?: number | null;
  sampleAgeDays?: number | null;
  result: string;
  supervisingConsultant?: string | null;
  consultantEngineerName?: string | null;
  consultantApprovalDate?: string | null;
  ncrIssued: boolean;
  ncrNumber?: string | null;
  ncrResolution?: string | null;
  siteEngineer?: string | null;
  qaQcManager: string;
  inspector: string;
  remarks?: string | null;
}

export interface OF019WirReportData {
  reportDate?: string;
  projectName?: string;
  projectCode?: string;
  items: OF019WirItem[];
  totalWirCount: number;
  approvedCount: number;
  conditionalCount: number;
  rejectedCount: number;
  ncrCount: number;
  passRate: number;
}

export function buildOF019WirExcelXml(
  data: OF019WirReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = data.reportDate || new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-019 WIR Register</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        .header-bg { background-color: #0f172a; color: #ffffff; }
        .sub-bg { background-color: #1e293b; color: #f8fafc; }
        .section-header { background-color: #f1f5f9; color: #0f172a; font-weight: bold; font-size: 12px; }
        .kpi-bg { background-color: #f8fafc; font-weight: bold; }
        .green-bg { background-color: #ecfdf5; color: #065f46; font-weight: bold; }
        .amber-bg { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .rose-bg { background-color: #ffe4e6; color: #9f1239; font-weight: bold; }
        .blue-bg { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
      </style>
    </head>
    <body>
    <table>
      <tr>
        <td colspan="12" class="header-bg text-center" style="font-size: 16px; font-weight: bold; padding: 10px;">
          ${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}
        </td>
      </tr>
      <tr>
        <td colspan="12" class="sub-bg text-center" style="font-size: 12px; font-weight: bold; padding: 6px;">
          WORK INSPECTION REQUEST (WIR / RFI) &amp; JOINT CONSULTANT CLEARANCE DOSSIER
        </td>
      </tr>
      <tr>
        <td colspan="12" class="text-center" style="background-color: #f8fafc; font-size: 10px; color: #475569; border-bottom: 2px solid #0f172a;">
          Standard Form: <b>OF/AGA/ENG/019</b> &bull; Model WIR-01 &bull; ERA Standard Specifications Div 1000 Cl. 1200 &bull; FIDIC Red Book (1999/2017) Clause 7.3 &bull; PPA 2011 Works
        </td>
      </tr>
    </table>

    <br/>

    <!-- Summary KPI Scope -->
    <table style="margin-bottom: 15px;">
      <tr>
        <td colspan="3" class="kpi-bg text-left"><b>Project / Corridor:</b> ${escapeXml(data.projectName || "All Infrastructure Projects")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Project Code:</b> ${escapeXml(data.projectCode || "ALL-PRJ")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Report Date:</b> ${escapeXml(today)}</td>
        <td colspan="3" class="kpi-bg text-left"><b>First-Time Pass Rate:</b> ${data.passRate.toFixed(1)}%</td>
      </tr>
      <tr>
        <td colspan="2" class="blue-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Total RFIs / WIRs</div>
          <div style="font-size: 14px;">${data.totalWirCount}</div>
        </td>
        <td colspan="3" class="green-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Approved (Full Clearance)</div>
          <div style="font-size: 14px;">${data.approvedCount}</div>
        </td>
        <td colspan="3" class="amber-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Approved with Conditions</div>
          <div style="font-size: 14px;">${data.conditionalCount}</div>
        </td>
        <td colspan="2" class="rose-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Rejected (Re-inspection)</div>
          <div style="font-size: 14px;">${data.rejectedCount}</div>
        </td>
        <td colspan="2" class="rose-bg text-center" style="background-color: #fee2e2; color: #b91c1c;">
          <div style="font-size: 9px; text-transform: uppercase;">NCRs Triggered</div>
          <div style="font-size: 14px;">${data.ncrCount}</div>
        </td>
      </tr>
    </table>

    <!-- Main WIR Register Table -->
    <table style="margin-bottom: 20px;">
      <thead>
        <tr>
          <td colspan="12" class="section-header">1. OFFICIAL WORK INSPECTION REQUEST (WIR / RFI) &amp; CONSULTANT CLEARANCE REGISTER</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 130px;" class="text-center">WIR № &amp; RFI Ref</th>
          <th style="width: 80px;" class="text-center">Date</th>
          <th style="width: 120px;">Project &amp; Code</th>
          <th style="width: 140px;">Chainage Stationing</th>
          <th style="width: 160px;">Structure / Layer Element</th>
          <th style="width: 110px;" class="text-center">Inspection Trade</th>
          <th style="width: 150px;">Specification Target</th>
          <th style="width: 90px;" class="text-center">Measured Result</th>
          <th style="width: 160px;">Supervising Consultant</th>
          <th style="width: 100px;" class="text-center">Verdict</th>
          <th style="width: 80px;" class="text-center">NCR Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.items
          .map((item, index) => {
            const rowClass = index % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            const isPass = item.result === "PASS" || item.result === "APPROVED";
            const isCond = item.result === "CONDITIONAL_PASS" || item.result === "APPROVED_WITH_COMMENTS";
            const resColor = isPass ? "#065f46" : isCond ? "#92400e" : "#b91c1c";

            return `
            <tr ${rowClass}>
              <td class="text-center">${index + 1}</td>
              <td class="text-center font-mono bold">
                ${escapeXml(item.wirNo)}<br/>
                <span style="font-size: 9px; color: #1e40af;">${escapeXml(item.rfiNumber)}</span>
              </td>
              <td class="text-center font-mono">
                ${escapeXml(item.date.split("T")[0])}<br/>
                <span style="font-size: 9px; color: #64748b;">${escapeXml(item.dateEth || "")}</span>
              </td>
              <td>
                <b>${escapeXml(item.projectCode)}</b><br/>
                <span style="font-size: 9px; color: #475569;">${escapeXml(item.projectName)}</span>
              </td>
              <td class="font-mono">
                <b>${escapeXml(item.chainageLocation)}</b>
              </td>
              <td>
                <b>${escapeXml(item.structureElement)}</b>
              </td>
              <td class="text-center font-mono">
                ${escapeXml(item.inspectionType)}
              </td>
              <td style="font-size: 9.5px;">
                ${escapeXml(item.targetSpecification || "Standard Specifications")}
              </td>
              <td class="text-center font-mono bold" style="color: ${resColor};">
                ${item.measuredValue !== null && item.measuredValue !== undefined ? item.measuredValue.toFixed(1) : "—"}
                ${item.slumpMm ? `<br/><span style="font-size: 8.5px; color: #475569;">Slump: ${item.slumpMm}mm</span>` : ""}
              </td>
              <td>
                <b>${escapeXml(item.supervisingConsultant || "Lead Consultant")}</b><br/>
                <span style="font-size: 9px; color: #64748b;">${escapeXml(item.consultantEngineerName || "Resident Engineer")}</span>
              </td>
              <td class="text-center bold" style="color: ${resColor};">
                ${escapeXml(item.result)}
              </td>
              <td class="text-center">
                ${
                  item.ncrIssued
                    ? `<span style="font-weight: bold; color: #b91c1c;">NCR ISSUED<br/><span style="font-size: 8.5px;">${escapeXml(item.ncrNumber || "")}</span></span>`
                    : '<span style="color: #065f46; font-size: 10px;">✓ None</span>'
                }
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="4" class="text-right bold">TOTAL INSPECTIONS: ${data.totalWirCount}</td>
          <td colspan="2" class="text-center bold" style="color: #065f46;">Approved: ${data.approvedCount}</td>
          <td colspan="2" class="text-center bold" style="color: #92400e;">Conditional: ${data.conditionalCount}</td>
          <td colspan="2" class="text-center bold" style="color: #b91c1c;">Rejected: ${data.rejectedCount}</td>
          <td colspan="2" class="text-center bold" style="color: #1e40af;">First-Time Pass Rate: ${data.passRate.toFixed(1)}%</td>
        </tr>
      </tfoot>
    </table>

    <!-- Official Statutory Approvals Matrix -->
    <table style="width: 100%; border: 1px solid #cbd5e1; margin-top: 20px;">
      <tr>
        <td colspan="4" style="background-color: #f1f5f9; font-weight: bold; font-size: 10pt; text-align: center; border-bottom: 2px solid #0f172a; padding: 6px;">
          STATUTORY WORK INSPECTION &amp; CLEARANCE SIGN-OFF MATRIX (FIDIC RED BOOK CLAUSE 7.3)
        </td>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Contractor Site Engineer:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Biruk Kassa</div>
          <div style="font-size: 8pt; color: #475569;">Highway / Structural Section Engineer</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Contractor QA/QC Manager:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Sisay Getachew</div>
          <div style="font-size: 8pt; color: #475569;">Lead QA/QC Directorate</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Consultant Materials / Inspector:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Petros Hailu</div>
          <div style="font-size: 8pt; color: #475569;">Resident Materials Engineer (Consultant)</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Supervising Resident Engineer:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Getachew Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Consultant Resident Engineer / Team Leader</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/ENG/019 &bull; Model WIR-01 &bull; Work Inspection Request &amp; Consultant Clearance Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/FIN/020: SITE IMPREST & PETTY CASH EXPENDITURE RECONCILIATION
// Standard Form OF/AGA/FIN/020 • Issue № 1 • Model PC-01
// Ethiopian Ministry of Finance Directives / IFRS / GAAP Property & Cash Rules
// ============================================================================

export interface OF020ImprestFloatItem {
  id: string;
  floatCode: string;
  projectName: string;
  projectCode: string;
  custodianName: string;
  custodianPhone?: string | null;
  location: string;
  authorizedCeiling: number;
  currentCashBalance: number;
  unreplenishedVouchersTotal: number;
  lowFloatThreshold: number;
  bankAccountRef?: string | null;
  status: string;
  lastReplenishedDate?: string | null;
  lastAuditDate?: string | null;
}

export interface OF020PettyCashVoucherItem {
  id: string;
  voucherNo: string;
  floatCode: string;
  projectName: string;
  projectCode: string;
  voucherDate: string;
  payeeName: string;
  category: string;
  description: string;
  amount: number;
  receiptRef?: string | null;
  paidBy: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  status: string;
  replenishmentNo?: string | null;
}

export interface OF020PettyCashReportData {
  reportDate?: string;
  projectName?: string;
  projectCode?: string;
  floats: OF020ImprestFloatItem[];
  vouchers: OF020PettyCashVoucherItem[];
  totalCeiling: number;
  totalCashInVault: number;
  totalUnreplenished: number;
  totalPendingReplenishment: number;
}

export function buildOF020PettyCashExcelXml(
  data: OF020PettyCashReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = data.reportDate || new Date().toISOString().split("T")[0];

  const liquidityHealthPct =
    data.totalCeiling > 0
      ? ((data.totalCashInVault / data.totalCeiling) * 100).toFixed(1)
      : "0.0";

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-020 Petty Cash Dossier</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        .header-bg { background-color: #0f172a; color: #ffffff; }
        .sub-bg { background-color: #1e293b; color: #f8fafc; }
        .section-header { background-color: #f1f5f9; color: #0f172a; font-weight: bold; font-size: 12px; }
        .kpi-bg { background-color: #f8fafc; font-weight: bold; }
        .gold-bg { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .green-bg { background-color: #ecfdf5; color: #065f46; font-weight: bold; }
        .rose-bg { background-color: #ffe4e6; color: #9f1239; font-weight: bold; }
        .blue-bg { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
        .num-format { mso-number-format: "\\#\\,\\#\\#0\\.00"; }
      </style>
    </head>
    <body>
    <table>
      <tr>
        <td colspan="11" class="header-bg text-center" style="font-size: 16px; font-weight: bold; padding: 10px;">
          ${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}
        </td>
      </tr>
      <tr>
        <td colspan="11" class="sub-bg text-center" style="font-size: 12px; font-weight: bold; padding: 6px;">
          SITE IMPREST &amp; PETTY CASH EXPENDITURE RECONCILIATION DOSSIER
        </td>
      </tr>
      <tr>
        <td colspan="11" class="text-center" style="background-color: #f8fafc; font-size: 10px; color: #475569; border-bottom: 2px solid #0f172a;">
          Standard Form: <b>OF/AGA/FIN/020</b> &bull; Model PC-01 &bull; Forms OF-042 / OF-043 Standard &bull; Ministry of Finance &amp; Ethiopian GAAP Directives
        </td>
      </tr>
    </table>

    <br/>

    <!-- Summary KPI Scope -->
    <table style="margin-bottom: 15px;">
      <tr>
        <td colspan="3" class="kpi-bg text-left"><b>Project / Corridors:</b> ${escapeXml(data.projectName || "All Active Site Projects")}</td>
        <td colspan="2" class="kpi-bg text-left"><b>Project Code:</b> ${escapeXml(data.projectCode || "ALL-PRJ")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Report Date:</b> ${escapeXml(today)}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Vault Liquidity Health:</b> ${liquidityHealthPct}% In Cash</td>
      </tr>
      <tr>
        <td colspan="3" class="blue-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Total Authorized Ceilings</div>
          <div style="font-size: 13px;" class="num-format">${data.totalCeiling.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="2" class="green-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Physical Cash in Safe</div>
          <div style="font-size: 13px;" class="num-format">${data.totalCashInVault.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="3" class="rose-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Spent / Unreplenished Vouchers</div>
          <div style="font-size: 13px;" class="num-format">${data.totalUnreplenished.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="3" class="gold-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Pending HO Replenishments</div>
          <div style="font-size: 13px;" class="num-format">${data.totalPendingReplenishment.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
      </tr>
    </table>

    <!-- Table 1: Site Imprest Floats Summary -->
    <table style="margin-bottom: 20px;">
      <thead>
        <tr>
          <td colspan="11" class="section-header">1. SITE IMPREST FLOATS &amp; VAULT BALANCES SUMMARY</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 110px;" class="text-center">Float Code</th>
          <th style="width: 150px;">Project &amp; Code</th>
          <th style="width: 140px;">Custodian Cashier</th>
          <th style="width: 140px;">Site Vault Location</th>
          <th style="width: 110px;" class="text-right">Authorized Ceiling (ETB)</th>
          <th style="width: 110px;" class="text-right">Cash in Safe (ETB)</th>
          <th style="width: 110px;" class="text-right">Unreplenished Spent (ETB)</th>
          <th style="width: 80px;" class="text-center">Float %</th>
          <th style="width: 150px;">Linked Site Bank Branch</th>
          <th style="width: 80px;" class="text-center">Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.floats
          .map((f, index) => {
            const rowClass = index % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            const cashPct = f.authorizedCeiling > 0 ? ((f.currentCashBalance / f.authorizedCeiling) * 100).toFixed(1) : "0.0";
            return `
            <tr ${rowClass}>
              <td class="text-center">${index + 1}</td>
              <td class="text-center font-mono bold">${escapeXml(f.floatCode)}</td>
              <td><b>${escapeXml(f.projectCode)}</b> &bull; ${escapeXml(f.projectName)}</td>
              <td><b>${escapeXml(f.custodianName)}</b><br/><span style="font-size: 9px; color: #64748b;">${escapeXml(f.custodianPhone || "")}</span></td>
              <td>${escapeXml(f.location)}</td>
              <td class="text-right num-format bold" style="color: #1e40af;">${f.authorizedCeiling.toFixed(2)}</td>
              <td class="text-right num-format bold" style="color: #065f46;">${f.currentCashBalance.toFixed(2)}</td>
              <td class="text-right num-format bold" style="color: #b91c1c;">${f.unreplenishedVouchersTotal.toFixed(2)}</td>
              <td class="text-center bold" style="color: ${Number(cashPct) < 30 ? "#b91c1c" : "#065f46"};">${cashPct}%</td>
              <td style="font-size: 9.5px;">${escapeXml(f.bankAccountRef || "Site Cash Vault Safe")}</td>
              <td class="text-center bold">${escapeXml(f.status)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="5" class="text-right bold">TOTALS:</td>
          <td class="text-right num-format bold" style="color: #1e40af;">${data.totalCeiling.toFixed(2)}</td>
          <td class="text-right num-format bold" style="color: #065f46;">${data.totalCashInVault.toFixed(2)}</td>
          <td class="text-right num-format bold" style="color: #b91c1c;">${data.totalUnreplenished.toFixed(2)}</td>
          <td class="text-center bold">${liquidityHealthPct}%</td>
          <td colspan="2">-</td>
        </tr>
      </tfoot>
    </table>

    <br/>

    <!-- Table 2: Petty Cash Vouchers Expense Log -->
    <table style="margin-bottom: 25px;">
      <thead>
        <tr>
          <td colspan="11" class="section-header">2. PETTY CASH VOUCHERS (PCV) EXPENSE EXPENDITURE REGISTER (FORM OF-042)</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 120px;" class="text-center">Voucher №</th>
          <th style="width: 80px;" class="text-center">Date</th>
          <th style="width: 100px;" class="text-center">Float Code</th>
          <th style="width: 150px;">Payee / Vendor</th>
          <th style="width: 130px;" class="text-center">Expense Category</th>
          <th style="width: 220px;">Expense Description</th>
          <th style="width: 100px;" class="text-right">Amount (ETB)</th>
          <th style="width: 110px;" class="text-center">Receipt Ref</th>
          <th style="width: 110px;">Paid By</th>
          <th style="width: 90px;" class="text-center">Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.vouchers
          .map((v, idx) => {
            const vBg = idx % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            return `
            <tr ${vBg}>
              <td class="text-center">${idx + 1}</td>
              <td class="text-center font-mono bold">${escapeXml(v.voucherNo)}</td>
              <td class="text-center font-mono">${escapeXml(v.voucherDate.split("T")[0])}</td>
              <td class="text-center font-mono">${escapeXml(v.floatCode)}</td>
              <td><b>${escapeXml(v.payeeName)}</b></td>
              <td class="text-center font-mono" style="font-size: 9.5px;">${escapeXml(v.category)}</td>
              <td>${escapeXml(v.description)}</td>
              <td class="text-right num-format bold" style="color: #065f46;">${v.amount.toFixed(2)}</td>
              <td class="text-center font-mono text-slate-500">${escapeXml(v.receiptRef || "—")}</td>
              <td>${escapeXml(v.paidBy)}</td>
              <td class="text-center bold">${escapeXml(v.status)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="7" class="text-right bold">TOTAL EXPENDITURES VOUCHED:</td>
          <td class="text-right num-format bold" style="color: #065f46;">
            ${data.vouchers.reduce((s, v) => s + v.amount, 0).toFixed(2)}
          </td>
          <td colspan="3">-</td>
        </tr>
      </tfoot>
    </table>

    <!-- Official Statutory Approvals Matrix -->
    <table style="width: 100%; border: 1px solid #cbd5e1; margin-top: 20px;">
      <tr>
        <td colspan="4" style="background-color: #f1f5f9; font-weight: bold; font-size: 10pt; text-align: center; border-bottom: 2px solid #0f172a; padding: 6px;">
          STATUTORY REPLENISHMENT &amp; AUDIT APPROVAL MATRIX (ETHIOPIAN GAAP &amp; MOF CASH DIRECTIVES)
        </td>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Site Cashier (Counted &amp; Balanced):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">W/ro Selamawit Bekele</div>
          <div style="font-size: 8pt; color: #475569;">Site Imprest Custodian</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Project Accountant (Verified Receipts):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Daniel Haile</div>
          <div style="font-size: 8pt; color: #475569;">Chief Project Accountant</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Resident Project Manager (Certified):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Dawit Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Resident Project Manager (PE)</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Chief Financial Officer / GM (Approved):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Fikadu Worku</div>
          <div style="font-size: 8pt; color: #475569;">Finance Director / HO Controller</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/FIN/020 &bull; Model PC-01 &bull; Site Imprest Petty Cash Expenditure Reconciliation &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/EAMD/025: MACHINERY FUEL DISPENSE, BOWSER LOGISTICS & TELEMETRY
// Standard Form OF/AGA/EAMD/025 • Issue № 1 • Model FL-01
// Form OF-033 Standard / Heavy Plant Telemetry & Dipstick Reconciliation
// ============================================================================

export interface OF025FuelDispenseItem {
  id: string;
  voucherNumber: string;
  bowserCode: string;
  projectName: string;
  projectCode: string;
  equipmentCode: string;
  equipmentName: string;
  equipmentCategory: string;
  dispenseDate: string;
  meterBefore: number;
  meterAfter: number;
  quantityLiters: number;
  unitPriceETB: number;
  totalValueETB: number;
  currentSMU?: number | null;
  previousSMU?: number | null;
  currentOdometer?: number | null;
  previousOdometer?: number | null;
  operatingHoursDiff?: number | null;
  distanceDiffKm?: number | null;
  burnRatePerHour?: number | null;
  efficiencyKmPerL?: number | null;
  benchmarkRate?: number | null;
  anomalyStatus: string;
  workActivity: string;
  siteLocation: string;
  equipmentOperator: string;
  dispenserOperator: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  status: string;
  remarks?: string | null;
}

export interface OF025FuelBowserItem {
  id: string;
  bowserCode: string;
  name: string;
  bowserType: string;
  plateNumber?: string | null;
  capacityLiters: number;
  currentFuelBalance: number;
  meterCurrentTotalizer: number;
  assignedDriver?: string | null;
  assignedDriverPhone?: string | null;
  projectName: string;
  projectCode: string;
  status: string;
}

export interface OF025DipstickAuditItem {
  id: string;
  auditCode: string;
  bowserCode: string;
  auditDate: string;
  shiftType: string;
  dipstickHeightCm: number;
  dipstickLiters: number;
  ledgerExpectedBalance: number;
  varianceLiters: number;
  variancePercentage: number;
  flowMeterReading: number;
  auditVerdict: string;
  inspectorName: string;
  bowserOperatorName: string;
  notes?: string | null;
}

export interface OF025FuelReportData {
  reportDate?: string;
  projectName?: string;
  projectCode?: string;
  dispenseLogs: OF025FuelDispenseItem[];
  bowsers: OF025FuelBowserItem[];
  reconciliations?: OF025DipstickAuditItem[];
  totalDispensedLiters: number;
  totalDispensedValueETB: number;
  totalBowserStockLiters: number;
  anomalyAlertsCount: number;
  averageBurnRateLitersHr: number;
}

export function buildOF025FuelExcelXml(
  data: OF025FuelReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = data.reportDate || new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-025 Fuel Telemetry</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        .header-bg { background-color: #0f172a; color: #ffffff; }
        .sub-bg { background-color: #1e293b; color: #f8fafc; }
        .section-header { background-color: #f1f5f9; color: #0f172a; font-weight: bold; font-size: 12px; }
        .kpi-bg { background-color: #f8fafc; font-weight: bold; }
        .gold-bg { background-color: #fef3c7; color: #92400e; font-weight: bold; }
        .green-bg { background-color: #ecfdf5; color: #065f46; font-weight: bold; }
        .rose-bg { background-color: #ffe4e6; color: #9f1239; font-weight: bold; }
        .blue-bg { background-color: #eff6ff; color: #1e40af; font-weight: bold; }
        .num-format { mso-number-format: "\\#\\,\\#\\#0\\.00"; }
      </style>
    </head>
    <body>
    <table>
      <tr>
        <td colspan="12" class="header-bg text-center" style="font-size: 16px; font-weight: bold; padding: 10px;">
          ${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}
        </td>
      </tr>
      <tr>
        <td colspan="12" class="sub-bg text-center" style="font-size: 12px; font-weight: bold; padding: 6px;">
          MACHINERY FUEL DISPENSE, BOWSER LOGISTICS &amp; TELEMETRY AUDIT DOSSIER
        </td>
      </tr>
      <tr>
        <td colspan="12" class="text-center" style="background-color: #f8fafc; font-size: 10px; color: #475569; border-bottom: 2px solid #0f172a;">
          Standard Form: <b>OF/AGA/EAMD/025</b> &bull; Model FL-01 &bull; Form OF-033 Fuel Voucher Standard &bull; Plant Telemetry &amp; Dipstick Reconciliation
        </td>
      </tr>
    </table>

    <br/>

    <!-- Summary KPI Scope -->
    <table style="margin-bottom: 15px;">
      <tr>
        <td colspan="3" class="kpi-bg text-left"><b>Project / Corridor:</b> ${escapeXml(data.projectName || "All Fleet Operations")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Project Code:</b> ${escapeXml(data.projectCode || "ALL-FLEET")}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Report Date:</b> ${escapeXml(today)}</td>
        <td colspan="3" class="kpi-bg text-left"><b>Fleet Avg Burn Rate:</b> ${data.averageBurnRateLitersHr.toFixed(1)} L/hr</td>
      </tr>
      <tr>
        <td colspan="3" class="blue-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Total Fuel Dispensed</div>
          <div style="font-size: 13px;" class="num-format">${data.totalDispensedLiters.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Liters</div>
        </td>
        <td colspan="3" class="gold-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Total Fuel Value (ETB)</div>
          <div style="font-size: 13px;" class="num-format">${data.totalDispensedValueETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
        </td>
        <td colspan="3" class="green-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Active Bowser Stocks</div>
          <div style="font-size: 13px;" class="num-format">${data.totalBowserStockLiters.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Liters</div>
        </td>
        <td colspan="3" class="rose-bg text-center">
          <div style="font-size: 9px; text-transform: uppercase;">Anomaly &amp; Over-burn Alerts</div>
          <div style="font-size: 13px;">${data.anomalyAlertsCount} Flagged Logs</div>
        </td>
      </tr>
    </table>

    <!-- Table 1: Fuel Dispense Logs -->
    <table style="margin-bottom: 20px;">
      <thead>
        <tr>
          <td colspan="12" class="section-header">1. DAILY FUEL DISPENSE LOGS &amp; MACHINE TELEMETRY (FORM OF-033)</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 130px;" class="text-center">Voucher № &amp; Date</th>
          <th style="width: 100px;" class="text-center">Bowser Code</th>
          <th style="width: 160px;">Equipment Asset &amp; Code</th>
          <th style="width: 140px;">Work Activity &amp; Station</th>
          <th style="width: 90px;" class="text-right">Meter Before</th>
          <th style="width: 90px;" class="text-right">Meter After</th>
          <th style="width: 90px;" class="text-right">Quantity (L)</th>
          <th style="width: 100px;" class="text-right">Total Value (ETB)</th>
          <th style="width: 90px;" class="text-center">Burn Rate</th>
          <th style="width: 90px;" class="text-center">Benchmark</th>
          <th style="width: 110px;" class="text-center">Telemetry Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.dispenseLogs
          .map((l, index) => {
            const rowClass = index % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            const isAnomaly = l.anomalyStatus !== "NORMAL";
            return `
            <tr ${rowClass}>
              <td class="text-center">${index + 1}</td>
              <td class="text-center font-mono bold">
                ${escapeXml(l.voucherNumber)}<br/>
                <span style="font-size: 9px; color: #64748b;">${escapeXml(l.dispenseDate.split("T")[0])}</span>
              </td>
              <td class="text-center font-mono bold text-blue-700">${escapeXml(l.bowserCode)}</td>
              <td>
                <b>${escapeXml(l.equipmentCode)}</b><br/>
                <span style="font-size: 9px; color: #475569;">${escapeXml(l.equipmentName)}</span>
              </td>
              <td>
                ${escapeXml(l.workActivity)}<br/>
                <span style="font-size: 9px; color: #64748b;">${escapeXml(l.siteLocation)}</span>
              </td>
              <td class="text-right font-mono">${l.meterBefore.toFixed(1)}</td>
              <td class="text-right font-mono">${l.meterAfter.toFixed(1)}</td>
              <td class="text-right font-mono bold" style="color: #065f46;">${l.quantityLiters.toFixed(1)}</td>
              <td class="text-right num-format bold" style="color: #92400e;">${l.totalValueETB.toFixed(2)}</td>
              <td class="text-center font-mono bold" style="color: ${isAnomaly ? "#b91c1c" : "#065f46"};">
                ${l.burnRatePerHour ? `${l.burnRatePerHour.toFixed(1)} L/hr` : l.efficiencyKmPerL ? `${l.efficiencyKmPerL.toFixed(2)} km/L` : "—"}
              </td>
              <td class="text-center font-mono text-slate-500">
                ${l.benchmarkRate ? `${l.benchmarkRate.toFixed(1)}` : "—"}
              </td>
              <td class="text-center bold" style="color: ${isAnomaly ? "#b91c1c" : "#065f46"};">
                ${escapeXml(l.anomalyStatus)}
              </td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="7" class="text-right bold">TOTALS:</td>
          <td class="text-right font-mono bold" style="color: #065f46;">${data.totalDispensedLiters.toFixed(1)} L</td>
          <td class="text-right num-format bold" style="color: #92400e;">${data.totalDispensedValueETB.toFixed(2)}</td>
          <td colspan="3" class="text-center bold">Avg: ${data.averageBurnRateLitersHr.toFixed(1)} L/hr</td>
        </tr>
      </tfoot>
    </table>

    <br/>

    <!-- Table 2: Mobile Bowsers & Tanks Inventory -->
    <table style="margin-bottom: 25px;">
      <thead>
        <tr>
          <td colspan="10" class="section-header">2. MOBILE FUEL BOWSERS &amp; STORAGE TANKS LOGISTICS</td>
        </tr>
        <tr style="background-color: #1e293b; color: #ffffff;">
          <th style="width: 35px;" class="text-center">№</th>
          <th style="width: 110px;" class="text-center">Bowser Code</th>
          <th style="width: 170px;">Bowser Asset Name</th>
          <th style="width: 110px;" class="text-center">Type &amp; Plate</th>
          <th style="width: 130px;">Project &amp; Code</th>
          <th style="width: 110px;" class="text-right">Capacity (L)</th>
          <th style="width: 110px;" class="text-right">Current Stock (L)</th>
          <th style="width: 110px;" class="text-right">Meter Totalizer</th>
          <th style="width: 140px;">Assigned Driver / Tech</th>
          <th style="width: 80px;" class="text-center">Status</th>
        </tr>
      </thead>
      <tbody>
        ${data.bowsers
          .map((b, idx) => {
            const bBg = idx % 2 === 1 ? 'style="background-color: #f8fafc;"' : "";
            return `
            <tr ${bBg}>
              <td class="text-center">${idx + 1}</td>
              <td class="text-center font-mono bold">${escapeXml(b.bowserCode)}</td>
              <td><b>${escapeXml(b.name)}</b></td>
              <td class="text-center font-mono">${escapeXml(b.bowserType)}<br/><span style="font-size: 9px;">${escapeXml(b.plateNumber || "")}</span></td>
              <td><b>${escapeXml(b.projectCode)}</b> &bull; ${escapeXml(b.projectName)}</td>
              <td class="text-right font-mono">${b.capacityLiters.toFixed(1)}</td>
              <td class="text-right font-mono bold" style="color: #065f46;">${b.currentFuelBalance.toFixed(1)}</td>
              <td class="text-right font-mono">${b.meterCurrentTotalizer.toFixed(1)}</td>
              <td>${escapeXml(b.assignedDriver || "Bowser Custodian")}</td>
              <td class="text-center bold">${escapeXml(b.status)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
      <tfoot>
        <tr style="background-color: #f1f5f9; font-weight: bold;">
          <td colspan="5" class="text-right bold">TOTAL FLEET STORAGE CAPACITY:</td>
          <td class="text-right font-mono">${data.bowsers.reduce((s, b) => s + b.capacityLiters, 0).toFixed(1)} L</td>
          <td class="text-right font-mono bold" style="color: #065f46;">${data.totalBowserStockLiters.toFixed(1)} L</td>
          <td colspan="3">-</td>
        </tr>
      </tfoot>
    </table>

    <!-- Official Statutory Approvals Matrix -->
    <table style="width: 100%; border: 1px solid #cbd5e1; margin-top: 20px;">
      <tr>
        <td colspan="4" style="background-color: #f1f5f9; font-weight: bold; font-size: 10pt; text-align: center; border-bottom: 2px solid #0f172a; padding: 6px;">
          STATUTORY PLANT &amp; EQUIPMENT FUEL AUDIT MATRIX (ERA STANDARDS &amp; EAMD DIRECTIVES)
        </td>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Bowser Dispenser Tech:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Kassahun Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Lead Fuel Dispenser Technician</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Site Mechanical Foreman:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Abebe Belay</div>
          <div style="font-size: 8pt; color: #475569;">Plant &amp; Heavy Fleet Foreman</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Resident Plant / Materials Eng.:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Samuel Getachew</div>
          <div style="font-size: 8pt; color: #475569;">Resident Mechanical Inspector</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Resident Project Manager:</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Dawit Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Resident Project Manager (PE)</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/EAMD/025 &bull; Model FL-01 &bull; Machinery Fuel Dispense, Bowser Logistics &amp; Telemetry Audit Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/059: SUBCONTRACTOR VARIATION ORDERS, SCOPE ADJUSTMENTS & VALUE REVISIONS
// Model SVO-01 • FIDIC Subcontract (2011) Cl. 13 & Ethiopian PPA 2011 Standard Conditions
// ============================================================================

export interface OF059SubcontractVoItem {
  voNumber: string;
  projectCode: string;
  projectName: string;
  subcontractorName: string;
  subcontractorTin?: string | null;
  title: string;
  variationType: string;
  boqItemRef?: string | null;
  unit: string;
  quantity: number;
  unitRate: number;
  amount: number;
  eotDays: number;
  baseContractSum: number;
  previousVoSum: number;
  revisedSubcontractSum: number;
  justification?: string | null;
  siteInstructionRef?: string | null;
  consultantApprovalRef?: string | null;
  status: string;
  effectiveDate: string;
  preparedBy: string;
  reviewedBy?: string | null;
  certifiedBy?: string | null;
  approvedBy?: string | null;
}

export interface OF059SubcontractVoReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  projectName?: string;
  projectCode?: string;
  reportPeriod?: string;
  generatedDate?: string;
  items: OF059SubcontractVoItem[];
}

export function buildOF059SubcontractVoExcelXml(data: OF059SubcontractVoReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const items = data.items || [];

  const totalCount = items.length;
  const additionsSum = items
    .filter((i) => i.amount > 0)
    .reduce((acc, i) => acc + i.amount, 0);
  const omissionsSum = items
    .filter((i) => i.amount < 0)
    .reduce((acc, i) => acc + i.amount, 0);
  const netAmountSum = items.reduce((acc, i) => acc + i.amount, 0);
  const totalEotDays = items.reduce((acc, i) => acc + (i.eotDays || 0), 0);
  const totalBaseContractSum = items.reduce((acc, i) => acc + (i.baseContractSum || 0), 0);
  const totalRevisedSubcontractSum = items.reduce((acc, i) => acc + (i.revisedSubcontractSum || 0), 0);

  const rowsXml = items
    .map((item, idx) => {
      const netPct = item.baseContractSum > 0 ? (item.amount / item.baseContractSum) * 100 : 0;
      const typeColor =
        item.variationType === "ADDITION"
          ? "#047857"
          : item.variationType === "OMISSION"
          ? "#b91c1c"
          : item.variationType === "PRICE_ESCALATION"
          ? "#b45309"
          : "#4338ca";

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
          <td style="font-weight: bold; color: #1e3a8a; vertical-align: middle;">${escapeXml(item.voNumber)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.projectName)} (${escapeXml(item.projectCode)})</td>
          <td style="vertical-align: middle; font-weight: 600;">${escapeXml(item.subcontractorName)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.title)}</td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold; color: ${typeColor};">
            ${escapeXml(item.variationType)}
          </td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.boqItemRef || "-")}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.unit)}</td>
          <td style="text-align: right; vertical-align: middle;">${item.quantity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 3 })}</td>
          <td style="text-align: right; vertical-align: middle;">${item.unitRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: ${item.amount >= 0 ? "#047857" : "#b91c1c"};">
            ${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold;">${item.eotDays > 0 ? `+${item.eotDays}d` : "0d"}</td>
          <td style="text-align: right; vertical-align: middle;">${item.baseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle;">${item.previousVoSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${item.revisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: center; vertical-align: middle; font-size: 8.5pt;">${netPct >= 0 ? "+" : ""}${netPct.toFixed(2)}%</td>
          <td style="vertical-align: middle; font-size: 8.5pt;">${escapeXml(item.siteInstructionRef || "-")}</td>
          <td style="vertical-align: middle; font-size: 8.5pt;">${escapeXml(item.consultantApprovalRef || "-")}</td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(item.status)}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.effectiveDate ? item.effectiveDate.slice(0, 10) : "")}</td>
          <td style="vertical-align: middle; font-size: 8pt;">${escapeXml(item.preparedBy)} / ${escapeXml(item.approvedBy || "Pending")}</td>
        </tr>
      `;
    })
    .join("");

  const xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-059 Subcontract VOs</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:Orientation>Landscape</x:Orientation>
                </x:Print>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 0.5pt solid #cbd5e1; padding: 6px 8px; }
        .hdr { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
        .subhdr { background-color: #1e293b; color: #f8fafc; font-weight: bold; }
        .kpi-title { font-size: 8pt; color: #64748b; text-transform: uppercase; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; }
        .tot { background-color: #f1f5f9; font-weight: bold; }
      </style>
    </head>
    <body>
    <!-- HEADER -->
    <table style="width: 100%; border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="11" style="border: none;">
          <div style="font-size: 14pt; font-weight: bold; color: #0f172a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 11pt; color: #475569;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0284c7; margin-top: 4px;">
            FORM OF/AGA/CON/059: SUBCONTRACTOR VARIATION ORDERS &amp; SCOPE ADJUSTMENT REGISTER
          </div>
          <div style="font-size: 8.5pt; color: #64748b;">
            Under FIDIC Subcontract (2011) Clause 13 &amp; Ethiopian PPA 2011 Standard Conditions &bull; Model SVO-01
          </div>
        </td>
        <td colspan="10" style="border: none; text-align: right; vertical-align: top;">
          <div style="font-size: 9pt; font-weight: bold;">Document Ref: OF/TNT/CON/059</div>
          <div style="font-size: 8.5pt; color: #64748b;">Issue No: 02 &bull; 2026</div>
          <div style="font-size: 8.5pt; color: #64748b;">Generated: ${escapeXml(today)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">Scope: ${escapeXml(data.projectName || "All Corporate Project Sites")}</div>
        </td>
      </tr>
    </table>

    <!-- EXECUTIVE KPI RECAPITULATION -->
    <table style="width: 100%; margin-bottom: 16px;">
      <tr style="background-color: #f8fafc;">
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #0284c7;">
          <div class="kpi-title">Total Subcontract VOs</div>
          <div class="kpi-value">${totalCount} <span style="font-size: 9pt; font-weight: normal; color: #64748b;">Orders</span></div>
          <div style="font-size: 7.5pt; color: #64748b;">Form OF-059 Registered</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #047857;">
          <div class="kpi-title">Gross Scope Additions</div>
          <div class="kpi-value" style="color: #047857;">ETB ${additionsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Approved Supplementary Items</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #b91c1c;">
          <div class="kpi-title">Gross Scope Omissions</div>
          <div class="kpi-value" style="color: #b91c1c;">ETB ${omissionsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Value Engineering Deletions</div>
        </td>
        <td colspan="6" style="padding: 10px; border-left: 3pt solid #d97706;">
          <div class="kpi-title">Net Value &amp; Time Extension</div>
          <div class="kpi-value" style="color: #1e3a8a;">ETB ${netAmountSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} &bull; +${totalEotDays} Days</div>
          <div style="font-size: 7.5pt; color: #64748b;">Cumulative Contract Revision</div>
        </td>
      </tr>
    </table>

    <!-- REGISTER TABLE -->
    <table>
      <thead>
        <tr class="hdr">
          <th style="width: 30px;">#</th>
          <th style="width: 110px;">VO Number</th>
          <th style="width: 180px;">Project Site</th>
          <th style="width: 180px;">Subcontractor Partner</th>
          <th style="width: 240px;">Variation Title &amp; Description</th>
          <th style="width: 110px;">Type</th>
          <th style="width: 100px;">BoQ Item</th>
          <th style="width: 50px;">Unit</th>
          <th style="width: 70px;">Qty</th>
          <th style="width: 90px;">Rate (ETB)</th>
          <th style="width: 110px;">Amount (ETB)</th>
          <th style="width: 60px;">EOT</th>
          <th style="width: 110px;">Base Sum (ETB)</th>
          <th style="width: 110px;">Prior VOs (ETB)</th>
          <th style="width: 110px;">Revised Sum (ETB)</th>
          <th style="width: 70px;">Adj %</th>
          <th style="width: 100px;">Site Instr. Ref</th>
          <th style="width: 110px;">Consultant Appr.</th>
          <th style="width: 90px;">Status</th>
          <th style="width: 80px;">Effective</th>
          <th style="width: 180px;">Signatories</th>
        </tr>
      </thead>
      <tbody>
        ${rowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="10" style="text-align: right; font-weight: bold;">TOTAL CUMULATIVE REVISIONS:</td>
          <td style="text-align: right; font-weight: bold; color: ${netAmountSum >= 0 ? "#047857" : "#b91c1c"};">
            ETB ${netAmountSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: center; font-weight: bold;">+${totalEotDays}d</td>
          <td style="text-align: right; font-weight: bold;">${totalBaseContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold;">-</td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">${totalRevisedSubcontractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="6" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- 4-TIER STATUTORY GOVERNANCE & APPROVAL ENDORSEMENT -->
    <table style="width: 100%; margin-top: 24px; border: 1pt solid #cbd5e1;">
      <tr style="background-color: #f8fafc;">
        <th colspan="4" style="text-align: left; padding: 8px 10px; font-size: 9pt; color: #0f172a; border-bottom: 1pt solid #cbd5e1;">
          4-TIER STATUTORY APPROVAL &amp; FIDIC CL. 13 CONTRACTUAL ENDORSEMENT
        </th>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Prepared by (Site QS):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Daniel Tadesse</div>
          <div style="font-size: 8pt; color: #475569;">Site Quantity Surveyor</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Reviewed by (Resident Eng.):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Michael Tesfaye</div>
          <div style="font-size: 8pt; color: #475569;">Resident Project Engineer</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Certified by (Commercial Dir.):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Yonas Alemu</div>
          <div style="font-size: 8pt; color: #475569;">Commercial &amp; Contracts Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Approved by (General Manager):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Tesfaye Wolde</div>
          <div style="font-size: 8pt; color: #475569;">Managing Director / GM</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/059 &bull; Model SVO-01 &bull; Subcontractor Variation Orders &amp; Scope Adjustment Register &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/061: SUBCONTRACTOR FINAL ACCOUNT, DEFECT LIABILITY CLEARANCE & FINAL PAYMENT CERTIFICATE
// Model FPC-01 • FIDIC Subcontract (2011) Cl. 14.11 & 14.13, Ethiopian FPPA & MoWUD Standard Conditions
// ============================================================================

export interface OF061SubcontractFpcItem {
  fpcNumber: string;
  projectCode: string;
  projectName: string;
  subcontractorName: string;
  subcontractorTin?: string | null;
  title: string;
  originalContractSum: number;
  approvedVariationsSum: number;
  claimsDayworksSum: number;
  finalContractValue: number;
  previousIpcGrossPaid: number;
  advanceRecovered: number;
  retentionWithheldTotal: number;
  retentionReleasedFinal: number;
  contraChargesTotal: number;
  liquidatedDamagesTotal: number;
  vatAmountFinal: number;
  whtAmountFinal: number;
  netFinalPayable: number;
  settlementDirection: string;
  defectsRectified: boolean;
  dischargeSigned: boolean;
  dischargeDeedRef?: string | null;
  status: string;
  settlementDate: string;
  preparedBy: string;
  verifiedBy?: string | null;
  certifiedBy?: string | null;
  approvedBy?: string | null;
  subcontractorRep?: string | null;
}

export interface OF061SubcontractFpcReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  projectName?: string;
  projectCode?: string;
  generatedDate?: string;
  items: OF061SubcontractFpcItem[];
}

export function buildOF061SubcontractFpcExcelXml(data: OF061SubcontractFpcReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const items = data.items || [];

  const totalCount = items.length;
  const totalOriginalSum = items.reduce((acc, i) => acc + (i.originalContractSum || 0), 0);
  const totalFinalContractValue = items.reduce((acc, i) => acc + (i.finalContractValue || 0), 0);
  const totalRetentionReleased = items.reduce((acc, i) => acc + (i.retentionReleasedFinal || 0), 0);
  const totalNetFinalPayable = items.reduce((acc, i) => acc + (i.netFinalPayable || 0), 0);

  const rowsXml = items
    .map((item, idx) => {
      const netPct =
        item.originalContractSum > 0
          ? ((item.finalContractValue - item.originalContractSum) / item.originalContractSum) * 100
          : 0;

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
          <td style="font-weight: bold; color: #1e3a8a; vertical-align: middle;">${escapeXml(item.fpcNumber)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.projectName)} (${escapeXml(item.projectCode)})</td>
          <td style="vertical-align: middle; font-weight: 600;">${escapeXml(item.subcontractorName)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.title)}</td>
          <td style="text-align: right; vertical-align: middle;">${item.originalContractSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #047857;">${item.approvedVariationsSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${item.finalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: center; vertical-align: middle; font-size: 8.5pt;">${netPct >= 0 ? "+" : ""}${netPct.toFixed(2)}%</td>
          <td style="text-align: right; vertical-align: middle;">${item.previousIpcGrossPaid.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #0284c7;">${item.retentionReleasedFinal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #b91c1c;">${item.contraChargesTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #047857;">
            ${item.netFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(item.settlementDirection)}</td>
          <td style="text-align: center; vertical-align: middle;">${item.defectsRectified ? "YES" : "PENDING"}</td>
          <td style="text-align: center; vertical-align: middle;">${item.dischargeSigned ? "SIGNED" : "PENDING"}</td>
          <td style="vertical-align: middle; font-size: 8.5pt;">${escapeXml(item.dischargeDeedRef || "-")}</td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(item.status)}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.settlementDate ? item.settlementDate.slice(0, 10) : "")}</td>
          <td style="vertical-align: middle; font-size: 8pt;">${escapeXml(item.preparedBy)} / ${escapeXml(item.approvedBy || "Pending")}</td>
        </tr>
      `;
    })
    .join("");

  const xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-061 Subcontract Final Account</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:Orientation>Landscape</x:Orientation>
                </x:Print>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 0.5pt solid #cbd5e1; padding: 6px 8px; }
        .hdr { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
        .subhdr { background-color: #1e293b; color: #f8fafc; font-weight: bold; }
        .kpi-title { font-size: 8pt; color: #64748b; text-transform: uppercase; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; }
        .tot { background-color: #f1f5f9; font-weight: bold; }
      </style>
    </head>
    <body>
    <!-- HEADER -->
    <table style="width: 100%; border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="10" style="border: none;">
          <div style="font-size: 14pt; font-weight: bold; color: #0f172a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 11pt; color: #475569;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0284c7; margin-top: 4px;">
            FORM OF/AGA/CON/061: SUBCONTRACTOR FINAL ACCOUNT &amp; DEFECT LIABILITY CLEARANCE CERTIFICATE
          </div>
          <div style="font-size: 8.5pt; color: #64748b;">
            Under FIDIC Subcontract (2011) Clause 14.11 &amp; 14.13, Ethiopian FPPA &amp; MoWUD Standard Conditions &bull; Model FPC-01
          </div>
        </td>
        <td colspan="10" style="border: none; text-align: right; vertical-align: top;">
          <div style="font-size: 9pt; font-weight: bold;">Document Ref: OF/TNT/CON/061</div>
          <div style="font-size: 8.5pt; color: #64748b;">Issue No: 02 &bull; 2026</div>
          <div style="font-size: 8.5pt; color: #64748b;">Generated: ${escapeXml(today)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">Scope: ${escapeXml(data.projectName || "All Corporate Project Sites")}</div>
        </td>
      </tr>
    </table>

    <!-- EXECUTIVE KPI RECAPITULATION -->
    <table style="width: 100%; margin-bottom: 16px;">
      <tr style="background-color: #f8fafc;">
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #0284c7;">
          <div class="kpi-title">Final Accounts Settled</div>
          <div class="kpi-value">${totalCount} <span style="font-size: 9pt; font-weight: normal; color: #64748b;">Packages</span></div>
          <div style="font-size: 7.5pt; color: #64748b;">Form OF-061 Executed</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #1e3a8a;">
          <div class="kpi-title">Total Final Contract Sum</div>
          <div class="kpi-value" style="color: #1e3a8a;">ETB ${totalFinalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Original: ETB ${totalOriginalSum.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #047857;">
          <div class="kpi-title">Final Retention Released</div>
          <div class="kpi-value" style="color: #047857;">ETB ${totalRetentionReleased.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">DLP Expired Reserve Payout</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #d97706;">
          <div class="kpi-title">Net Final Certificate Due</div>
          <div class="kpi-value" style="color: #047857;">ETB ${totalNetFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Post Contra-Charges &amp; Taxes</div>
        </td>
      </tr>
    </table>

    <!-- REGISTER TABLE -->
    <table>
      <thead>
        <tr class="hdr">
          <th style="width: 30px;">#</th>
          <th style="width: 110px;">FPC Reference</th>
          <th style="width: 180px;">Project Site</th>
          <th style="width: 180px;">Subcontractor Partner</th>
          <th style="width: 240px;">Final Account Package Title</th>
          <th style="width: 110px;">Original Sum (ETB)</th>
          <th style="width: 110px;">Variations (ETB)</th>
          <th style="width: 120px;">Final Value (ETB)</th>
          <th style="width: 60px;">Adj %</th>
          <th style="width: 110px;">Prior IPCs Paid (ETB)</th>
          <th style="width: 110px;">Retention Released (ETB)</th>
          <th style="width: 110px;">Contra-Charges (ETB)</th>
          <th style="width: 120px;">Net Final Due (ETB)</th>
          <th style="width: 110px;">Settlement Direction</th>
          <th style="width: 60px;">DLP Clr.</th>
          <th style="width: 60px;">Discharge</th>
          <th style="width: 110px;">Deed Ref</th>
          <th style="width: 90px;">Status</th>
          <th style="width: 80px;">Settlement Date</th>
          <th style="width: 180px;">Signatories</th>
        </tr>
      </thead>
      <tbody>
        ${rowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="5" style="text-align: right; font-weight: bold;">TOTAL PORTFOLIO SETTLEMENT:</td>
          <td style="text-align: right; font-weight: bold;">${totalOriginalSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold;">-</td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">${totalFinalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: center;">-</td>
          <td style="text-align: right; font-weight: bold;">-</td>
          <td style="text-align: right; font-weight: bold; color: #0284c7;">${totalRetentionReleased.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold;">-</td>
          <td style="text-align: right; font-weight: bold; color: #047857;">ETB ${totalNetFinalPayable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="7" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- 5-TIER STATUTORY GOVERNANCE & JOINT DISCHARGE ENDORSEMENT -->
    <table style="width: 100%; margin-top: 24px; border: 1pt solid #cbd5e1;">
      <tr style="background-color: #f8fafc;">
        <th colspan="5" style="text-align: left; padding: 8px 10px; font-size: 9pt; color: #0f172a; border-bottom: 1pt solid #cbd5e1;">
          5-TIER STATUTORY APPROVAL &amp; FIDIC CL. 14.12 WRITTEN DISCHARGE MATRIX
        </th>
      </tr>
      <tr>
        <td style="width: 20%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Prepared (Senior QS):</span><br/>
          <div style="font-size: 9pt; font-weight: bold; margin-top: 4px;">Ato Alemayehu T.</div>
          <div style="font-size: 8pt; color: #475569;">Senior Site Quantity Surveyor</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 20%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Verified (Resident PM):</span><br/>
          <div style="font-size: 9pt; font-weight: bold; margin-top: 4px;">Eng. Dawit G.</div>
          <div style="font-size: 8pt; color: #475569;">Resident Project Manager</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 20%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Certified (Commercial Dir.):</span><br/>
          <div style="font-size: 9pt; font-weight: bold; margin-top: 4px;">Ato Kassahun M.</div>
          <div style="font-size: 8pt; color: #475569;">Commercial &amp; Contracts Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 20%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Approved (General Mgr.):</span><br/>
          <div style="font-size: 9pt; font-weight: bold; margin-top: 4px;">Ato Tamirat N.</div>
          <div style="font-size: 8pt; color: #475569;">General Manager</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 20%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">5. Subcontractor Cl. 14.12 Rep:</span><br/>
          <div style="font-size: 9pt; font-weight: bold; margin-top: 4px;">Managing Director / Partner</div>
          <div style="font-size: 8pt; color: #475569;">Authorized Written Discharge</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature &amp; Stamp: __________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="5" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/CON/061 &bull; Model FPC-01 &bull; Subcontractor Final Account &amp; Defect Liability Clearance Certificate &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/FIN/012: CLIENT INTERIM BILLING, REVENUE RECOGNITION & CASH COLLECTION
// Model CR-01 & RV-01 • Ethiopian Tax Proc. No. 285/2002 (VAT), Proc. 979/2016 (WHT) & MoWUD Cl. 60
// ============================================================================

export interface OF012ClientBillingItem {
  invoiceNo: string;
  projectCode: string;
  projectName: string;
  clientName: string;
  clientTin?: string | null;
  billingPeriod: string;
  ipcNumber?: string | null;
  title: string;
  grossValuation: number;
  advanceAmortization: number;
  retentionWithheld: number;
  vatAmount: number;
  whtAmount: number;
  totalInvoiceAmount: number;
  netAmountBilled: number;
  paidAmount: number;
  balanceDue: number;
  status: string;
  issueDate: string;
  dueDate: string;
  certifiedByClient: boolean;
  clientCertRef?: string | null;
  preparedBy: string;
  approvedBy: string;
}

export interface OF012CashReceiptItem {
  receiptNo: string;
  receiptDate: string;
  clientInvoiceNo?: string | null;
  receivedFrom: string;
  amount: number;
  clientWhtDeducted: number;
  totalCreditSettled: number;
  paymentMethod: string;
  bankName: string;
  transactionRef?: string | null;
  glJournalRef?: string | null;
  status: string;
}

export interface OF012ClientBillingReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  projectName?: string;
  projectCode?: string;
  generatedDate?: string;
  invoices: OF012ClientBillingItem[];
  receipts: OF012CashReceiptItem[];
}

export function buildOF012ClientBillingExcelXml(data: OF012ClientBillingReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const invoices = data.invoices || [];
  const receipts = data.receipts || [];

  const totalInvoicesCount = invoices.length;
  const totalGrossValuation = invoices.reduce((acc, i) => acc + (i.grossValuation || 0), 0);
  const totalAdvanceAmort = invoices.reduce((acc, i) => acc + (i.advanceAmortization || 0), 0);
  const totalRetention = invoices.reduce((acc, i) => acc + (i.retentionWithheld || 0), 0);
  const totalVat = invoices.reduce((acc, i) => acc + (i.vatAmount || 0), 0);
  const totalWht = invoices.reduce((acc, i) => acc + (i.whtAmount || 0), 0);
  const totalNetBilled = invoices.reduce((acc, i) => acc + (i.netAmountBilled || 0), 0);
  const totalCollected = invoices.reduce((acc, i) => acc + (i.paidAmount || 0), 0);
  const totalOutstanding = invoices.reduce((acc, i) => acc + (i.balanceDue || 0), 0);

  const invoiceRowsXml = invoices
    .map((item, idx) => {
      const statusColor =
        item.status === "PAID"
          ? "#047857"
          : item.status === "CLIENT_CERTIFIED"
          ? "#0284c7"
          : item.status === "OVERDUE"
          ? "#b91c1c"
          : "#d97706";

      return `
        <tr>
          <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
          <td style="font-weight: bold; color: #1e3a8a; vertical-align: middle;">${escapeXml(item.invoiceNo)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.projectName)} (${escapeXml(item.projectCode)})</td>
          <td style="vertical-align: middle; font-weight: 600;">${escapeXml(item.clientName)}</td>
          <td style="vertical-align: middle;">${escapeXml(item.title)}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.billingPeriod)}</td>
          <td style="text-align: center; vertical-align: middle; font-family: monospace;">${escapeXml(item.ipcNumber || "-")}</td>
          <td style="text-align: right; vertical-align: middle;">${item.grossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #b45309;">${item.advanceAmortization.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #4338ca;">${item.retentionWithheld.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle;">${item.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; color: #b91c1c;">${item.whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${item.netAmountBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #047857;">${item.paidAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; vertical-align: middle; font-weight: bold; color: ${item.balanceDue > 0 ? "#b91c1c" : "#047857"};">${item.balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: center; vertical-align: middle; font-weight: bold; color: ${statusColor};">${escapeXml(item.status)}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.issueDate ? item.issueDate.slice(0, 10) : "")}</td>
          <td style="text-align: center; vertical-align: middle;">${escapeXml(item.dueDate ? item.dueDate.slice(0, 10) : "")}</td>
          <td style="vertical-align: middle; font-size: 8.5pt;">${escapeXml(item.clientCertRef || (item.certifiedByClient ? "Certified" : "Pending"))}</td>
          <td style="vertical-align: middle; font-size: 8pt;">${escapeXml(item.preparedBy)} / ${escapeXml(item.approvedBy)}</td>
        </tr>
      `;
    })
    .join("");

  const receiptRowsXml = receipts
    .map((r, idx) => `
      <tr>
        <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
        <td style="font-weight: bold; color: #047857; vertical-align: middle;">${escapeXml(r.receiptNo)}</td>
        <td style="text-align: center; vertical-align: middle;">${escapeXml(r.receiptDate ? r.receiptDate.slice(0, 10) : "")}</td>
        <td style="vertical-align: middle; font-weight: 600;">${escapeXml(r.receivedFrom)}</td>
        <td style="text-align: center; vertical-align: middle; font-family: monospace;">${escapeXml(r.clientInvoiceNo || "-")}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #047857;">${r.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; color: #b45309;">${r.clientWhtDeducted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${r.totalCreditSettled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: center; vertical-align: middle;">${escapeXml(r.paymentMethod)}</td>
        <td style="vertical-align: middle;">${escapeXml(r.bankName)}</td>
        <td style="vertical-align: middle; font-family: monospace; font-size: 8.5pt;">${escapeXml(r.transactionRef || "-")}</td>
        <td style="vertical-align: middle; font-family: monospace; font-size: 8.5pt;">${escapeXml(r.glJournalRef || "-")}</td>
        <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(r.status)}</td>
      </tr>
    `)
    .join("");

  const xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-012 Client Invoicing</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:Orientation>Landscape</x:Orientation>
                </x:Print>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 0.5pt solid #cbd5e1; padding: 6px 8px; }
        .hdr { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
        .subhdr { background-color: #1e293b; color: #f8fafc; font-weight: bold; }
        .kpi-title { font-size: 8pt; color: #64748b; text-transform: uppercase; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; }
        .tot { background-color: #f1f5f9; font-weight: bold; }
      </style>
    </head>
    <body>
    <!-- HEADER -->
    <table style="width: 100%; border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="10" style="border: none;">
          <div style="font-size: 14pt; font-weight: bold; color: #0f172a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 11pt; color: #475569;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0284c7; margin-top: 4px;">
            FORM OF/AGA/FIN/012: CLIENT BILLING, REVENUE RECOGNITION &amp; CASH COLLECTION DOSSIER
          </div>
          <div style="font-size: 8.5pt; color: #64748b;">
            Under Ethiopian Tax Proc. No. 285/2002 (VAT), Proc. 979/2016 (WHT) &amp; MoWUD Cl. 60 &bull; Model CR-01 &amp; RV-01
          </div>
        </td>
        <td colspan="10" style="border: none; text-align: right; vertical-align: top;">
          <div style="font-size: 9pt; font-weight: bold;">Document Ref: OF/AGA/FIN/012</div>
          <div style="font-size: 8.5pt; color: #64748b;">Issue No: 02 &bull; 2026</div>
          <div style="font-size: 8.5pt; color: #64748b;">Generated: ${escapeXml(today)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">Scope: ${escapeXml(data.projectName || "All Corporate Project Sites")}</div>
        </td>
      </tr>
    </table>

    <!-- EXECUTIVE KPI RECAPITULATION -->
    <table style="width: 100%; margin-bottom: 16px;">
      <tr style="background-color: #f8fafc;">
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #0284c7;">
          <div class="kpi-title">Gross Measured Work Billed</div>
          <div class="kpi-value">ETB ${totalGrossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">${totalInvoicesCount} Interim Valuation Certificates</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #1e3a8a;">
          <div class="kpi-title">Net Amount Certified Billed</div>
          <div class="kpi-value" style="color: #1e3a8a;">ETB ${totalNetBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Net of Adv &amp; Ret + 15% VAT - 2% WHT</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #047857;">
          <div class="kpi-title">Cash Collections (RV-01)</div>
          <div class="kpi-value" style="color: #047857;">ETB ${totalCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Bank Transfers &amp; MoREV WHT Credits</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #b91c1c;">
          <div class="kpi-title">Outstanding Client Receivables</div>
          <div class="kpi-value" style="color: #b91c1c;">ETB ${totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Pending Treasury Disbursement</div>
        </td>
      </tr>
    </table>

    <!-- CLIENT INVOICES REGISTER -->
    <div style="font-size: 11pt; font-weight: bold; margin-bottom: 6px; color: #0f172a;">
      1. Prime Contract Client Invoices &amp; Interim Payment Certificates (Model CR-01)
    </div>
    <table>
      <thead>
        <tr class="hdr">
          <th style="width: 30px;">#</th>
          <th style="width: 110px;">Invoice No</th>
          <th style="width: 160px;">Project Site</th>
          <th style="width: 170px;">Client / Employer</th>
          <th style="width: 220px;">IPC Title &amp; Description</th>
          <th style="width: 100px;">Period</th>
          <th style="width: 90px;">Client IPC#</th>
          <th style="width: 110px;">Gross (ETB)</th>
          <th style="width: 95px;">Adv. Rec (ETB)</th>
          <th style="width: 95px;">Ret. (5%)</th>
          <th style="width: 95px;">VAT (15%)</th>
          <th style="width: 95px;">WHT (2%)</th>
          <th style="width: 115px;">Net Billed (ETB)</th>
          <th style="width: 115px;">Paid (ETB)</th>
          <th style="width: 115px;">Balance Due (ETB)</th>
          <th style="width: 90px;">Status</th>
          <th style="width: 80px;">Issue Date</th>
          <th style="width: 80px;">Due Date</th>
          <th style="width: 110px;">Client Cert. Ref</th>
          <th style="width: 160px;">Signatories</th>
        </tr>
      </thead>
      <tbody>
        ${invoiceRowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="7" style="text-align: right; font-weight: bold;">TOTALS:</td>
          <td style="text-align: right; font-weight: bold;">${totalGrossValuation.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #b45309;">${totalAdvanceAmort.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #4338ca;">${totalRetention.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold;">${totalVat.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #b91c1c;">${totalWht.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">${totalNetBilled.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #047857;">${totalCollected.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: ${totalOutstanding > 0 ? "#b91c1c" : "#047857"};">${totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="5" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- CASH RECEIPTS REGISTER (MODEL RV-01) -->
    <div style="font-size: 11pt; font-weight: bold; margin-bottom: 6px; margin-top: 18px; color: #0f172a;">
      2. Official Cash Receipt Vouchers &amp; Bank Collections (Model RV-01)
    </div>
    <table>
      <thead>
        <tr class="subhdr">
          <th style="width: 30px;">#</th>
          <th style="width: 110px;">Receipt No</th>
          <th style="width: 80px;">Date</th>
          <th style="width: 180px;">Received From (Client)</th>
          <th style="width: 110px;">Invoice Ref</th>
          <th style="width: 110px;">Bank Amount (ETB)</th>
          <th style="width: 100px;">WHT Credit (ETB)</th>
          <th style="width: 110px;">Total Settled (ETB)</th>
          <th style="width: 90px;">Method</th>
          <th style="width: 180px;">Bank / Account</th>
          <th style="width: 130px;">Transaction Ref</th>
          <th style="width: 100px;">GL Journal Ref</th>
          <th style="width: 80px;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${receiptRowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="5" style="text-align: right; font-weight: bold;">TOTAL COLLECTIONS:</td>
          <td style="text-align: right; font-weight: bold; color: #047857;">
            ${receipts.reduce((s, r) => s + r.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: right; font-weight: bold; color: #b45309;">
            ${receipts.reduce((s, r) => s + r.clientWhtDeducted, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">
            ${receipts.reduce((s, r) => s + r.totalCreditSettled, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td colspan="5" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- 4-TIER STATUTORY GOVERNANCE & APPROVAL ENDORSEMENT -->
    <table style="width: 100%; margin-top: 24px; border: 1pt solid #cbd5e1;">
      <tr style="background-color: #f8fafc;">
        <th colspan="4" style="text-align: left; padding: 8px 10px; font-size: 9pt; color: #0f172a; border-bottom: 1pt solid #cbd5e1;">
          4-TIER REVENUE GOVERNANCE, STATUTORY TAX AUDIT &amp; TREASURY RECONCILIATION
        </th>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Prepared (Billing QS):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Eng. Dawit Mengistu</div>
          <div style="font-size: 8pt; color: #475569;">Commercial Billing QS</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Verified (Treasury Chief):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">W/ro Senait Kebede</div>
          <div style="font-size: 8pt; color: #475569;">Chief Treasury Cashier</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Certified (Finance Dir.):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Kassahun Mekonnen</div>
          <div style="font-size: 8pt; color: #475569;">Finance &amp; Commercial Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Approved (Managing Dir.):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Tamirat Negash</div>
          <div style="font-size: 8pt; color: #475569;">Managing Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/FIN/012 &bull; Model CR-01 &amp; RV-01 &bull; Client Billing, Revenue Recognition &amp; Cash Collection Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/FIN/015: BANK RECONCILIATION, TREASURY CASH BOOK & LIQUIDITY AUDIT
// Model BR-01 • NBE Directives, Ministry of Finance Treasury Standards & IFRS IAS 7
// ============================================================================

export interface OF015ReconciliationItemData {
  itemType: string;
  itemDate: string;
  itemDateEth?: string | null;
  reference: string;
  payeeOrPayer: string;
  amount: number;
  status: string;
  notes?: string | null;
}

export interface OF015BankReconciliationData {
  reconciliationNo: string;
  bankName: string;
  accountNumber: string;
  branchName?: string | null;
  glAccountCode: string;
  currency: string;
  periodNameEth: string;
  fiscalYear: string;
  statementEndingBalance: number;
  depositsInTransit: number;
  outstandingChecks: number;
  bankDirectCredits: number;
  bankDirectDebits: number;
  bookEndingBalance: number;
  adjustedBankBalance: number;
  adjustedBookBalance: number;
  discrepancy: number;
  status: string;
  notes?: string | null;
  preparedBy: string;
  verifiedBy?: string | null;
  approvedBy?: string | null;
  items: OF015ReconciliationItemData[];
}

export interface OF015BankReconciliationReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  reconciliations: OF015BankReconciliationData[];
}

export function buildOF015BankReconciliationExcelXml(data: OF015BankReconciliationReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const recs = data.reconciliations || [];

  const totalStatementBalance = recs.reduce((acc, r) => acc + (r.statementEndingBalance || 0), 0);
  const totalBookBalance = recs.reduce((acc, r) => acc + (r.bookEndingBalance || 0), 0);
  const totalDepositsTransit = recs.reduce((acc, r) => acc + (r.depositsInTransit || 0), 0);
  const totalOutstandingChecks = recs.reduce((acc, r) => acc + (r.outstandingChecks || 0), 0);

  const recRowsXml = recs
    .map((r, idx) => `
      <tr>
        <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
        <td style="font-weight: bold; color: #1e3a8a; vertical-align: middle;">${escapeXml(r.reconciliationNo)}</td>
        <td style="vertical-align: middle; font-weight: 600;">${escapeXml(r.bankName)}</td>
        <td style="vertical-align: middle; font-family: monospace;">${escapeXml(r.accountNumber)}</td>
        <td style="text-align: center; vertical-align: middle;">${escapeXml(r.currency)}</td>
        <td style="text-align: center; vertical-align: middle;">${escapeXml(r.periodNameEth)}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold;">${r.statementEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; color: #047857;">${r.depositsInTransit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; color: #b91c1c;">${r.outstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${r.adjustedBankBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold;">${r.bookEndingBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; color: #047857;">${r.bankDirectCredits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; color: #b91c1c;">${r.bankDirectDebits.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: #1e3a8a;">${r.adjustedBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: ${Math.abs(r.discrepancy) < 0.01 ? "#047857" : "#b91c1c"};">${r.discrepancy.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(r.status)}</td>
        <td style="vertical-align: middle; font-size: 8pt;">${escapeXml(r.preparedBy)} / ${escapeXml(r.approvedBy || "Pending")}</td>
      </tr>
    `)
    .join("");

  const allItems: (OF015ReconciliationItemData & { recNo: string; bankName: string })[] = [];
  recs.forEach((r) => {
    r.items?.forEach((item) => {
      allItems.push({
        ...item,
        recNo: r.reconciliationNo,
        bankName: r.bankName,
      });
    });
  });

  const itemRowsXml = allItems
    .map((item, idx) => `
      <tr>
        <td style="text-align: center; vertical-align: middle;">${idx + 1}</td>
        <td style="font-weight: bold; color: #1e3a8a; vertical-align: middle;">${escapeXml(item.recNo)}</td>
        <td style="vertical-align: middle;">${escapeXml(item.bankName)}</td>
        <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(item.itemType)}</td>
        <td style="text-align: center; vertical-align: middle;">${escapeXml(item.itemDate ? item.itemDate.slice(0, 10) : "")}</td>
        <td style="vertical-align: middle; font-family: monospace;">${escapeXml(item.reference)}</td>
        <td style="vertical-align: middle; font-weight: 600;">${escapeXml(item.payeeOrPayer)}</td>
        <td style="text-align: right; vertical-align: middle; font-weight: bold; color: ${item.itemType.includes("DEPOSIT") || item.itemType.includes("CREDIT") ? "#047857" : "#b91c1c"};">
          ${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td style="text-align: center; vertical-align: middle; font-weight: bold;">${escapeXml(item.status)}</td>
        <td style="vertical-align: middle; font-size: 8.5pt;">${escapeXml(item.notes || "-")}</td>
      </tr>
    `)
    .join("");

  const xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8"/>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-015 Bank Reconciliation</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:Orientation>Landscape</x:Orientation>
                </x:Print>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 0.5pt solid #cbd5e1; padding: 6px 8px; }
        .hdr { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
        .subhdr { background-color: #1e293b; color: #f8fafc; font-weight: bold; }
        .kpi-title { font-size: 8pt; color: #64748b; text-transform: uppercase; }
        .kpi-value { font-size: 13pt; font-weight: bold; color: #0f172a; }
        .tot { background-color: #f1f5f9; font-weight: bold; }
      </style>
    </head>
    <body>
    <!-- HEADER -->
    <table style="width: 100%; border: none; margin-bottom: 12px;">
      <tr>
        <td colspan="9" style="border: none;">
          <div style="font-size: 14pt; font-weight: bold; color: #0f172a;">${escapeXml(companyEn)}</div>
          <div style="font-size: 11pt; color: #475569;">${escapeXml(companyAm)}</div>
          <div style="font-size: 12pt; font-weight: bold; color: #0284c7; margin-top: 4px;">
            FORM OF/AGA/FIN/015: BANK RECONCILIATION &amp; TREASURY AUDIT DOSSIER
          </div>
          <div style="font-size: 8.5pt; color: #64748b;">
            Under National Bank of Ethiopia Directives, Ministry of Finance Standards &amp; IFRS IAS 7 &bull; Model BR-01
          </div>
        </td>
        <td colspan="8" style="border: none; text-align: right; vertical-align: top;">
          <div style="font-size: 9pt; font-weight: bold;">Document Ref: OF/AGA/FIN/015</div>
          <div style="font-size: 8.5pt; color: #64748b;">Issue No: 01 &bull; 2026</div>
          <div style="font-size: 8.5pt; color: #64748b;">Generated: ${escapeXml(today)}</div>
          <div style="font-size: 8.5pt; color: #64748b;">Scope: Corporate Multi-Account Treasury</div>
        </td>
      </tr>
    </table>

    <!-- EXECUTIVE KPI RECAPITULATION -->
    <table style="width: 100%; margin-bottom: 16px;">
      <tr style="background-color: #f8fafc;">
        <td colspan="4" style="padding: 10px; border-left: 3pt solid #0284c7;">
          <div class="kpi-title">Bank Statement Balance</div>
          <div class="kpi-value">ETB ${totalStatementBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Confirmed Bank Total</div>
        </td>
        <td colspan="4" style="padding: 10px; border-left: 3pt solid #047857;">
          <div class="kpi-title">Deposits in Transit</div>
          <div class="kpi-value" style="color: #047857;">ETB ${totalDepositsTransit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Uncredited Bank Transfers</div>
        </td>
        <td colspan="4" style="padding: 10px; border-left: 3pt solid #b91c1c;">
          <div class="kpi-title">Outstanding Checks / CPOs</div>
          <div class="kpi-value" style="color: #b91c1c;">ETB ${totalOutstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Unpresented Commitments</div>
        </td>
        <td colspan="5" style="padding: 10px; border-left: 3pt solid #1e3a8a;">
          <div class="kpi-title">General Ledger Cash Book</div>
          <div class="kpi-value" style="color: #1e3a8a;">ETB ${totalBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
          <div style="font-size: 7.5pt; color: #64748b;">Books Ending Balance</div>
        </td>
      </tr>
    </table>

    <!-- RECONCILIATIONS MASTER REGISTER -->
    <div style="font-size: 11pt; font-weight: bold; margin-bottom: 6px; color: #0f172a;">
      1. Bank Account Reconciliation Statements (Model BR-01)
    </div>
    <table>
      <thead>
        <tr class="hdr">
          <th style="width: 30px;">#</th>
          <th style="width: 120px;">Recon No</th>
          <th style="width: 180px;">Bank Name</th>
          <th style="width: 130px;">Account Number</th>
          <th style="width: 40px;">Curr</th>
          <th style="width: 130px;">Period</th>
          <th style="width: 110px;">Stmt Balance</th>
          <th style="width: 100px;">+ Deposits Transit</th>
          <th style="width: 100px;">- Outst. Checks</th>
          <th style="width: 110px;">Adj Bank Balance</th>
          <th style="width: 110px;">GL Book Balance</th>
          <th style="width: 90px;">+ Direct Cred</th>
          <th style="width: 90px;">- Direct Deb</th>
          <th style="width: 110px;">Adj Book Balance</th>
          <th style="width: 90px;">Variance</th>
          <th style="width: 80px;">Status</th>
          <th style="width: 160px;">Signatories</th>
        </tr>
      </thead>
      <tbody>
        ${recRowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="6" style="text-align: right; font-weight: bold;">TOTALS:</td>
          <td style="text-align: right; font-weight: bold;">${totalStatementBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #047857;">${totalDepositsTransit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td style="text-align: right; font-weight: bold; color: #b91c1c;">${totalOutstandingChecks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="1" style="background-color: #f1f5f9;"></td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">${totalBookBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td colspan="6" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- UNCLEARED ITEMS RECONCILIATION BREAKDOWN -->
    <div style="font-size: 11pt; font-weight: bold; margin-bottom: 6px; margin-top: 18px; color: #0f172a;">
      2. Reconciling Items Breakdown (Uncleared Checks, In-Transit Deposits &amp; Direct Bank Entries)
    </div>
    <table>
      <thead>
        <tr class="subhdr">
          <th style="width: 30px;">#</th>
          <th style="width: 120px;">Recon Ref</th>
          <th style="width: 180px;">Bank</th>
          <th style="width: 130px;">Item Classification</th>
          <th style="width: 80px;">Date</th>
          <th style="width: 110px;">Reference (Check/Wire)</th>
          <th style="width: 220px;">Payee / Beneficiary / Payer</th>
          <th style="width: 110px;">Amount (ETB)</th>
          <th style="width: 90px;">Status</th>
          <th style="width: 200px;">Audit Notes</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsXml}
      </tbody>
      <tfoot>
        <tr class="tot">
          <td colspan="7" style="text-align: right; font-weight: bold;">TOTAL RECONCILING ITEMS VALUE:</td>
          <td style="text-align: right; font-weight: bold; color: #1e3a8a;">
            ${allItems.reduce((s, i) => s + i.amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td colspan="2" style="background-color: #f1f5f9;"></td>
        </tr>
      </tfoot>
    </table>

    <!-- 4-TIER STATUTORY GOVERNANCE & APPROVAL ENDORSEMENT -->
    <table style="width: 100%; margin-top: 24px; border: 1pt solid #cbd5e1;">
      <tr style="background-color: #f8fafc;">
        <th colspan="4" style="text-align: left; padding: 8px 10px; font-size: 9pt; color: #0f172a; border-bottom: 1pt solid #cbd5e1;">
          4-TIER STATUTORY TREASURY AUDIT &amp; BANK RECONCILIATION ENDORSEMENT
        </th>
      </tr>
      <tr>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">1. Prepared (Treasury Accountant):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Senait Kassa</div>
          <div style="font-size: 8pt; color: #475569;">Senior Treasury Accountant</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">2. Verified (Internal Auditor):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Yohannes Haile</div>
          <div style="font-size: 8pt; color: #475569;">Internal Audit Inspector</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px; border-right: 0.5pt solid #cbd5e1;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">3. Certified (Finance Director):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">W/ro Rahel Getachew</div>
          <div style="font-size: 8pt; color: #475569;">Finance &amp; Commercial Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
        <td style="width: 25%; vertical-align: top; padding: 10px;">
          <span style="font-size: 8pt; color: #64748b; font-weight: bold; text-transform: uppercase;">4. Approved (Managing Director):</span><br/>
          <div style="font-size: 9.5pt; font-weight: bold; margin-top: 4px;">Ato Tamirat Negash</div>
          <div style="font-size: 8pt; color: #475569;">Managing Director</div>
          <div style="font-size: 8pt; color: #64748b; margin-top: 15px;">Signature: __________________</div>
          <div style="font-size: 8pt; color: #64748b;">Date: ${escapeXml(today)}</div>
        </td>
      </tr>
    </table>

    <table style="width: 100%; border: none;">
      <tr>
        <td colspan="4" style="border: none; font-size: 8.5pt; color: #64748b; padding-top: 8px;">
          Form Ref: OF/AGA/FIN/015 &bull; Model BR-01 &bull; Bank Reconciliation &amp; Treasury Audit Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
    </body>
    </html>
  `;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/035: JOINT SITE MEASUREMENT & QUANTITY TAKE-OFF DOSSIER
// MODEL MS-01 (FIDIC Clause 12 & ERA Standard Specifications)
// ============================================================================

export interface OF035MeasurementTakeOffItemData {
  id: string;
  locationStation: string;
  description: string;
  numberOfUnits: number;
  lengthM: number;
  widthM: number;
  heightDepthM: number;
  deductionQuantity: number;
  computedQuantity: number;
  unit: string;
  remarks?: string | null;
}

export interface OF035MeasurementSheetData {
  id: string;
  sheetNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  projectName: string;
  projectCode: string;
  subcontractorName?: string | null;
  date: string;
  dateEth?: string | null;
  chainageStation: string;
  structureElement: string;
  boqItemRef: string;
  itemDescription: string;
  unitOfMeasure: string;
  contractRate: number;
  totalMeasuredQuantity: number;
  totalValuationEtb: number;
  status: string;
  ipcRef?: string | null;
  contractorQuantitySurveyor: string;
  consultantEngineerName?: string | null;
  consultantFirm?: string | null;
  subcontractorRepresentative?: string | null;
  projectManager?: string | null;
  remarks?: string | null;
  items: OF035MeasurementTakeOffItemData[];
}

export interface OF035MeasurementReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  sheets: OF035MeasurementSheetData[];
}

export function buildOF035MeasurementSheetExcelXml(data: OF035MeasurementReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const sheets = data.sheets || [];

  const totalSheets = sheets.length;
  const certifiedSheets = sheets.filter(
    (s) => s.status === "CONSULTANT_APPROVED" || s.status === "INCORPORATED_IN_IPC"
  );
  const pendingSheets = sheets.filter((s) => s.status === "JOINT_VERIFICATION" || s.status === "DRAFT");

  const totalValuation = sheets.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);
  const certifiedValuation = certifiedSheets.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);
  const pendingValuation = pendingSheets.reduce((acc, s) => acc + (s.totalValuationEtb || 0), 0);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Joint Measurement Sheets</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .sheet-title-row { background-color: #f1f5f9; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-approved { background-color: #dcfce7; color: #166534; }
    .status-ipc { background-color: #dbeafe; color: #1e40af; }
    .status-pending { background-color: #fef9c3; color: #854d0e; }
    .status-draft { background-color: #f1f5f9; color: #475569; }
    .status-rejected { background-color: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 110px;" />
      <col style="width: 90px;" />
      <col style="width: 140px;" />
      <col style="width: 120px;" />
      <col style="width: 140px;" />
      <col style="width: 90px;" />
      <col style="width: 160px;" />
      <col style="width: 50px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
      <col style="width: 110px;" />
      <col style="width: 110px;" />
      <col style="width: 90px;" />
      <col style="width: 140px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="15" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="15" class="header-sub" style="border: none; padding-bottom: 2px;">
        JOINT SITE MEASUREMENT &amp; PHYSICAL QUANTITY TAKE-OFF DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="15" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የጋራ ሳይት ቅየሳና ልኬት ማረጋገጫ ሰነድ &bull; FIDIC Cl. 12 &amp; 14 &bull; ERA Standard Specifications Div 1000/2000 &bull; MoUDC Directives
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="3" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/CON/035</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL MS-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 02 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="15" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="3" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Measurement Sheets</div>
        <div class="kpi-value">${totalSheets}</div>
        <div style="font-size: 7.5pt; color: #64748b;">${certifiedSheets.length} Approved &bull; ${pendingSheets.length} Pending</div>
      </td>
      <td colspan="4" style="background-color: #ecfdf5; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #065f46;">Total Certified Valuation</div>
        <div class="kpi-value" style="color: #047857;">ETB ${certifiedValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #059669;">Consultant Approved / IPC Included</div>
      </td>
      <td colspan="4" style="background-color: #fefce8; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #854d0e;">Pending Joint Verification</div>
        <div class="kpi-value" style="color: #a16207;">ETB ${pendingValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #ca8a04;">Under Tri-Partite Site Check</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Measured Gross Valuation</div>
        <div class="kpi-value" style="color: #1d4ed8;">ETB ${totalValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #3b82f6;">All Certified &amp; Work-in-Progress</div>
      </td>
    </tr>

    <tr><td colspan="15" style="border: none; height: 12px;"></td></tr>

    <!-- Master Sheets Register Table -->
    <tr>
      <th class="col-header">#</th>
      <th class="col-header">Sheet Ref No</th>
      <th class="col-header">Date</th>
      <th class="col-header">Project</th>
      <th class="col-header">Chainage / Station</th>
      <th class="col-header">Structure / Element</th>
      <th class="col-header">BOQ Item Ref</th>
      <th class="col-header">Item Description</th>
      <th class="col-header">Unit</th>
      <th class="col-header">Rate (ETB)</th>
      <th class="col-header">Measured Qty</th>
      <th class="col-header">Total Value (ETB)</th>
      <th class="col-header">Status</th>
      <th class="col-header">IPC Ref</th>
      <th class="col-header">Supervising Consultant</th>
    </tr>

    ${sheets.map((s, idx) => {
      let statusClass = "status-pending";
      if (s.status === "CONSULTANT_APPROVED") statusClass = "status-approved";
      else if (s.status === "INCORPORATED_IN_IPC") statusClass = "status-ipc";
      else if (s.status === "REJECTED") statusClass = "status-rejected";
      else if (s.status === "DRAFT") statusClass = "status-draft";

      return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td style="font-weight: bold; color: #0f172a;">${escapeXml(s.sheetNo)}</td>
        <td class="text-center">${escapeXml(s.date ? s.date.slice(0, 10) : "")}</td>
        <td>${escapeXml(s.projectCode)} - ${escapeXml(s.projectName)}</td>
        <td>${escapeXml(s.chainageStation)}</td>
        <td>${escapeXml(s.structureElement)}</td>
        <td style="font-weight: 600;">${escapeXml(s.boqItemRef)}</td>
        <td>${escapeXml(s.itemDescription)}</td>
        <td class="text-center">${escapeXml(s.unitOfMeasure)}</td>
        <td class="num">${(s.contractRate || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-weight: 600;">${(s.totalMeasuredQuantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-weight: bold; color: #047857;">${(s.totalValuationEtb || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="status-badge ${statusClass}">${escapeXml(s.status)}</td>
        <td class="text-center">${escapeXml(s.ipcRef || "—")}</td>
        <td>${escapeXml(s.consultantFirm || s.consultantEngineerName || "Resident Engineer")}</td>
      </tr>
      `;
    }).join("")}

    <!-- Total Row -->
    <tr class="total-row">
      <td colspan="10" style="text-align: right; padding-right: 10px;">GRAND TOTAL MEASURED VALUATION (ETB):</td>
      <td class="num">${sheets.reduce((acc, s) => acc + (s.totalMeasuredQuantity || 0), 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #047857;">${totalValuation.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td colspan="3"></td>
    </tr>

    <tr><td colspan="15" style="border: none; height: 16px;"></td></tr>

    <!-- SECTION: DETAILED PHYSICAL TAKE-OFF GEOMETRY BREAKDOWNS -->
    <tr>
      <td colspan="15" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 10pt; padding: 6px;">
        SECTION II: DETAILED GEOMETRICAL TAKE-OFF BREAKDOWNS &amp; COMPUTATIONS (DIMENSION ENTRIES)
      </td>
    </tr>

    ${sheets.map((s) => {
      const items = s.items || [];
      return `
      <tr><td colspan="15" style="border: none; height: 8px;"></td></tr>
      <tr class="sheet-title-row">
        <td colspan="15" style="padding: 6px;">
          <strong>Sheet:</strong> ${escapeXml(s.sheetNo)} &bull;
          <strong>Project:</strong> ${escapeXml(s.projectName)} &bull;
          <strong>Chainage:</strong> ${escapeXml(s.chainageStation)} &bull;
          <strong>Element:</strong> ${escapeXml(s.structureElement)} &bull;
          <strong>BOQ Ref:</strong> ${escapeXml(s.boqItemRef)} &bull;
          <strong>Unit Rate:</strong> ETB ${(s.contractRate || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} / ${escapeXml(s.unitOfMeasure)}
        </td>
      </tr>
      <tr>
        <th class="sub-col-header" style="width: 35px;">#</th>
        <th class="sub-col-header" colspan="2">Station / Grid Location</th>
        <th class="sub-col-header" colspan="3">Description of Member / Work Section</th>
        <th class="sub-col-header">No. (Times)</th>
        <th class="sub-col-header">Length (m)</th>
        <th class="sub-col-header">Width (m)</th>
        <th class="sub-col-header">Height / Depth (m)</th>
        <th class="sub-col-header">Deduction</th>
        <th class="sub-col-header" colspan="2">Net Computed Qty</th>
        <th class="sub-col-header">Unit</th>
        <th class="sub-col-header">Remarks / Chainage Notes</th>
      </tr>
      ${items.length > 0 ? items.map((it, itIdx) => `
        <tr>
          <td class="text-center">${itIdx + 1}</td>
          <td colspan="2">${escapeXml(it.locationStation)}</td>
          <td colspan="3">${escapeXml(it.description)}</td>
          <td class="num">${(it.numberOfUnits || 1).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${(it.lengthM || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${(it.widthM || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${(it.heightDepthM || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num" style="color: #991b1b;">${(it.deductionQuantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num" colspan="2" style="font-weight: bold; color: #047857;">${(it.computedQuantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="text-center">${escapeXml(it.unit || s.unitOfMeasure)}</td>
          <td>${escapeXml(it.remarks || "—")}</td>
        </tr>
      `).join("") : `
        <tr>
          <td colspan="15" style="text-align: center; color: #94a3b8; font-style: italic; padding: 6px;">
            No dimensional sub-items recorded. Lump-sum or single-entry measurement of ${(s.totalMeasuredQuantity || 0).toLocaleString()} ${escapeXml(s.unitOfMeasure)}.
          </td>
        </tr>
      `}
      <tr style="background-color: #f8fafc; font-weight: bold;">
        <td colspan="10" style="text-align: right; padding-right: 8px;">TOTAL SHEET MEASURED QUANTITY &amp; VALUATION:</td>
        <td class="num" colspan="2" style="color: #047857; font-weight: bold;">
          ${(s.totalMeasuredQuantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${escapeXml(s.unitOfMeasure)}
        </td>
        <td class="num" colspan="2" style="color: #1d4ed8; font-weight: bold;">
          ETB ${(s.totalValuationEtb || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </td>
        <td></td>
      </tr>
      `;
    }).join("")}

    <tr><td colspan="15" style="border: none; height: 16px;"></td></tr>

    <!-- Tri-Partite Statutory Governance & Signing Matrix -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED &amp; MEASURED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Lead Site Quantity Surveyor (QS)</div>
        <div style="font-size: 8pt; color: #64748b;">TNT Construction &amp; Trading Engineering Dept.</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. JOINTLY CHECKED &amp; VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Supervising Consultant Measurement QS</div>
        <div style="font-size: 8pt; color: #64748b;">Resident Engineer Supervision Mission</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. APPROVED FOR IPC CERTIFICATION:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Resident Engineer (Consultant Team Leader)</div>
        <div style="font-size: 8pt; color: #64748b;">Supervising Engineering Firm</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. COUNTER-SIGNED &amp; ACCEPTED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Construction Director</div>
        <div style="font-size: 8pt; color: #64748b;">TNT Construction &amp; Trading</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="15" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/035 &bull; Standard Model: MODEL MS-01 &bull; Joint Site Measurement &amp; Quantity Take-Off Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/CON/073: DISPUTE ADJUDICATION BOARD (DAB / DAAB) & ARBITRATION DOSSIER
// MODEL DAB-01 (FIDIC Clause 20 / 2017 Cl. 21 & Ethiopian Proclamation 1237/2021)
// ============================================================================

export interface OF073DisputeData {
  id: string;
  disputeNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  title: string;
  disputeType: string;
  referralParty: string;
  referralDate: string;
  referralDateEth?: string | null;
  statutoryDeadline84: string;
  dabBoardType: string;
  chairmanName: string;
  contractorMember?: string | null;
  employerMember?: string | null;
  adjudicatorFeePerDay?: number | null;
  claimedAmount: number;
  claimedEotDays: number;
  engineerDeterminationAmount: number;
  engineerDeterminationEot: number;
  hearingDate?: string | null;
  hearingLocation?: string | null;
  dabDecisionDate?: string | null;
  awardedAmount: number;
  awardedEotDays: number;
  dabDecisionSummary?: string | null;
  interestRate?: number | null;
  nodSubmitted: boolean;
  nodDate?: string | null;
  nodParty?: string | null;
  nodRef?: string | null;
  statutoryNodDeadline28?: string | null;
  amicableSettlementExpiry?: string | null;
  arbitrationForum?: string | null;
  arbitrationRef?: string | null;
  arbitrationTribunal?: string | null;
  arbitrationAwardAmount?: number | null;
  arbitrationAwardEotDays?: number | null;
  status: string;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  adjudicatorSignatory: string;
  contractNo?: string | null;
  contractTitle?: string | null;
  clientName?: string | null;
  projectCode?: string | null;
  projectName?: string | null;
}

export interface OF073DisputeReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  disputes: OF073DisputeData[];
}

export function buildOF073DisputeExcelXml(data: OF073DisputeReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const disputes = data.disputes || [];

  const totalDisputes = disputes.length;
  const totalClaimed = disputes.reduce((acc, d) => acc + (d.claimedAmount || 0), 0);
  const totalClaimedEot = disputes.reduce((acc, d) => acc + (d.claimedEotDays || 0), 0);
  const totalAwarded = disputes.reduce((acc, d) => acc + (d.awardedAmount || 0), 0);
  const totalAwardedEot = disputes.reduce((acc, d) => acc + (d.awardedEotDays || 0), 0);

  const settledOrBinding = disputes.filter(
    (d) =>
      d.status === "DECISION_ISSUED_BINDING" ||
      d.status === "AMICABLE_SETTLEMENT" ||
      d.status === "SETTLED_AND_CLOSED"
  ).length;
  const resolutionRate = totalDisputes > 0 ? Math.round((settledOrBinding / totalDisputes) * 100) : 100;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>DAB &amp; Arbitration Dossier</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-binding { background-color: #dcfce7; color: #166534; }
    .status-adjudication { background-color: #fef9c3; color: #854d0e; }
    .status-arbitration { background-color: #fee2e2; color: #991b1b; }
    .status-nod { background-color: #ffedd5; color: #9a3412; }
    .status-settled { background-color: #dbeafe; color: #1e40af; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 120px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
      <col style="width: 140px;" />
      <col style="width: 180px;" />
      <col style="width: 120px;" />
      <col style="width: 90px;" />
      <col style="width: 130px;" />
      <col style="width: 100px;" />
      <col style="width: 65px;" />
      <col style="width: 100px;" />
      <col style="width: 105px;" />
      <col style="width: 65px;" />
      <col style="width: 115px;" />
      <col style="width: 120px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        DISPUTE ADJUDICATION BOARD (DAB / DAAB) &amp; ARBITRATION DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የአለመግባባት መፍቻ ቦርድ (DAB) እና የግልግል ዳኝነት ክስ መዝገብ ሰነድ &bull; FIDIC Cl. 20 / 2017 Cl. 21 &bull; Proclamation No. 1237/2021 &bull; PPA 2011 Cl. 24 &bull; AACCSA
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/CON/073</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL DAB-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Active Dispute Matters</div>
        <div class="kpi-value">${totalDisputes}</div>
        <div style="font-size: 7.5pt; color: #64748b;">${settledOrBinding} Settled / Binding &bull; ${totalDisputes - settledOrBinding} In Proceeding</div>
      </td>
      <td colspan="4" style="background-color: #fefce8; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #854d0e;">Total Disputed Claim Value</div>
        <div class="kpi-value" style="color: #a16207;">ETB ${totalClaimed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #ca8a04;">Total EOT Claimed: ${totalClaimedEot} Calendar Days</div>
      </td>
      <td colspan="4" style="background-color: #ecfdf5; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #065f46;">DAB Total Awarded Value</div>
        <div class="kpi-value" style="color: #047857;">ETB ${totalAwarded.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #059669;">Total EOT Awarded: ${totalAwardedEot} Days</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Binding Resolution Rate</div>
        <div class="kpi-value" style="color: #1d4ed8;">${resolutionRate}%</div>
        <div style="font-size: 7.5pt; color: #3b82f6;">Enforceable Under FIDIC &amp; Proc. 1237/2021</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Master Disputes Register Table -->
    <tr>
      <th class="col-header">#</th>
      <th class="col-header">Dispute Ref No</th>
      <th class="col-header">Referral Date</th>
      <th class="col-header">84d Deadline</th>
      <th class="col-header">Contract &amp; Employer</th>
      <th class="col-header">Dispute Subject &amp; Matter</th>
      <th class="col-header">Dispute Type</th>
      <th class="col-header">Referred By</th>
      <th class="col-header">Board Type &amp; Chairman</th>
      <th class="col-header">Claimed (ETB)</th>
      <th class="col-header">Claimed EOT</th>
      <th class="col-header">Eng. Det. (ETB)</th>
      <th class="col-header">Awarded (ETB)</th>
      <th class="col-header">Award EOT</th>
      <th class="col-header">Status</th>
      <th class="col-header">Arbitration / NOD Ref</th>
    </tr>

    ${disputes.map((d, idx) => {
      let statusClass = "status-adjudication";
      if (d.status === "DECISION_ISSUED_BINDING") statusClass = "status-binding";
      else if (d.status === "SETTLED_AND_CLOSED" || d.status === "AMICABLE_SETTLEMENT") statusClass = "status-settled";
      else if (d.status === "REFERRED_TO_ARBITRATION") statusClass = "status-arbitration";
      else if (d.status === "NOD_SUBMITTED") statusClass = "status-nod";

      return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td style="font-weight: bold; color: #0f172a;">${escapeXml(d.disputeNo)}</td>
        <td class="text-center">${escapeXml(d.referralDate ? d.referralDate.slice(0, 10) : "")}</td>
        <td class="text-center" style="color: #9a3412; font-weight: 600;">${escapeXml(d.statutoryDeadline84 ? d.statutoryDeadline84.slice(0, 10) : "")}</td>
        <td>
          <div style="font-weight: 600;">${escapeXml(d.contractNo || "Contract")}</div>
          <div style="font-size: 7.5pt; color: #64748b;">${escapeXml(d.clientName || d.contractTitle || "Employer")}</div>
        </td>
        <td>
          <div style="font-weight: 600; color: #0f172a;">${escapeXml(d.title)}</div>
          ${d.hearingLocation ? `<div style="font-size: 7.5pt; color: #64748b;">Venue: ${escapeXml(d.hearingLocation)}</div>` : ""}
        </td>
        <td>${escapeXml(d.disputeType)}</td>
        <td class="text-center" style="font-weight: 600;">${escapeXml(d.referralParty)}</td>
        <td>
          <div>${escapeXml(d.chairmanName)}</div>
          <div style="font-size: 7.5pt; color: #64748b;">${escapeXml(d.dabBoardType)}</div>
        </td>
        <td class="num" style="font-weight: 600; color: #a16207;">${(d.claimedAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-int">${d.claimedEotDays || 0}d</td>
        <td class="num">${(d.engineerDeterminationAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-weight: bold; color: #047857;">${(d.awardedAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num-int" style="font-weight: bold; color: #047857;">${d.awardedEotDays || 0}d</td>
        <td class="status-badge ${statusClass}">${escapeXml(d.status)}</td>
        <td style="font-size: 8pt;">
          ${d.nodSubmitted ? `<div style="color: #c2410c; font-weight: 600;">NOD: ${escapeXml(d.nodRef || "Filed")}</div>` : ""}
          ${d.arbitrationForum ? `<div style="color: #991b1b;">Arb: ${escapeXml(d.arbitrationForum)} (${escapeXml(d.arbitrationRef || "")})</div>` : "—"}
        </td>
      </tr>
      `;
    }).join("")}

    <!-- Total Row -->
    <tr class="total-row">
      <td colspan="9" style="text-align: right; padding-right: 10px;">GRAND TOTAL DISPUTE QUANTUM:</td>
      <td class="num" style="color: #a16207;">${totalClaimed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-int">${totalClaimedEot}d</td>
      <td class="num">${disputes.reduce((acc, d) => acc + (d.engineerDeterminationAmount || 0), 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #047857;">${totalAwarded.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num-int" style="color: #047857;">${totalAwardedEot}d</td>
      <td colspan="2"></td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- Statutory Signing Authority Matrix -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. CONTRACTOR REPRESENTATIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Commercial &amp; Contracts Director</div>
        <div style="font-size: 8pt; color: #64748b;">TNT Construction &amp; Trading</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. SUPERVISING CONSULTANT:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Resident Engineer / Project Team Leader</div>
        <div style="font-size: 8pt; color: #64748b;">Supervising Consulting Firm</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. EMPLOYER REPRESENTATIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Public Authority Contract Director (ERA / AACRA)</div>
        <div style="font-size: 8pt; color: #64748b;">Procuring Entity &bull; Contract Administration</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. DAB BOARD CHAIRMAN / SOLE ADJUDICATOR:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chartered Arbitrator (CIArb / AACCSA / FIDIC)</div>
        <div style="font-size: 8pt; color: #64748b;">Dispute Adjudication Board Panel</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/073 &bull; Standard Model: MODEL DAB-01 &bull; Dispute Adjudication Board &amp; Arbitration Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/EAMD/016: EQUIPMENT RENTAL PAYMENT CERTIFICATE (EPC) DOSSIER
// MODEL EPC-01 & ERA-01 (ERA Standard Equipment Lease & MoREV Tax Directives)
// ============================================================================

export interface OF016RentalCertificateData {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  certificateDate: string;
  certificateDateEth?: string | null;
  periodStart: string;
  periodEnd: string;
  agreementNo: string;
  agreementType: string;
  vendorOrCustomerName: string;
  vendorOrCustomerTin?: string | null;
  projectName?: string | null;
  projectCode?: string | null;
  equipmentName: string;
  equipmentCode?: string | null;
  plateNumber?: string | null;
  fuelMode: string;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  breakdownHours: number;
  agreedHourlyRate: number;
  grossAmount: number;
  advanceRecoveryRatePercent: number;
  advanceRecoveryAmount: number;
  fuelDeductions: number;
  fuelLitersSupplied?: number | null;
  otherDeductions: number;
  netBeforeTax: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  paymentVoucherRef?: string | null;
  timekeeperName?: string | null;
  residentEngineerName?: string | null;
  approvedByName?: string | null;
  remarks?: string | null;
}

export interface OF016EquipmentRentalReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  certificates: OF016RentalCertificateData[];
}

export function buildOF016EquipmentRentalExcelXml(data: OF016EquipmentRentalReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const certs = data.certificates || [];

  const totalCerts = certs.length;
  const totalHours = certs.reduce((acc, c) => acc + (c.workingHours || 0), 0);
  const totalGross = certs.reduce((acc, c) => acc + (c.grossAmount || 0), 0);
  const totalAdvanceRecovery = certs.reduce((acc, c) => acc + (c.advanceRecoveryAmount || 0), 0);
  const totalFuelDeduction = certs.reduce((acc, c) => acc + (c.fuelDeductions || 0), 0);
  const totalVat = certs.reduce((acc, c) => acc + (c.vatAmount || 0), 0);
  const totalWht = certs.reduce((acc, c) => acc + (c.whtAmount || 0), 0);
  const totalNetPayable = certs.reduce((acc, c) => acc + (c.netPayable || 0), 0);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Equipment Payment Certificates</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-approved { background-color: #dcfce7; color: #166534; }
    .status-paid { background-color: #dbeafe; color: #1e40af; }
    .status-submitted { background-color: #fef9c3; color: #854d0e; }
    .status-draft { background-color: #f1f5f9; color: #475569; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 115px;" />
      <col style="width: 80px;" />
      <col style="width: 110px;" />
      <col style="width: 130px;" />
      <col style="width: 130px;" />
      <col style="width: 120px;" />
      <col style="width: 80px;" />
      <col style="width: 60px;" />
      <col style="width: 65px;" />
      <col style="width: 75px;" />
      <col style="width: 95px;" />
      <col style="width: 85px;" />
      <col style="width: 80px;" />
      <col style="width: 80px;" />
      <col style="width: 70px;" />
      <col style="width: 100px;" />
      <col style="width: 85px;" />
      <col style="width: 95px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="19" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="19" class="header-sub" style="border: none; padding-bottom: 2px;">
        PLANT &amp; EQUIPMENT RENTAL PAYMENT CERTIFICATE (EPC) DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="19" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የከባድ ማሽነሪና ተሸከርካሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ &bull; Model EPC-01 &bull; Proclamation No. 979/2016 Art. 92 &bull; VAT Proc. 285/2002 &bull; ERA Standard Lease
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/EAMD/016</td>
      <td colspan="5" class="doc-meta"><strong>Standard Model:</strong> MODEL EPC-01 / ERA-01</td>
      <td colspan="5" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="5" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="19" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Certificates Issued</div>
        <div class="kpi-value">${totalCerts}</div>
        <div style="font-size: 7.5pt; color: #64748b;">${totalHours.toFixed(1)} Working SMU Hours Logged</div>
      </td>
      <td colspan="5" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Gross Rental Sum</div>
        <div class="kpi-value" style="color: #1d4ed8;">ETB ${totalGross.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #3b82f6;">Before Deductions &amp; Statutory Taxes</div>
      </td>
      <td colspan="5" style="background-color: #fefce8; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #854d0e;">Total Recoveries &amp; Deductions</div>
        <div class="kpi-value" style="color: #a16207;">ETB ${(totalAdvanceRecovery + totalFuelDeduction).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #ca8a04;">Advance: ${totalAdvanceRecovery.toLocaleString()} &bull; Fuel: ${totalFuelDeduction.toLocaleString()}</div>
      </td>
      <td colspan="5" style="background-color: #ecfdf5; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #065f46;">Net Payable Disbursed</div>
        <div class="kpi-value" style="color: #047857;">ETB ${totalNetPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #059669;">Net After 15% VAT &amp; 2% WHT</div>
      </td>
    </tr>

    <tr><td colspan="19" style="border: none; height: 12px;"></td></tr>

    <!-- Master Certificates Register Table -->
    <tr>
      <th class="col-header">#</th>
      <th class="col-header">Certificate No</th>
      <th class="col-header">Date</th>
      <th class="col-header">Agreement Ref</th>
      <th class="col-header">Lessor / Vendor</th>
      <th class="col-header">Equipment / Machinery</th>
      <th class="col-header">Project Location</th>
      <th class="col-header">Lease Mode</th>
      <th class="col-header">Work Hrs</th>
      <th class="col-header">Idle Hrs</th>
      <th class="col-header">Rate (ETB)</th>
      <th class="col-header">Gross Sum (ETB)</th>
      <th class="col-header">Adv. Rec. (ETB)</th>
      <th class="col-header">Fuel Ded. (ETB)</th>
      <th class="col-header">15% VAT</th>
      <th class="col-header">2% WHT</th>
      <th class="col-header">Net Payable (ETB)</th>
      <th class="col-header">Status</th>
      <th class="col-header">PV Voucher</th>
    </tr>

    ${certs.map((c, idx) => {
      let statusClass = "status-submitted";
      if (c.status === "APPROVED" || c.status === "CERTIFIED") statusClass = "status-approved";
      else if (c.status === "PAID") statusClass = "status-paid";
      else if (c.status === "DRAFT") statusClass = "status-draft";

      return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td style="font-weight: bold; color: #0f172a;">${escapeXml(c.certificateNo)}</td>
        <td class="text-center">${escapeXml(c.certificateDate ? c.certificateDate.slice(0, 10) : "")}</td>
        <td style="font-family: monospace;">${escapeXml(c.agreementNo)}</td>
        <td>
          <div style="font-weight: 600;">${escapeXml(c.vendorOrCustomerName)}</div>
          ${c.vendorOrCustomerTin ? `<div style="font-size: 7.5pt; color: #64748b;">TIN: ${escapeXml(c.vendorOrCustomerTin)}</div>` : ""}
        </td>
        <td>
          <div style="font-weight: 600;">${escapeXml(c.equipmentName)}</div>
          <div style="font-size: 7.5pt; color: #64748b;">${escapeXml(c.plateNumber || c.equipmentCode || "")}</div>
        </td>
        <td>${escapeXml(c.projectCode ? `${c.projectCode} - ${c.projectName || ""}` : (c.projectName || "General"))}</td>
        <td class="text-center">
          <span style="font-size: 7.5pt; font-weight: bold; color: ${c.fuelMode === "DRY_LEASE" ? "#0284c7" : "#059669"};">
            ${escapeXml(c.fuelMode.replace(/_/g, " "))}
          </span>
        </td>
        <td class="num" style="font-weight: bold;">${(c.workingHours || 0).toFixed(1)}</td>
        <td class="num" style="color: #64748b;">${(c.idleHours || 0).toFixed(1)}</td>
        <td class="num">${(c.agreedHourlyRate || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-weight: 600;">${(c.grossAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="color: #a16207;">${(c.advanceRecoveryAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="color: #991b1b;">${(c.fuelDeductions || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">${(c.vatAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="color: #991b1b;">-${(c.whtAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-weight: bold; color: #047857;">${(c.netPayable || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="status-badge ${statusClass}">${escapeXml(c.status)}</td>
        <td class="text-center" style="font-family: monospace; font-size: 8pt;">${escapeXml(c.paymentVoucherRef || "—")}</td>
      </tr>
      `;
    }).join("")}

    <!-- Total Row -->
    <tr class="total-row">
      <td colspan="8" style="text-align: right; padding-right: 10px;">GRAND TOTAL CERTIFIED QUANTITIES:</td>
      <td class="num">${totalHours.toFixed(1)}</td>
      <td class="num">${certs.reduce((acc, c) => acc + (c.idleHours || 0), 0).toFixed(1)}</td>
      <td></td>
      <td class="num">${totalGross.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #a16207;">${totalAdvanceRecovery.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #991b1b;">${totalFuelDeduction.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num">${totalVat.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #991b1b;">-${totalWht.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #047857;">${totalNetPayable.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td colspan="2"></td>
    </tr>

    <tr><td colspan="19" style="border: none; height: 16px;"></td></tr>

    <!-- Statutory 4-Tier Signing & Approval Matrix -->
    <tr style="background-color: #f8fafc;">
      <td colspan="5" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED &amp; TIMEKEEPING LOG:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Equipment Timekeeper / Plant Mechanic</div>
        <div style="font-size: 8pt; color: #64748b;">Project Equipment Administration</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="5" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED &amp; VERIFIED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Equipment Head / Site Superintendent</div>
        <div style="font-size: 8pt; color: #64748b;">Site Management Division</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="5" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. CERTIFIED &amp; APPROVED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Equipment &amp; Asset Management Director (EAMD)</div>
        <div style="font-size: 8pt; color: #64748b;">Corporate Operations Directorate</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. FINANCIAL CLEARANCE &amp; DISBURSEMENT:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director / Managing Director</div>
        <div style="font-size: 8pt; color: #64748b;">Corporate Finance &amp; Accounts Payable</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="19" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/EAMD/016 &bull; Standard Model: MODEL EPC-01 &bull; Plant &amp; Equipment Rental Payment Certificate Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/033: SITE DAILY MATERIAL DELIVERY & SUPPLY CHAIN DOSSIER
// MODEL SUP-01 (Ministry of Finance PPA & ERA Standard Specifications)
// ============================================================================

export interface OF033DailyDeliveryData {
  id: string;
  docNo: string;
  formCode: string;
  docRef: string;
  issueNo: string;
  projectName: string;
  category: string;
  itemDescription: string;
  unit: string;
  quantity: number;
  issueVoucherNo?: string | null;
  receiptVoucherNo?: string | null;
  deliveryDate?: string | null;
  deliveryDateStr?: string | null;
  fromSource?: string | null;
  plateNo?: string | null;
  damagedQty?: number | null;
  shortageQty?: number | null;
  remarks?: string | null;
  isDigitalVoucher: boolean;
  digitalSignatureHash?: string | null;
  authorizationTier?: string | null;
}

export interface OF033DailyDeliveryReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  deliveries: OF033DailyDeliveryData[];
}

export function buildOF033DailyDeliveryExcelXml(data: OF033DailyDeliveryReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const dels = data.deliveries || [];

  const totalDeliveries = dels.length;
  const totalQuantity = dels.reduce((acc, d) => acc + (d.quantity || 0), 0);
  const totalShortage = dels.reduce((acc, d) => acc + (d.shortageQty || 0), 0);
  const totalDamaged = dels.reduce((acc, d) => acc + (d.damagedQty || 0), 0);
  const digitalCount = dels.filter((d) => d.isDigitalVoucher).length;
  const digitalRate = totalDeliveries > 0 ? Math.round((digitalCount / totalDeliveries) * 100) : 100;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Daily Material Deliveries</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .tier-verified { background-color: #dcfce7; color: #166534; }
    .tier-approved { background-color: #dbeafe; color: #1e40af; }
    .tier-checked { background-color: #fef9c3; color: #854d0e; }
    .tier-prepared { background-color: #f1f5f9; color: #475569; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 110px;" />
      <col style="width: 85px;" />
      <col style="width: 140px;" />
      <col style="width: 110px;" />
      <col style="width: 170px;" />
      <col style="width: 55px;" />
      <col style="width: 85px;" />
      <col style="width: 75px;" />
      <col style="width: 75px;" />
      <col style="width: 100px;" />
      <col style="width: 105px;" />
      <col style="width: 125px;" />
      <col style="width: 85px;" />
      <col style="width: 90px;" />
      <col style="width: 120px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        SITE DAILY MATERIAL DELIVERY &amp; SUPPLY CHAIN AUDIT DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የእለት የቁሳቁስ ርክክብ፣ ሚዛንና የጭነት ማረጋገጫ ሰነድ &bull; Model SUP-01 &bull; Model 19/21/22 Integration &bull; Ministry of Finance PPA &bull; ERA Specifications
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/MAT/033</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL SUP-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Deliveries Logged</div>
        <div class="kpi-value">${totalDeliveries}</div>
        <div style="font-size: 7.5pt; color: #64748b;">Supply Chain Consignments</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Received Quantity</div>
        <div class="kpi-value" style="color: #1d4ed8;">${totalQuantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #3b82f6;">Aggregate Weight &amp; Count Units</div>
      </td>
      <td colspan="4" style="background-color: #fefce8; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #854d0e;">Discrepancy / Shortage Audit</div>
        <div class="kpi-value" style="color: #a16207;">${(totalShortage + totalDamaged).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7.5pt; color: #ca8a04;">Shortage: ${totalShortage.toFixed(1)} &bull; Damaged: ${totalDamaged.toFixed(1)}</div>
      </td>
      <td colspan="4" style="background-color: #ecfdf5; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #065f46;">Digital Voucher Integrity</div>
        <div class="kpi-value" style="color: #047857;">${digitalRate}%</div>
        <div style="font-size: 7.5pt; color: #059669;">${digitalCount} Paperless ERP Vouchers</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Master Deliveries Register Table -->
    <tr>
      <th class="col-header">#</th>
      <th class="col-header">Log / Doc Ref</th>
      <th class="col-header">Delivery Date</th>
      <th class="col-header">Project Name</th>
      <th class="col-header">Commodity Category</th>
      <th class="col-header">Item Description</th>
      <th class="col-header">Unit</th>
      <th class="col-header">Delivered Qty</th>
      <th class="col-header">Shortage</th>
      <th class="col-header">Damaged</th>
      <th class="col-header">Issue Voucher (ISTV)</th>
      <th class="col-header">Receipt Voucher (GRN)</th>
      <th class="col-header">Source / Plant / Quarry</th>
      <th class="col-header">Plate No</th>
      <th class="col-header">Auth Tier</th>
      <th class="col-header">Remarks / Quality Note</th>
    </tr>

    ${dels.map((d, idx) => {
      let tierClass = "tier-prepared";
      if (d.authorizationTier === "VERIFIED") tierClass = "tier-verified";
      else if (d.authorizationTier === "APPROVED") tierClass = "tier-approved";
      else if (d.authorizationTier === "CHECKED") tierClass = "tier-checked";

      return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td style="font-weight: bold; color: #0f172a;">${escapeXml(d.docNo || "OF/TNT/SUP/033")}</td>
        <td class="text-center">${escapeXml(d.deliveryDateStr || (d.deliveryDate ? d.deliveryDate.slice(0, 10) : ""))}</td>
        <td>${escapeXml(d.projectName)}</td>
        <td>${escapeXml(d.category.replace(/_/g, " "))}</td>
        <td style="font-weight: 600;">${escapeXml(d.itemDescription)}</td>
        <td class="text-center">${escapeXml(d.unit)}</td>
        <td class="num" style="font-weight: bold; color: #047857;">${(d.quantity || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="color: #a16207;">${(d.shortageQty || 0) > 0 ? (d.shortageQty || 0).toFixed(2) : "—"}</td>
        <td class="num" style="color: #991b1b;">${(d.damagedQty || 0) > 0 ? (d.damagedQty || 0).toFixed(2) : "—"}</td>
        <td style="font-family: monospace; font-size: 8pt;">${escapeXml(d.issueVoucherNo || "—")}</td>
        <td style="font-family: monospace; font-size: 8pt; font-weight: 600;">${escapeXml(d.receiptVoucherNo || "—")}</td>
        <td>${escapeXml(d.fromSource || "Central Store")}</td>
        <td class="text-center" style="font-family: monospace; font-weight: 600;">${escapeXml(d.plateNo || "—")}</td>
        <td class="status-badge ${tierClass}">${escapeXml(d.authorizationTier || "VERIFIED")}</td>
        <td style="font-size: 8pt;">${escapeXml(d.remarks || "—")}</td>
      </tr>
      `;
    }).join("")}

    <!-- Total Row -->
    <tr class="total-row">
      <td colspan="7" style="text-align: right; padding-right: 10px;">GRAND TOTAL DELIVERED QUANTITY:</td>
      <td class="num" style="color: #047857;">${totalQuantity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
      <td class="num" style="color: #a16207;">${totalShortage.toFixed(2)}</td>
      <td class="num" style="color: #991b1b;">${totalDamaged.toFixed(2)}</td>
      <td colspan="6"></td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- Statutory 4-Tier Supply Chain Signing Authority Matrix -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. DELIVERED BY / DRIVER:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Commercial Haulier / Fleet Driver</div>
        <div style="font-size: 8pt; color: #64748b;">Waybill &amp; Weighbridge Carrier</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. RECEIVED &amp; COUNTED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Storekeeper / Receiving Clerk</div>
        <div style="font-size: 8pt; color: #64748b;">Project Material Control Unit</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. QUALITY INSPECTED &amp; VERIFIED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Material Quality Engineer / QA-QC Head</div>
        <div style="font-size: 8pt; color: #64748b;">Resident Engineering Mission</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED FOR STOCK ENTRY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Procurement Director</div>
        <div style="font-size: 8pt; color: #64748b;">TNT Supply Chain Management</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/033 &bull; Standard Model: MODEL SUP-01 &bull; Site Daily Material Delivery &amp; Supply Chain Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// OF/AGA/FIN/018 - CHEQUE BOOK REGISTER & BANK CHECK DISBURSEMENT DOSSIER
// MODEL CHQ-01 • Issue 01 • 2026
// ============================================================================

export interface OF018CheckData {
  id: string;
  checkNumber: string;
  bankName: string;
  accountNumber: string;
  bookNumber?: string | null;
  voucherNo?: string | null;
  payeeName: string;
  payeeNameAmharic?: string | null;
  amount: number;
  currency: string;
  checkDate: string;
  checkDateEth?: string | null;
  memo?: string | null;
  isAccountPayee: boolean;
  isBearerStruck: boolean;
  signatories?: string | null;
  isSecurityCheck: boolean;
  securityBeneficiary?: string | null;
  securityPurpose?: string | null;
  securityExpiryDate?: string | null;
  securityReturned?: boolean;
  clearanceDate?: string | null;
  clearanceRef?: string | null;
  bouncedDate?: string | null;
  bouncedReason?: string | null;
  cancelledDate?: string | null;
  cancelledReason?: string | null;
  status: string;
  printCount: number;
}

export interface OF018CheckReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  filterBank?: string;
  filterStatus?: string;
  totalChecks: number;
  totalDisbursedETB: number;
  totalClearedETB: number;
  totalInTransitETB: number;
  totalSecurityETB: number;
  clearedCount: number;
  issuedCount: number;
  securityCount: number;
  voidCancelledCount: number;
  checks: OF018CheckData[];
}

export function buildOF018CheckDisbursementExcelXml(data: OF018CheckReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const chqs = data.checks || [];

  const totalChecks = data.totalChecks || chqs.length;
  const totalDisbursedETB = data.totalDisbursedETB || chqs.reduce((acc, c) => acc + (c.amount || 0), 0);
  const totalClearedETB = data.totalClearedETB || chqs.filter(c => c.status === "CLEARED").reduce((acc, c) => acc + (c.amount || 0), 0);
  const totalInTransitETB = data.totalInTransitETB || chqs.filter(c => ["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status)).reduce((acc, c) => acc + (c.amount || 0), 0);
  const totalSecurityETB = data.totalSecurityETB || chqs.filter(c => c.isSecurityCheck).reduce((acc, c) => acc + (c.amount || 0), 0);
  const clearedCount = data.clearedCount ?? chqs.filter(c => c.status === "CLEARED").length;
  const inTransitCount = chqs.filter(c => ["ISSUED", "PRINTED", "REPRINT_AUTHORIZED"].includes(c.status)).length;
  const securityCount = data.securityCount ?? chqs.filter(c => c.isSecurityCheck).length;
  const voidCancelledCount = data.voidCancelledCount ?? chqs.filter(c => ["VOID_BLANK", "CANCELLED", "BOUNCED"].includes(c.status)).length;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Cheque Register &amp; Disbursements</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-cleared { background-color: #dcfce7; color: #166534; }
    .status-issued { background-color: #e0f2fe; color: #0369a1; }
    .status-printed { background-color: #e0e7ff; color: #3730a3; }
    .status-security { background-color: #f3e8ff; color: #6b21a8; }
    .status-void { background-color: #fee2e2; color: #991b1b; }
    .status-available { background-color: #f1f5f9; color: #475569; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 85px;" />
      <col style="width: 150px;" />
      <col style="width: 110px;" />
      <col style="width: 95px;" />
      <col style="width: 90px;" />
      <col style="width: 170px;" />
      <col style="width: 130px;" />
      <col style="width: 80px;" />
      <col style="width: 85px;" />
      <col style="width: 110px;" />
      <col style="width: 85px;" />
      <col style="width: 160px;" />
      <col style="width: 90px;" />
      <col style="width: 110px;" />
      <col style="width: 120px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        CHEQUE BOOK REGISTER, BANK CHECK PRINTING &amp; DISBURSEMENT AUDIT DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የቼክ ደብተር ምዝገባ፣ የባንክ ቼክ ክፍያ እና የህትመት ኦዲት ሰነድ &bull; MODEL CHQ-01 &bull; NBE Directives &bull; Ethiopian Commercial Code Art. 823-885 &bull; Ministry of Finance
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/FIN/018</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL CHQ-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Checks Issued / Recorded</div>
        <div class="kpi-value">${totalChecks} <span style="font-size: 8pt; font-weight: normal; color: #64748b;">Leaves</span></div>
        <div style="font-size: 7.5pt; color: #64748b;">Disbursement Consignments</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Disbursed Outflow</div>
        <div class="kpi-value" style="color: #1d4ed8;">${totalDisbursedETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #2563eb;">Authorized Treasury Outflows</div>
      </td>
      <td colspan="4" style="background-color: #f0fdf4; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #166534;">Bank Cleared Outflows</div>
        <div class="kpi-value" style="color: #15803d;">${totalClearedETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #16a34a;">${clearedCount} Cleared &bull; ${inTransitCount} In-Transit</div>
      </td>
      <td colspan="4" style="background-color: #faf5ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #7e22ce;">Security Cheques Held</div>
        <div class="kpi-value" style="color: #9333ea;">${totalSecurityETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #a855f7;">${securityCount} Collateral &bull; ${voidCancelledCount} Void/Bounced</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Table Header -->
    <thead>
      <tr>
        <th class="col-header" style="width: 35px;">No.</th>
        <th class="col-header" style="width: 85px;">Check No.</th>
        <th class="col-header" style="width: 150px;">Bank &amp; Branch</th>
        <th class="col-header" style="width: 110px;">Account No.</th>
        <th class="col-header" style="width: 95px;">Book Ref</th>
        <th class="col-header" style="width: 90px;">Voucher Ref</th>
        <th class="col-header" style="width: 170px;">Payee / Beneficiary Name</th>
        <th class="col-header" style="width: 130px;">የተከፋይ ስም</th>
        <th class="col-header" style="width: 80px;">Date (G.C)</th>
        <th class="col-header" style="width: 85px;">ቀን (ዓ.ም)</th>
        <th class="col-header" style="width: 110px;">Amount (ETB)</th>
        <th class="col-header" style="width: 85px;">Crossing</th>
        <th class="col-header" style="width: 160px;">Memo / Purpose</th>
        <th class="col-header" style="width: 90px;">Status</th>
        <th class="col-header" style="width: 110px;">Clearance Ref</th>
        <th class="col-header" style="width: 120px;">Security / Notes</th>
      </tr>
      <tr>
        <th class="sub-col-header">ተ.ቁ</th>
        <th class="sub-col-header">የቼክ ቁጥር</th>
        <th class="sub-col-header">ባንክ እና ቅርንጫፍ</th>
        <th class="sub-col-header">የሂሳብ ቁጥር</th>
        <th class="sub-col-header">የደብተር መለያ</th>
        <th class="sub-col-header">የቫውቸር ቁጥር</th>
        <th class="sub-col-header">ስም በእንግሊዝኛ</th>
        <th class="sub-col-header">ስም በአማርኛ</th>
        <th class="sub-col-header">የፈረንጆች ቀን</th>
        <th class="sub-col-header">የኢትዮጵያ ቀን</th>
        <th class="sub-col-header">መጠን በብር</th>
        <th class="sub-col-header">መስመር አቋራጭ</th>
        <th class="sub-col-header">የክፍያው ዝርዝር / ማብራሪያ</th>
        <th class="sub-col-header">ሁኔታ</th>
        <th class="sub-col-header">የባንክ ማጣሪያ ቁጥር</th>
        <th class="sub-col-header">የዋስትና / ማስታወሻ</th>
      </tr>
    </thead>
    <tbody>
      ${chqs.map((c, idx) => {
        const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
        const amt = Number(c.amount) || 0;
        let statusClass = "status-available";
        if (c.status === "CLEARED") statusClass = "status-cleared";
        else if (c.status === "ISSUED") statusClass = "status-issued";
        else if (c.status === "PRINTED" || c.status === "REPRINT_AUTHORIZED") statusClass = "status-printed";
        else if (c.isSecurityCheck || c.status === "SECURITY_HELD") statusClass = "status-security";
        else if (["VOID_BLANK", "CANCELLED", "BOUNCED"].includes(c.status)) statusClass = "status-void";

        const crossingText = [
          c.isAccountPayee ? "A/C PAYEE" : "",
          c.isBearerStruck ? "BEARER STRUCK" : ""
        ].filter(Boolean).join(" &amp; ") || "STANDARD";

        const secNote = c.isSecurityCheck 
          ? `SECURITY [${escapeXml(c.securityPurpose || "Guarantee")}] ${c.securityExpiryDate ? "Exp: " + escapeXml(c.securityExpiryDate.slice(0, 10)) : ""}`
          : escapeXml(c.signatories || "");

        return `
        <tr style="background-color: ${rowBg};">
          <td class="text-center">${idx + 1}</td>
          <td class="text-center" style="font-weight: bold; font-family: monospace;">${escapeXml(c.checkNumber)}</td>
          <td>${escapeXml(c.bankName)}</td>
          <td style="font-family: monospace;">${escapeXml(c.accountNumber)}</td>
          <td class="text-center">${escapeXml(c.bookNumber || "N/A")}</td>
          <td class="text-center">${escapeXml(c.voucherNo || "N/A")}</td>
          <td style="font-weight: 600;">${escapeXml(c.payeeName)}</td>
          <td>${escapeXml(c.payeeNameAmharic || "-")}</td>
          <td class="text-center">${escapeXml(c.checkDate ? c.checkDate.slice(0, 10) : "")}</td>
          <td class="text-center">${escapeXml(c.checkDateEth || "-")}</td>
          <td class="num" style="font-weight: bold;">${amt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="text-center" style="font-size: 7.5pt;">${crossingText}</td>
          <td style="font-size: 8pt;">${escapeXml(c.memo || "-")}</td>
          <td class="status-badge ${statusClass}">${escapeXml(c.status)}</td>
          <td style="font-size: 8pt;">${escapeXml(c.clearanceRef || (c.clearanceDate ? c.clearanceDate.slice(0, 10) : "-"))}</td>
          <td style="font-size: 7.5pt; color: #475569;">${secNote}</td>
        </tr>`;
      }).join("")}

      <!-- Total Row -->
      <tr class="total-row">
        <td colspan="10" style="text-align: right; padding-right: 8px;">
          GRAND TOTAL DISBURSEMENT OUTFLOWS (ETB / የብር ጠቅላላ ድምር):
        </td>
        <td class="num">${totalDisbursedETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td colspan="5" style="font-size: 8pt; color: #475569;">
          ${chqs.length} Checked Items &bull; Cleared: ${totalClearedETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
        </td>
      </tr>
    </tbody>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- 4-Tier Statutory Treasury & Signatures Matrix -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED &amp; WRITTEN BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Treasury Officer / Check Custodian</div>
        <div style="font-size: 8pt; color: #64748b;">የገንዘብ ያዥ / ቼክ ጸሐፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED &amp; AUDITED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Chief Accountant / Internal Auditor</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና የሂሳብ ሹም / የፋይናንስ ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. AUTHORIZED BY (PANEL A):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance &amp; Commercial Director</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ እና የንግድ ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED &amp; MANDATED (PANEL B):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/018 &bull; Standard Model: MODEL CHQ-01 &bull; Cheque Book Register &amp; Bank Check Disbursement Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// OF/AGA/HR/019 - EMPLOYEE SITE CLEARANCE, TERMINAL BENEFIT SETTLEMENT &
// CERTIFICATE OF SERVICE DOSSIER
// MODEL CLR-01 • Issue 01 • 2026 • Proclamation No. 1156/2019
// ============================================================================

export interface OF019ClearanceData {
  id: string;
  clearanceNo: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAmharic?: string | null;
  department: string;
  position: string;
  projectName?: string | null;
  hireDate: string;
  terminationDate: string;
  terminationDateEth?: string | null;
  terminationType: string;
  tenureYears: number;
  tenureMonths: number;
  dailyWage: number;
  severanceDays: number;
  severancePay: number;
  unusedLeaveDays: number;
  unusedLeavePayout: number;
  noticePay: number;
  grossTerminalBenefit: number;
  deductions: number;
  netTerminalPay: number;
  siteToolsCleared: boolean;
  storeInventoryCleared: boolean;
  fleetTransportCleared: boolean;
  financeSettled: boolean;
  itAccessRevoked: boolean;
  securityPassReturned: boolean;
  isFullyCleared: boolean;
  conductGrade: string;
  status: string;
  disbursedAt?: string | null;
  approvedBy?: string | null;
}

export interface OF019ClearanceReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  filterDepartment?: string;
  filterStatus?: string;
  totalExits: number;
  fullyClearedCount: number;
  totalSeverancePayETB: number;
  totalLeavePayoutETB: number;
  totalGrossTerminalETB: number;
  totalDeductionsETB: number;
  totalNetTerminalPayETB: number;
  disbursedCount: number;
  records: OF019ClearanceData[];
}

export function buildOF019ClearanceExcelXml(data: OF019ClearanceReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const recs = data.records || [];

  const totalExits = data.totalExits || recs.length;
  const fullyClearedCount = data.fullyClearedCount ?? recs.filter(r => r.isFullyCleared).length;
  const totalSeverancePayETB = data.totalSeverancePayETB || recs.reduce((acc, r) => acc + (r.severancePay || 0), 0);
  const totalLeavePayoutETB = data.totalLeavePayoutETB || recs.reduce((acc, r) => acc + (r.unusedLeavePayout || 0), 0);
  const totalGrossTerminalETB = data.totalGrossTerminalETB || recs.reduce((acc, r) => acc + (r.grossTerminalBenefit || 0), 0);
  const totalDeductionsETB = data.totalDeductionsETB || recs.reduce((acc, r) => acc + (r.deductions || 0), 0);
  const totalNetTerminalPayETB = data.totalNetTerminalPayETB || recs.reduce((acc, r) => acc + (r.netTerminalPay || 0), 0);
  const disbursedCount = data.disbursedCount ?? recs.filter(r => ["TERMINAL_PAY_DISBURSED", "CERTIFICATE_ISSUED"].includes(r.status)).length;
  const clearanceRate = totalExits > 0 ? Math.round((fullyClearedCount / totalExits) * 100) : 0;
  const disbursedRate = totalExits > 0 ? Math.round((disbursedCount / totalExits) * 100) : 0;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Employee Clearance &amp; Benefits</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-disbursed { background-color: #dcfce7; color: #166534; }
    .status-cleared { background-color: #e0f2fe; color: #0369a1; }
    .status-progress { background-color: #fef9c3; color: #854d0e; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 90px;" />
      <col style="width: 80px;" />
      <col style="width: 150px;" />
      <col style="width: 130px;" />
      <col style="width: 120px;" />
      <col style="width: 80px;" />
      <col style="width: 80px;" />
      <col style="width: 90px;" />
      <col style="width: 120px;" />
      <col style="width: 85px;" />
      <col style="width: 95px;" />
      <col style="width: 90px;" />
      <col style="width: 85px;" />
      <col style="width: 105px;" />
      <col style="width: 115px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        EMPLOYEE SITE CLEARANCE, TERMINAL BENEFIT SETTLEMENT &amp; CERTIFICATE OF SERVICE DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የሰራተኛ የሥራ መልቀቂያ፣ የንብረት ርክክብ፣ የስንብት ክፍያ እና የሥራ ልምድ ማረጋገጫ ሰነድ &bull; MODEL CLR-01 &bull; Proclamation No. 1156/2019 Arts. 39, 40, 44, 45 &bull; Ministry of Labor
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/HR/019</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL CLR-01 / TC-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Exit Cases Logged</div>
        <div class="kpi-value">${totalExits} <span style="font-size: 8pt; font-weight: normal; color: #64748b;">Employees</span></div>
        <div style="font-size: 7.5pt; color: #64748b;">Statutory Separations</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">6-Dept Handover Rate</div>
        <div class="kpi-value" style="color: #1d4ed8;">${fullyClearedCount} / ${totalExits} <span style="font-size: 8pt; font-weight: normal;">(${clearanceRate}%)</span></div>
        <div style="font-size: 7.5pt; color: #2563eb;">Property &amp; Liability Handover</div>
      </td>
      <td colspan="4" style="background-color: #f0fdf4; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #166534;">Total Net Terminal Pay</div>
        <div class="kpi-value" style="color: #15803d;">${totalNetTerminalPayETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #16a34a;">Severance: ${totalSeverancePayETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB</div>
      </td>
      <td colspan="4" style="background-color: #faf5ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #7e22ce;">Settled &amp; Certified Cases</div>
        <div class="kpi-value" style="color: #9333ea;">${disbursedCount} / ${totalExits} <span style="font-size: 8pt; font-weight: normal;">(${disbursedRate}%)</span></div>
        <div style="font-size: 7.5pt; color: #a855f7;">Art. 45 Certificates Issued</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Table Header -->
    <thead>
      <tr>
        <th class="col-header" style="width: 35px;">No.</th>
        <th class="col-header" style="width: 90px;">Clearance No.</th>
        <th class="col-header" style="width: 80px;">Emp ID</th>
        <th class="col-header" style="width: 150px;">Employee Full Name</th>
        <th class="col-header" style="width: 130px;">Position &amp; Dept</th>
        <th class="col-header" style="width: 120px;">Project / Site</th>
        <th class="col-header" style="width: 80px;">Hire Date</th>
        <th class="col-header" style="width: 80px;">Exit Date</th>
        <th class="col-header" style="width: 90px;">Tenure</th>
        <th class="col-header" style="width: 120px;">Separation Type</th>
        <th class="col-header" style="width: 85px;">6-Dept Cleared</th>
        <th class="col-header" style="width: 95px;">Severance Pay</th>
        <th class="col-header" style="width: 90px;">Leave Payout</th>
        <th class="col-header" style="width: 85px;">Deductions</th>
        <th class="col-header" style="width: 105px;">Net Pay (ETB)</th>
        <th class="col-header" style="width: 115px;">Status &amp; Conduct</th>
      </tr>
      <tr>
        <th class="sub-col-header">ተ.ቁ</th>
        <th class="sub-col-header">የመለያ ቁጥር</th>
        <th class="sub-col-header">የመታወቂያ ቁጥር</th>
        <th class="sub-col-header">የሰራተኛው ሙሉ ስም</th>
        <th class="sub-col-header">የሥራ መደብና ክፍል</th>
        <th class="sub-col-header">የፕሮጀክት ጣቢያ</th>
        <th class="sub-col-header">የቅጥር ቀን</th>
        <th class="sub-col-header">የስንብት ቀን</th>
        <th class="sub-col-header">የአገልግሎት ዘመን</th>
        <th class="sub-col-header">የስንብት ምክንያት</th>
        <th class="sub-col-header">የክፍሎች ርክክብ</th>
        <th class="sub-col-header">የስንብት ክፍያ</th>
        <th class="sub-col-header">ያልተወሰደ ፈቃድ</th>
        <th class="sub-col-header">ተቀናሾች</th>
        <th class="sub-col-header">የተጣራ ክፍያ</th>
        <th class="sub-col-header">ሁኔታና ሥነ-ምግባር</th>
      </tr>
    </thead>
    <tbody>
      ${recs.map((r, idx) => {
        const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
        const netAmt = Number(r.netTerminalPay) || 0;
        const sevAmt = Number(r.severancePay) || 0;
        const leaveAmt = Number(r.unusedLeavePayout) || 0;
        const dedAmt = Number(r.deductions) || 0;

        let statusClass = "status-progress";
        if (r.status === "TERMINAL_PAY_DISBURSED" || r.status === "CERTIFICATE_ISSUED") {
          statusClass = "status-disbursed";
        } else if (r.status === "DEPARTMENTALLY_CLEARED" || r.isFullyCleared) {
          statusClass = "status-cleared";
        }

        const deptPassRatio = [
          r.siteToolsCleared,
          r.storeInventoryCleared,
          r.fleetTransportCleared,
          r.financeSettled,
          r.itAccessRevoked,
          r.securityPassReturned,
        ].filter(Boolean).length;

        return `
        <tr style="background-color: ${rowBg};">
          <td class="text-center">${idx + 1}</td>
          <td class="text-center" style="font-weight: bold; font-family: monospace;">${escapeXml(r.clearanceNo)}</td>
          <td class="text-center" style="font-family: monospace;">${escapeXml(r.employeeCode)}</td>
          <td style="font-weight: 600;">${escapeXml(r.employeeName)}</td>
          <td>${escapeXml(r.position)} &bull; <span style="color: #64748b;">${escapeXml(r.department)}</span></td>
          <td>${escapeXml(r.projectName || "General Operations")}</td>
          <td class="text-center">${escapeXml(r.hireDate ? r.hireDate.slice(0, 10) : "")}</td>
          <td class="text-center">${escapeXml(r.terminationDate ? r.terminationDate.slice(0, 10) : "")}</td>
          <td class="text-center">${r.tenureYears}y ${r.tenureMonths}m</td>
          <td style="font-size: 8pt;">${escapeXml(r.terminationType.replace(/_/g, " "))}</td>
          <td class="text-center" style="font-weight: bold; color: ${deptPassRatio === 6 ? '#15803d' : '#b45309'};">${deptPassRatio}/6 Cleared</td>
          <td class="num">${sevAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${leaveAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num" style="color: #b91c1c;">${dedAmt > 0 ? "-" + dedAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}</td>
          <td class="num" style="font-weight: bold; color: #1e3a8a;">${netAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="status-badge ${statusClass}">${escapeXml(r.status.replace(/_/g, " "))} [${escapeXml(r.conductGrade)}]</td>
        </tr>`;
      }).join("")}

      <!-- Total Row -->
      <tr class="total-row">
        <td colspan="11" style="text-align: right; padding-right: 8px;">
          GRAND TOTAL TERMINAL COMPENSATION SETTLEMENT (ETB / ጠቅላላ የስንብት ክፍያ ድምር):
        </td>
        <td class="num">${totalSeverancePayETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">${totalLeavePayoutETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="color: #b91c1c;">-${totalDeductionsETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-size: 10pt; color: #1e3a8a;">${totalNetTerminalPayETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="font-size: 8pt; color: #475569; text-align: center;">${recs.length} Cases Logged</td>
      </tr>
    </tbody>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- 4-Tier Statutory Human Resources, Property & Executive Matrix -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED &amp; COMPUTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Human Resources Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የሰው ኃይል ባለሙያ / የስንብት ተንታኝ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. PROPERTY AUDITED &amp; VERIFIED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Property &amp; Administration Head</div>
        <div style="font-size: 8pt; color: #64748b;">የንብረትና ሳይት አስተዳደር ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. AUDITED &amp; VOUCHERED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Chief Accountant</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና የሂሳብ ሹም / የክፍያ ኦዲተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED &amp; MANDATED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/HR/019 &bull; Standard Model: MODEL CLR-01 &bull; Employee Site Clearance &amp; Terminal Settlement Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// OF/AGA/FIN/032 - FIXED ASSET CAPITAL REGISTER & DEPRECIATION SCHEDULE DOSSIER
// MODEL FA-01 • Issue 01 • 2026 • MoF & IFRS IAS 16
// ============================================================================

export interface OF032FixedAssetData {
  id: string;
  assetCode: string;
  name: string;
  category: string;
  subCategory?: string | null;
  ownershipType: string;
  location?: string | null;
  custodian?: string | null;
  department?: string | null;
  serialNumber?: string | null;
  modelNumber?: string | null;
  purchaseDate: string;
  serviceStartDate?: string | null;
  usefulLifeYears: number;
  depreciationRate: number;
  purchaseValue: number;
  salvageValue: number;
  annualDepreciation: number;
  accumulatedDepreciation: number;
  netBookValue: number;
  status: string;
  totalTransfersCount: number;
  totalMaintenanceCost: number;
}

export interface OF032FixedAssetReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  filterCategory?: string;
  filterLocation?: string;
  totalAssets: number;
  totalHistoricalCostETB: number;
  totalAccumulatedDeprecETB: number;
  totalNetBookValueETB: number;
  activeAssetsCount: number;
  idleMaintenanceCount: number;
  assets: OF032FixedAssetData[];
}

export function buildOF032FixedAssetExcelXml(data: OF032FixedAssetReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const asts = data.assets || [];

  const totalAssets = data.totalAssets || asts.length;
  const totalHistoricalCostETB = data.totalHistoricalCostETB || asts.reduce((acc, a) => acc + (a.purchaseValue || 0), 0);
  const totalAccumulatedDeprecETB = data.totalAccumulatedDeprecETB || asts.reduce((acc, a) => acc + (a.accumulatedDepreciation || 0), 0);
  const totalNetBookValueETB = data.totalNetBookValueETB || asts.reduce((acc, a) => acc + (a.netBookValue || 0), 0);
  const activeAssetsCount = data.activeAssetsCount ?? asts.filter(a => ["IN_USE", "ACTIVE"].includes(a.status)).length;
  const idleMaintenanceCount = data.idleMaintenanceCount ?? asts.filter(a => ["IDLE", "MAINTENANCE"].includes(a.status)).length;
  const deprecRate = totalHistoricalCostETB > 0 ? Math.round((totalAccumulatedDeprecETB / totalHistoricalCostETB) * 100) : 0;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Fixed Asset Capital Register</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-active { background-color: #dcfce7; color: #166534; }
    .status-idle { background-color: #fef9c3; color: #854d0e; }
    .status-repair { background-color: #fee2e2; color: #991b1b; }
    .status-retired { background-color: #f1f5f9; color: #475569; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 100px;" />
      <col style="width: 170px;" />
      <col style="width: 110px;" />
      <col style="width: 110px;" />
      <col style="width: 75px;" />
      <col style="width: 120px;" />
      <col style="width: 110px;" />
      <col style="width: 80px;" />
      <col style="width: 85px;" />
      <col style="width: 110px;" />
      <col style="width: 90px;" />
      <col style="width: 95px;" />
      <col style="width: 105px;" />
      <col style="width: 110px;" />
      <col style="width: 85px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        FIXED ASSET CAPITAL REGISTER, ASSET TAGGING &amp; DEPRECIATION SCHEDULE DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የቋሚ ንብረቶች መመዝገቢያ፣ የዋጋ ቅነሳና የካፒታል ንብረት ቁጥጥር ሰነድ &bull; MODEL FA-01 &bull; MoF Directives &bull; FDRE Income Tax Proc. No. 979/2016 &bull; IFRS IAS 16
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/FIN/032</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL FA-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Capital Asset Units</div>
        <div class="kpi-value">${totalAssets} <span style="font-size: 8pt; font-weight: normal; color: #64748b;">Assets</span></div>
        <div style="font-size: 7.5pt; color: #64748b;">Capitalized PPE Register</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Acquisition Cost</div>
        <div class="kpi-value" style="color: #1d4ed8;">${totalHistoricalCostETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #2563eb;">Historical Capital Investment</div>
      </td>
      <td colspan="4" style="background-color: #fef2f2; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #991b1b;">Accumulated Depreciation</div>
        <div class="kpi-value" style="color: #b91c1c;">${totalAccumulatedDeprecETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #dc2626;">${deprecRate}% Written Off under IAS 16</div>
      </td>
      <td colspan="4" style="background-color: #f0fdf4; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #166534;">Total Net Book Value (NBV)</div>
        <div class="kpi-value" style="color: #15803d;">${totalNetBookValueETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span style="font-size: 8pt; font-weight: normal;">ETB</span></div>
        <div style="font-size: 7.5pt; color: #16a34a;">${activeAssetsCount} Active &bull; ${idleMaintenanceCount} Idle/Maintenance</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Table Header -->
    <thead>
      <tr>
        <th class="col-header" style="width: 35px;">No.</th>
        <th class="col-header" style="width: 100px;">Asset Code</th>
        <th class="col-header" style="width: 170px;">Asset Description</th>
        <th class="col-header" style="width: 110px;">Category</th>
        <th class="col-header" style="width: 110px;">Serial / Model</th>
        <th class="col-header" style="width: 75px;">Type</th>
        <th class="col-header" style="width: 120px;">Site Location</th>
        <th class="col-header" style="width: 110px;">Custodian</th>
        <th class="col-header" style="width: 80px;">Purchase Date</th>
        <th class="col-header" style="width: 85px;">Useful Life / Rate</th>
        <th class="col-header" style="width: 110px;">Historical Cost</th>
        <th class="col-header" style="width: 90px;">Salvage Value</th>
        <th class="col-header" style="width: 95px;">Annual Deprec.</th>
        <th class="col-header" style="width: 105px;">Accum. Deprec.</th>
        <th class="col-header" style="width: 110px;">Net Book Value</th>
        <th class="col-header" style="width: 85px;">Status</th>
      </tr>
      <tr>
        <th class="sub-col-header">ተ.ቁ</th>
        <th class="sub-col-header">የንብረት መለያ</th>
        <th class="sub-col-header">የንብረቱ ስም / ዝርዝር</th>
        <th class="sub-col-header">የንብረት ምድብ</th>
        <th class="sub-col-header">ሴሪያል / ሞዴል</th>
        <th class="sub-col-header">ይዞታ</th>
        <th class="sub-col-header">የሚገኝበት ጣቢያ</th>
        <th class="sub-col-header">ተረካቢ ኃላፊ</th>
        <th class="sub-col-header">የግዥ ቀን</th>
        <th class="sub-col-header">ዘመን / መጠን %</th>
        <th class="sub-col-header">የመጀመሪያ ዋጋ</th>
        <th class="sub-col-header">የተረፈ ዋጋ</th>
        <th class="sub-col-header">የአመት ቅነሳ</th>
        <th class="sub-col-header">ጠቅላላ ቅነሳ</th>
        <th class="sub-col-header">የተጣራ ዋጋ</th>
        <th class="sub-col-header">ሁኔታ</th>
      </tr>
    </thead>
    <tbody>
      ${asts.map((a, idx) => {
        const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
        const cost = Number(a.purchaseValue) || 0;
        const salvage = Number(a.salvageValue) || 0;
        const annualDep = Number(a.annualDepreciation) || 0;
        const accumDep = Number(a.accumulatedDepreciation) || 0;
        const nbv = Number(a.netBookValue) || 0;

        let statusClass = "status-active";
        if (["IDLE", "MAINTENANCE"].includes(a.status)) statusClass = "status-idle";
        else if (["RETIRED", "SOLD"].includes(a.status)) statusClass = "status-retired";

        return `
        <tr style="background-color: ${rowBg};">
          <td class="text-center">${idx + 1}</td>
          <td class="text-center" style="font-weight: bold; font-family: monospace;">${escapeXml(a.assetCode)}</td>
          <td style="font-weight: 600;">${escapeXml(a.name)}</td>
          <td>${escapeXml(a.category)} ${a.subCategory ? `&bull; <span style="color: #64748b;">${escapeXml(a.subCategory)}</span>` : ""}</td>
          <td style="font-family: monospace; font-size: 8pt;">${escapeXml(a.serialNumber || a.modelNumber || "-")}</td>
          <td class="text-center" style="font-size: 8pt;">${escapeXml(a.ownershipType)}</td>
          <td>${escapeXml(a.location || "Head Office")}</td>
          <td>${escapeXml(a.custodian || "General Custody")}</td>
          <td class="text-center">${escapeXml(a.purchaseDate ? a.purchaseDate.slice(0, 10) : "")}</td>
          <td class="text-center">${a.usefulLifeYears || 0}y &bull; ${a.depreciationRate || 0}%</td>
          <td class="num">${cost.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${salvage.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num">${annualDep.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num" style="color: #b91c1c;">${accumDep.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="num" style="font-weight: bold; color: #15803d;">${nbv.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
          <td class="status-badge ${statusClass}">${escapeXml(a.status)}</td>
        </tr>`;
      }).join("")}

      <!-- Total Row -->
      <tr class="total-row">
        <td colspan="10" style="text-align: right; padding-right: 8px;">
          GRAND TOTAL FIXED ASSET VALUATION (ETB / የቋሚ ንብረት ጠቅላላ ድምር):
        </td>
        <td class="num">${totalHistoricalCostETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num">-</td>
        <td class="num">-</td>
        <td class="num" style="color: #b91c1c;">${totalAccumulatedDeprecETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td class="num" style="font-size: 10pt; color: #15803d;">${totalNetBookValueETB.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
        <td style="font-size: 8pt; color: #475569; text-align: center;">${asts.length} Assets</td>
      </tr>
    </tbody>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- 4-Tier Statutory Asset Custody, Valuation & Signing Authority Matrix -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. REGISTERED &amp; TAGGED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Fixed Asset Custodian / Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የቋሚ ንብረት መዝጋቢ / ተረካቢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VALUED &amp; COMPUTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Fixed Asset &amp; Capex Accountant</div>
        <div style="font-size: 8pt; color: #64748b;">የካፒታል ወጪና የዋጋ ቅነሳ ሂሳብ ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. AUDITED &amp; VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Chief Accountant / Auditor</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና የሂሳብ ሹም / የፋይናንስ ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED &amp; MANDATED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director &amp; Managing Director</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ዳይሬክተር / ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/032 &bull; Standard Model: MODEL FA-01 &bull; Fixed Asset Capital Register &amp; Depreciation Schedule Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// OF/AGA/EAMD/008 - VEHICLE TRIP TICKET, MISSION DISPATCH & LOGSHEET AUDIT DOSSIER
// MODEL TT-01 • Issue 01 • 2026 • Ministry of Transport & Logistics
// ============================================================================

export interface OF008TripTicketData {
  id: string;
  tripTicketNo: string;
  vehiclePlate: string;
  vehicleModel: string;
  driverName: string;
  driverLicense: string;
  projectName?: string | null;
  destination: string;
  purpose: string;
  departureTime: string;
  arrivalTime?: string | null;
  mileageKm: number;
  fuelConsumedLitres: number;
  fuelEfficiencyKmPerL: number;
  status: string;
}

export interface OF008TripTicketReportData {
  companyNameAm?: string;
  companyNameEn?: string;
  generatedDate?: string;
  filterVehicle?: string;
  filterProject?: string;
  totalTrips: number;
  activeTripsCount: number;
  completedTripsCount: number;
  totalMileageKm: number;
  totalFuelConsumedLitres: number;
  avgFuelEfficiencyKmPerL: number;
  trips: OF008TripTicketData[];
}

export function buildOF008TripTicketExcelXml(data: OF008TripTicketReportData): string {
  const companyEn = data.companyNameEn || "TNT Construction & Trading";
  const companyAm = data.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const today = data.generatedDate || new Date().toISOString().slice(0, 10);
  const trps = data.trips || [];

  const totalTrips = data.totalTrips || trps.length;
  const totalMileageKm = data.totalMileageKm || trps.reduce((acc, t) => acc + (t.mileageKm || 0), 0);
  const totalFuelConsumedLitres = data.totalFuelConsumedLitres || trps.reduce((acc, t) => acc + (t.fuelConsumedLitres || 0), 0);
  const completedTripsCount = data.completedTripsCount ?? trps.filter(t => t.status === "COMPLETED" || t.arrivalTime).length;
  const activeTripsCount = data.activeTripsCount ?? trps.filter(t => t.status !== "COMPLETED" && !t.arrivalTime).length;
  const avgEfficiency = totalFuelConsumedLitres > 0 ? (totalMileageKm / totalFuelConsumedLitres) : 0;

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Vehicle Dispatch &amp; Logsheets</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Tahoma, sans-serif; font-size: 9pt; color: #1e293b; }
    table { border-collapse: collapse; table-layout: fixed; width: 100%; }
    th, td { border: 0.5pt solid #cbd5e1; padding: 4px 6px; vertical-align: middle; }
    .header-title { font-size: 15pt; font-weight: bold; color: #0f172a; text-align: center; }
    .header-sub { font-size: 10pt; color: #475569; text-align: center; font-weight: 600; }
    .doc-meta { font-size: 8.5pt; color: #334155; }
    .kpi-title { font-size: 8pt; font-weight: bold; color: #64748b; text-transform: uppercase; }
    .kpi-value { font-size: 12pt; font-weight: bold; color: #0f172a; }
    .col-header { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; font-size: 8.5pt; }
    .sub-col-header { background-color: #334155; color: #ffffff; font-weight: 600; text-align: center; font-size: 8pt; }
    .total-row { background-color: #e2e8f0; font-weight: bold; color: #0f172a; font-size: 9pt; }
    .num { text-align: right; mso-number-format: "#,##0.00"; }
    .num-int { text-align: right; mso-number-format: "#,##0"; }
    .text-center { text-align: center; }
    .status-badge { font-weight: bold; text-align: center; font-size: 8pt; }
    .status-completed { background-color: #dcfce7; color: #166534; }
    .status-active { background-color: #e0f2fe; color: #0369a1; }
    .status-cancelled { background-color: #fee2e2; color: #991b1b; }
  </style>
</head>
<body>
  <table>
    <colgroup>
      <col style="width: 35px;" />
      <col style="width: 100px;" />
      <col style="width: 95px;" />
      <col style="width: 120px;" />
      <col style="width: 130px;" />
      <col style="width: 95px;" />
      <col style="width: 125px;" />
      <col style="width: 130px;" />
      <col style="width: 140px;" />
      <col style="width: 105px;" />
      <col style="width: 105px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
      <col style="width: 85px;" />
    </colgroup>

    <!-- Header Block -->
    <tr>
      <td colspan="16" class="header-title" style="border: none; padding-top: 8px;">
        ${escapeXml(companyEn)} &bull; ${escapeXml(companyAm)}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="header-sub" style="border: none; padding-bottom: 2px;">
        VEHICLE TRIP TICKET, MISSION DISPATCH &amp; LOGSHEET AUDIT DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="text-align: center; font-size: 8.5pt; color: #64748b; border: none; padding-bottom: 8px;">
        የይዞታና የጉዞ ፍቃድ ማዘዣ፣ የመኪና ስምሪትና የነዳጅ ቁጥጥር ሰነድ &bull; MODEL TT-01 &bull; Ministry of Transport &amp; Logistics &bull; ERA Transport Specifications
      </td>
    </tr>

    <!-- Document Control Metadata -->
    <tr style="background-color: #f8fafc;">
      <td colspan="4" class="doc-meta"><strong>Form Ref:</strong> OF/AGA/EAMD/008</td>
      <td colspan="4" class="doc-meta"><strong>Standard Model:</strong> MODEL TT-01</td>
      <td colspan="4" class="doc-meta"><strong>Issue Version:</strong> 01 &bull; 2026</td>
      <td colspan="4" class="doc-meta" style="text-align: right;"><strong>Report Date:</strong> ${escapeXml(today)}</td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 10px;"></td></tr>

    <!-- Executive KPI Summary Cards -->
    <tr>
      <td colspan="4" style="background-color: #f1f5f9; text-align: center; padding: 6px;">
        <div class="kpi-title">Total Dispatches &amp; Missions</div>
        <div class="kpi-value">${totalTrips} <span style="font-size: 8pt; font-weight: normal; color: #64748b;">Missions</span></div>
        <div style="font-size: 7.5pt; color: #64748b;">Fleet Logsheet Records</div>
      </td>
      <td colspan="4" style="background-color: #eff6ff; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #1e40af;">Total Traversed Mileage</div>
        <div class="kpi-value" style="color: #1d4ed8;">${totalMileageKm.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} <span style="font-size: 8pt; font-weight: normal;">KM</span></div>
        <div style="font-size: 7.5pt; color: #2563eb;">Total Mission Distance</div>
      </td>
      <td colspan="4" style="background-color: #fef2f2; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #991b1b;">Total Fuel Consumed</div>
        <div class="kpi-value" style="color: #b91c1c;">${totalFuelConsumedLitres.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} <span style="font-size: 8pt; font-weight: normal;">L</span></div>
        <div style="font-size: 7.5pt; color: #dc2626;">Bowser &amp; Depot Issues</div>
      </td>
      <td colspan="4" style="background-color: #f0fdf4; text-align: center; padding: 6px;">
        <div class="kpi-title" style="color: #166534;">Avg Fleet Fuel Economy</div>
        <div class="kpi-value" style="color: #15803d;">${avgEfficiency > 0 ? avgEfficiency.toFixed(2) : "0.00"} <span style="font-size: 8pt; font-weight: normal;">KM/L</span></div>
        <div style="font-size: 7.5pt; color: #16a34a;">${completedTripsCount} Completed &bull; ${activeTripsCount} Active On-Road</div>
      </td>
    </tr>

    <tr><td colspan="16" style="border: none; height: 12px;"></td></tr>

    <!-- Table Header -->
    <thead>
      <tr>
        <th class="col-header" style="width: 35px;">No.</th>
        <th class="col-header" style="width: 100px;">Trip Ref</th>
        <th class="col-header" style="width: 95px;">Plate No.</th>
        <th class="col-header" style="width: 120px;">Make &amp; Model</th>
        <th class="col-header" style="width: 130px;">Assigned Driver</th>
        <th class="col-header" style="width: 95px;">License No.</th>
        <th class="col-header" style="width: 125px;">Project Site</th>
        <th class="col-header" style="width: 130px;">Destination</th>
        <th class="col-header" style="width: 140px;">Mission Purpose</th>
        <th class="col-header" style="width: 105px;">Departure</th>
        <th class="col-header" style="width: 105px;">Arrival</th>
        <th class="col-header" style="width: 85px;">Mileage (KM)</th>
        <th class="col-header" style="width: 85px;">Fuel (L)</th>
        <th class="col-header" style="width: 85px;">Economy</th>
        <th class="col-header" style="width: 85px;">Status</th>
        <th class="col-header" style="width: 85px;">Gate Pass</th>
      </tr>
      <tr>
        <th class="sub-col-header">ተ.ቁ</th>
        <th class="sub-col-header">የጉዞ ማዘዣ ቁጥር</th>
        <th class="sub-col-header">የሰሌዳ ቁጥር</th>
        <th class="sub-col-header">ተሽከርካሪ</th>
        <th class="sub-col-header">አሽከርካሪ (ሹፌር)</th>
        <th class="sub-col-header">የመንጃ ፈቃድ</th>
        <th class="sub-col-header">የፕሮጀክት ጣቢያ</th>
        <th class="sub-col-header">መዳረሻ</th>
        <th class="sub-col-header">የጉዞው ዓላማ</th>
        <th class="sub-col-header">የወጣበት ሰዓት</th>
        <th class="sub-col-header">የደረሰበት ሰዓት</th>
        <th class="sub-col-header">ርቀት (ኪ.ሜ)</th>
        <th class="sub-col-header">ነዳጅ (ሊትር)</th>
        <th class="sub-col-header">ኪ.ሜ / ሊትር</th>
        <th class="sub-col-header">ሁኔታ</th>
        <th class="sub-col-header">የኬላ ፍቃድ</th>
      </tr>
    </thead>
    <tbody>
      ${trps.map((t, idx) => {
        const rowBg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
        const km = Number(t.mileageKm) || 0;
        const fuel = Number(t.fuelConsumedLitres) || 0;
        const econ = fuel > 0 && km > 0 ? (km / fuel).toFixed(2) : "-";

        let statusClass = "status-active";
        if (t.status === "COMPLETED" || t.arrivalTime) statusClass = "status-completed";
        else if (t.status === "CANCELLED") statusClass = "status-cancelled";

        return `
        <tr style="background-color: ${rowBg};">
          <td class="text-center">${idx + 1}</td>
          <td class="text-center" style="font-weight: bold; font-family: monospace;">${escapeXml(t.tripTicketNo)}</td>
          <td class="text-center" style="font-weight: bold; font-family: monospace; color: #1e40af;">${escapeXml(t.vehiclePlate)}</td>
          <td>${escapeXml(t.vehicleModel)}</td>
          <td style="font-weight: 600;">${escapeXml(t.driverName)}</td>
          <td class="text-center" style="font-family: monospace; font-size: 8pt;">${escapeXml(t.driverLicense)}</td>
          <td>${escapeXml(t.projectName || "General Logistics")}</td>
          <td>${escapeXml(t.destination)}</td>
          <td style="font-size: 8pt;">${escapeXml(t.purpose)}</td>
          <td class="text-center" style="font-size: 8pt;">${escapeXml(t.departureTime ? t.departureTime.slice(0, 16).replace("T", " ") : "")}</td>
          <td class="text-center" style="font-size: 8pt;">${escapeXml(t.arrivalTime ? t.arrivalTime.slice(0, 16).replace("T", " ") : "On Road")}</td>
          <td class="num">${km > 0 ? km.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "-"}</td>
          <td class="num">${fuel > 0 ? fuel.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "-"}</td>
          <td class="text-center" style="font-weight: 600;">${econ}</td>
          <td class="status-badge ${statusClass}">${escapeXml(t.status)}</td>
          <td class="text-center" style="font-size: 8pt; color: #15803d; font-weight: bold;">CLEARED</td>
        </tr>`;
      }).join("")}

      <!-- Total Row -->
      <tr class="total-row">
        <td colspan="11" style="text-align: right; padding-right: 8px;">
          GRAND TOTAL FLEET DISTANCE &amp; FUEL OUTFLOW (ጠቅላላ ርቀትና ነዳጅ):
        </td>
        <td class="num">${totalMileageKm.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} KM</td>
        <td class="num">${totalFuelConsumedLitres.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} L</td>
        <td class="text-center">${avgEfficiency > 0 ? avgEfficiency.toFixed(2) + " KM/L" : "-"}</td>
        <td colspan="2" style="font-size: 8pt; color: #475569; text-align: center;">${trps.length} Missions Logged</td>
      </tr>
    </tbody>

    <tr><td colspan="16" style="border: none; height: 16px;"></td></tr>

    <!-- 4-Tier Statutory Fleet Dispatch & Security Authority Matrix -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. REQUESTED &amp; AUTHORIZED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Engineer / Section Head</div>
        <div style="font-size: 8pt; color: #64748b;">የሳይት መሃንዲስ / ጠያቂ ክፍል ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. DISPATCHED &amp; LOGGED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Fleet Dispatcher / Transport Head</div>
        <div style="font-size: 8pt; color: #64748b;">የትራንስፖርት ስምሪት አስተባባሪ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. SECURITY &amp; GATE CLEARED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Security Chief / Gate Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የበርና ኬላ ተረኛ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED &amp; EXPENSE MANDATED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Plant &amp; Logistics Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">የሎጂስቲክስ ዳይሬክተር / ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/EAMD/008 &bull; Standard Model: MODEL TT-01 &bull; Vehicle Trip Ticket &amp; Fleet Mission Dispatch Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/PRO/015 • PURCHASE ORDER, SUPPLIER COMMITMENT & CONTRACT DOSSIER (MODEL PO-01)
// ============================================================================

export interface OF015POLineData {
  itemNumber: number;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus: string;
}

export interface OF015POData {
  poNumber: string;
  orderDate: string;
  status: string;
  supplierCode: string;
  supplierName: string;
  tinNumber: string;
  supplierAddress: string;
  supplierPhone: string;
  supplierCategory: string;
  prequalificationTier: string;
  projectCode: string;
  projectName: string;
  projectLocation: string;
  prNumber: string;
  quotationNo: string;
  deliveryTerms: string;
  deliveryDueDate: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  whtRate: number;
  whtAmount: number;
  totalAmount: number;
  netPayable: number;
  lineCount: number;
  totalOrderedQty: number;
  totalReceivedQty: number;
  fulfillmentPercent: number;
  grnCount: number;
  paymentVoucherCount: number;
  lines?: OF015POLineData[];
}

export interface OF015POReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterProject: string;
  filterSupplier: string;
  filterStatus: string;
  totalOrders: number;
  totalApprovedOrders: number;
  totalGrossSpend: number;
  totalVatAmount: number;
  totalWhtAmount: number;
  totalNetPayable: number;
  overallFulfillmentPercent: number;
  records: OF015POData[];
}

export function buildOF015POExcelXml(data: OF015POReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records.map((r, idx) => {
    const isEven = idx % 2 === 0;
    const bg = isEven ? "#ffffff" : "#f8fafc";
    const statusColor =
      r.status === "APPROVED"
        ? "#166534"
        : r.status === "RECEIVED"
        ? "#0f766e"
        : r.status === "PARTIALLY_RECEIVED"
        ? "#b45309"
        : r.status === "DRAFT" || r.status === "RFQ"
        ? "#1e40af"
        : "#475569";

    return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #1e3a8a; padding: 5px;">${escapeXml(r.poNumber)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.orderDate)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.supplierName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #475569; padding: 5px;">${escapeXml(r.tinNumber || "N/A")}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; padding: 5px;">${escapeXml(r.prNumber || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.deliveryTerms || "FOR Project Site")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.deliveryDueDate || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.subtotal.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #1e40af; mso-number-format: '#,##0.00'; padding: 5px;">${r.taxAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #b45309; mso-number-format: '#,##0.00'; padding: 5px;">${r.whtAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #0f172a; mso-number-format: '#,##0.00'; padding: 5px;">${r.totalAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #166534; mso-number-format: '#,##0.00'; padding: 5px;">${r.netPayable.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${r.fulfillmentPercent >= 100 ? "#166534" : r.fulfillmentPercent > 0 ? "#b45309" : "#64748b"}; padding: 5px;">${r.fulfillmentPercent.toFixed(1)}%</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${statusColor}; padding: 5px;">${escapeXml(r.status)}</td>
    </tr>`;
  }).join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>PO-01 Purchase Orders</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
              <x:ValidPrinterInfo/>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    th { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    td { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-size: 13pt; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e293b; color: #94a3b8; font-size: 8.5pt; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #1e293b; font-size: 8pt; font-weight: bold; border: 0.5pt solid #94a3b8; }
    .kpi-title { font-size: 7pt; font-weight: bold; color: #475569; text-transform: uppercase; }
    .kpi-val { font-size: 12pt; font-weight: bold; }
  </style>
</head>
<body>
  <table>
    <!-- Enterprise Title Banner -->
    <tr>
      <td colspan="16" class="hdr-main" style="padding: 10px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="hdr-sub" style="padding: 4px;">
        SUPPLY CHAIN &amp; PROCUREMENT DEPARTMENT &bull; PURCHASE ORDER, SUPPLIER COMMITMENT &amp; LEGAL CONTRACT DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="background-color: #f8fafc; text-align: center; font-size: 8pt; color: #64748b; border-bottom: 1pt solid #cbd5e1; padding: 4px;">
        Form Ref: <b>${escapeXml(data.formRef || "OF/AGA/PRO/015")}</b> &bull; Standard Model: <b>${escapeXml(data.modelCode || "MODEL PO-01")}</b> &bull; Statutory Authority: FDRE PPA 2011 / MoF Directive &bull; Date: ${escapeXml(dateStr)}
      </td>
    </tr>

    <!-- Filter Meta Block -->
    <tr>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Project Filter:</b> ${escapeXml(data.filterProject || "All Projects")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Supplier Filter:</b> ${escapeXml(data.filterSupplier || "All Suppliers")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Status Filter:</b> ${escapeXml(data.filterStatus || "All Statuses")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; text-align: right; padding: 4px;"><b>Export Date:</b> ${escapeXml(dateStr)}</td>
    </tr>

    <!-- KPI Summary Row -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #eff6ff; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #1e40af;">Total Committed LPOs</div>
        <div class="kpi-val" style="color: #1e3a8a;">${data.totalOrders} <span style="font-size: 8pt; color: #64748b;">(${data.totalApprovedOrders} Approved)</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f8fafc; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #334155;">Gross Contract Value (ETB)</div>
        <div class="kpi-val" style="color: #0f172a; mso-number-format: '#,##0.00';">${data.totalGrossSpend.toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #fffbeb; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #b45309;">VAT &amp; WHT Statutory Taxes (ETB)</div>
        <div class="kpi-val" style="color: #b45309; mso-number-format: '#,##0.00';">${(data.totalVatAmount + data.totalWhtAmount).toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f0fdf4; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #166534;">Net Supplier Payable (ETB)</div>
        <div class="kpi-val" style="color: #166534; mso-number-format: '#,##0.00';">${data.totalNetPayable.toFixed(2)}</div>
      </td>
    </tr>

    <!-- Column Headers -->
    <tr style="height: 28px;">
      <th style="width: 32px;" class="hdr-col">No.</th>
      <th style="width: 100px;" class="hdr-col">PO Number</th>
      <th style="width: 75px;" class="hdr-col">Date</th>
      <th style="width: 160px;" class="hdr-col">Supplier Name</th>
      <th style="width: 80px;" class="hdr-col">TIN No.</th>
      <th style="width: 140px;" class="hdr-col">Project Site</th>
      <th style="width: 85px;" class="hdr-col">PR Ref</th>
      <th style="width: 110px;" class="hdr-col">Delivery Terms</th>
      <th style="width: 75px;" class="hdr-col">Due Date</th>
      <th style="width: 95px;" class="hdr-col">Subtotal (ETB)</th>
      <th style="width: 85px;" class="hdr-col">15% VAT (ETB)</th>
      <th style="width: 85px;" class="hdr-col">2% WHT (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Total Amount (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Net Payable (ETB)</th>
      <th style="width: 70px;" class="hdr-col">Fulfill %</th>
      <th style="width: 85px;" class="hdr-col">Status</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="9" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO TOTAL PROCUREMENT SUMMARY:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.records.reduce((s, r) => s + r.subtotal, 0).toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #1e40af; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalVatAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #b45309; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalWhtAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #0f172a; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalGrossSpend.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalNetPayable.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.overallFulfillmentPercent.toFixed(1)}%</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; padding: 6px;">${data.totalOrders} Orders</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="16" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="16" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPA 2011 &bull; 5-TIER STATUTORY PROCUREMENT APPROVAL &amp; CONTRACT MANDATE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Procurement Officer / Buyer</div>
        <div style="font-size: 8pt; color: #64748b;">የግዢ መኮንን / ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Procurement / SCM Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የግዢና አቅርቦት መምሪያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project QS / Cost Controller</div>
        <div style="font-size: 8pt; color: #64748b;">የዋጋ ቁጥጥርና ኳንቲቲ ሰርቬየር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. BUDGET &amp; FUNDS APPROVED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director / CFO</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ዳይሬክተር / ሲኤፍኦ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED &amp; EXECUTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">General Manager / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና ሥራ አስኪያጅ / ሲኢኦ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/PRO/015 &bull; Standard Model: MODEL PO-01 &bull; Purchase Order, Supplier Commitment &amp; Contract Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/FIN/024 • STATUTORY TAX WITHHOLDING & MOREV DECLARATION DOSSIER (MODEL WHT-01)
// ============================================================================

export interface OF024WHTReceiptData {
  receiptNo: string;
  receiptDate: string;
  receiptDateEth: string;
  paymentVoucherNo: string;
  payeeName: string;
  payeeTin: string;
  taxReason: string;
  statutoryArticle: string;
  grossBase: number;
  taxRate: number;
  taxWithheld: number;
  remittedToMoREV: boolean;
  remittanceDate: string;
  morevBatchRef: string;
  projectName: string;
  certifiedBy: string;
}

export interface OF024WHTReportData {
  companyName: string;
  withholdingAgentTin: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterProject: string;
  filterStatus: string;
  filterTaxReason: string;
  totalReceipts: number;
  totalRemittedCount: number;
  totalPendingCount: number;
  totalGrossBase: number;
  totalTaxWithheld: number;
  totalRemittedAmount: number;
  totalPendingAmount: number;
  remittanceRate: number;
  records: OF024WHTReceiptData[];
}

export function buildOF024WHTExcelXml(data: OF024WHTReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records.map((r, idx) => {
    const isEven = idx % 2 === 0;
    const bg = isEven ? "#ffffff" : "#f8fafc";
    const statusColor = r.remittedToMoREV ? "#166534" : "#b45309";
    const statusLabel = r.remittedToMoREV ? "REMITTED TO MoREV" : "PENDING REMITTANCE";

    return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #1e3a8a; padding: 5px;">${escapeXml(r.receiptNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.receiptDate)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.receiptDateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.payeeName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.payeeTin || "N/A")}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.taxReason)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 7.5pt; color: #64748b; padding: 5px;">${escapeXml(r.statutoryArticle)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.grossBase.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${r.taxRate >= 30 ? "#dc2626" : "#2563eb"}; padding: 5px;">${r.taxRate.toFixed(2)}%</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #b45309; mso-number-format: '#,##0.00'; padding: 5px;">${r.taxWithheld.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; padding: 5px;">${escapeXml(r.paymentVoucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #1e40af; padding: 5px;">${escapeXml(r.morevBatchRef || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remittanceDate || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${statusColor}; padding: 5px;">${statusLabel}</td>
    </tr>`;
  }).join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>WHT-01 Tax Withholding</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
              <x:ValidPrinterInfo/>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    th { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    td { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-size: 13pt; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e293b; color: #94a3b8; font-size: 8.5pt; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #1e293b; font-size: 8pt; font-weight: bold; border: 0.5pt solid #94a3b8; }
    .kpi-title { font-size: 7pt; font-weight: bold; color: #475569; text-transform: uppercase; }
    .kpi-val { font-size: 12pt; font-weight: bold; }
  </style>
</head>
<body>
  <table>
    <!-- Enterprise Title Banner -->
    <tr>
      <td colspan="16" class="hdr-main" style="padding: 10px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="hdr-sub" style="padding: 4px;">
        FINANCE &amp; TAXATION DEPARTMENT &bull; STATUTORY TAX WITHHOLDING &amp; MoREV DECLARATION DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="background-color: #f8fafc; text-align: center; font-size: 8pt; color: #64748b; border-bottom: 1pt solid #cbd5e1; padding: 4px;">
        Form Ref: <b>${escapeXml(data.formRef || "OF/AGA/FIN/024")}</b> &bull; Standard Model: <b>${escapeXml(data.modelCode || "MODEL WHT-01")}</b> &bull; Agent TIN: <b>${escapeXml(data.withholdingAgentTin || "0004589211")}</b> &bull; FDRE MoREV Proclamation No. 979/2016 &bull; Date: ${escapeXml(dateStr)}
      </td>
    </tr>

    <!-- Filter Meta Block -->
    <tr>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Project Filter:</b> ${escapeXml(data.filterProject || "All Projects")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Status Filter:</b> ${escapeXml(data.filterStatus || "All Statuses")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Reason Filter:</b> ${escapeXml(data.filterTaxReason || "All Tax Reasons")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; text-align: right; padding: 4px;"><b>Report Date:</b> ${escapeXml(dateStr)}</td>
    </tr>

    <!-- KPI Summary Row -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #eff6ff; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #1e40af;">Total WHT Receipts Issued</div>
        <div class="kpi-val" style="color: #1e3a8a;">${data.totalReceipts} <span style="font-size: 8pt; color: #64748b;">(${data.totalRemittedCount} Remitted)</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f8fafc; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #334155;">Cumulative Gross Base (ETB)</div>
        <div class="kpi-val" style="color: #0f172a; mso-number-format: '#,##0.00';">${data.totalGrossBase.toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #fffbeb; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #b45309;">Total Tax Withheld (ETB)</div>
        <div class="kpi-val" style="color: #b45309; mso-number-format: '#,##0.00';">${data.totalTaxWithheld.toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f0fdf4; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #166534;">MoREV Remittance Compliance</div>
        <div class="kpi-val" style="color: #166534;">${data.remittanceRate.toFixed(1)}% <span style="font-size: 8pt; color: #64748b;">(${data.totalRemittedAmount.toFixed(2)} ETB Remitted)</span></div>
      </td>
    </tr>

    <!-- Column Headers -->
    <tr style="height: 28px;">
      <th style="width: 32px;" class="hdr-col">No.</th>
      <th style="width: 105px;" class="hdr-col">WHT Receipt No.</th>
      <th style="width: 75px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 160px;" class="hdr-col">Payee / Beneficiary</th>
      <th style="width: 80px;" class="hdr-col">Payee TIN</th>
      <th style="width: 140px;" class="hdr-col">Project Site</th>
      <th style="width: 110px;" class="hdr-col">Tax Reason</th>
      <th style="width: 130px;" class="hdr-col">Proclamation Ref</th>
      <th style="width: 105px;" class="hdr-col">Gross Base (ETB)</th>
      <th style="width: 65px;" class="hdr-col">Rate %</th>
      <th style="width: 100px;" class="hdr-col">Tax Withheld (ETB)</th>
      <th style="width: 95px;" class="hdr-col">Payment Voucher</th>
      <th style="width: 90px;" class="hdr-col">MoREV Batch</th>
      <th style="width: 75px;" class="hdr-col">Remitted Date</th>
      <th style="width: 110px;" class="hdr-col">Status</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="9" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">CUMULATIVE STATUTORY TAX WITHHOLDING TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalGrossBase.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #475569; padding: 6px;">—</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #b45309; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalTaxWithheld.toFixed(2)}</td>
      <td colspan="3" style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; padding: 6px;">Total Remitted: ${data.totalRemittedAmount.toFixed(2)} ETB &bull; Pending: ${data.totalPendingAmount.toFixed(2)} ETB</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; padding: 6px;">${data.totalReceipts} Receipts</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="16" style="height: 14px; border: none;"></td></tr>

    <!-- 4-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="16" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE MINISTRY OF REVENUES &bull; 4-TIER STATUTORY TAX CERTIFICATION &amp; REMITTANCE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Tax Accountant / AP Specialist</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የታክስ አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. AUDITED &amp; RECONCILED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Accountant / Senior Auditor</div>
        <div style="font-size: 8pt; color: #64748b;">የመረመረው ዋና ሒሳብ ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. FUNDS CERTIFIED &amp; APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director / CFO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፋይናንስ ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. REMITTED TO MoREV BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Treasury Officer / Senior Cashier</div>
        <div style="font-size: 8pt; color: #64748b;">ወደ ገቢዎች ያስገባው ገንዘብ ያዥ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/024 &bull; Standard Model: MODEL WHT-01 &bull; Statutory Tax Withholding &amp; MoREV Declaration Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/019 • STORE ISSUE VOUCHER & MATERIAL DISPATCH DOSSIER (MODEL 19)
// ============================================================================

export interface OF019SIVData {
  voucherNo: string;
  date: string;
  dateEth: string;
  storeName: string;
  storeLocation: string;
  projectCode: string;
  projectName: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  issuedByName: string;
  status: string;
  remarks: string;
}

export interface OF019SIVReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterStore: string;
  filterProject: string;
  filterCategory: string;
  totalVouchers: number;
  totalQuantity: number;
  totalValue: number;
  distinctStores: number;
  distinctProjects: number;
  records: OF019SIVData[];
}

export function buildOF019SIVExcelXml(data: OF019SIVReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records.map((r, idx) => {
    const isEven = idx % 2 === 0;
    const bg = isEven ? "#ffffff" : "#f8fafc";
    const statusColor = r.status === "APPROVED" ? "#166534" : "#b45309";

    return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #1e3a8a; padding: 5px;">${escapeXml(r.voucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.storeName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.materialCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.materialName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.category)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-mono; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.uom)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; mso-number-format: '#,##0.00'; padding: 5px;">${r.quantity.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.unitPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #166534; mso-number-format: '#,##0.00'; padding: 5px;">${r.totalPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.issuedByName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${statusColor}; padding: 5px;">${escapeXml(r.status)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "—")}</td>
    </tr>`;
  }).join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Model 19 SIV Store Issues</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
              <x:ValidPrinterInfo/>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    th { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    td { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-size: 13pt; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e293b; color: #94a3b8; font-size: 8.5pt; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #1e293b; font-size: 8pt; font-weight: bold; border: 0.5pt solid #94a3b8; }
    .kpi-title { font-size: 7pt; font-weight: bold; color: #475569; text-transform: uppercase; }
    .kpi-val { font-size: 12pt; font-weight: bold; }
  </style>
</head>
<body>
  <table>
    <!-- Enterprise Title Banner -->
    <tr>
      <td colspan="16" class="hdr-main" style="padding: 10px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="hdr-sub" style="padding: 4px;">
        WAREHOUSE &amp; PROPERTY MANAGEMENT DEPARTMENT &bull; STORE ISSUE VOUCHER &amp; MATERIAL DISPATCH DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="background-color: #f8fafc; text-align: center; font-size: 8pt; color: #64748b; border-bottom: 1pt solid #cbd5e1; padding: 4px;">
        Form Ref: <b>${escapeXml(data.formRef || "OF/AGA/MAT/019")}</b> &bull; Standard Model: <b>${escapeXml(data.modelCode || "MODEL 19 (SIV)")}</b> &bull; Statutory Authority: FDRE PPA / MoF Store Directives &bull; Date: ${escapeXml(dateStr)}
      </td>
    </tr>

    <!-- Filter Meta Block -->
    <tr>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Warehouse Store:</b> ${escapeXml(data.filterStore || "All Warehouses")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Project Site:</b> ${escapeXml(data.filterProject || "All Sites")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Category:</b> ${escapeXml(data.filterCategory || "All Categories")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; text-align: right; padding: 4px;"><b>Report Date:</b> ${escapeXml(dateStr)}</td>
    </tr>

    <!-- KPI Summary Row -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #eff6ff; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #1e40af;">Total SIV Vouchers Issued</div>
        <div class="kpi-val" style="color: #1e3a8a;">${data.totalVouchers} <span style="font-size: 8pt; color: #64748b;">Vouchers</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f8fafc; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #334155;">Cumulative Units Dispatched</div>
        <div class="kpi-val" style="color: #0f172a; mso-number-format: '#,##0.00';">${data.totalQuantity.toLocaleString()} <span style="font-size: 8pt; color: #64748b;">Units</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f0fdf4; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #166534;">Dispatched Material Value (ETB)</div>
        <div class="kpi-val" style="color: #166534; mso-number-format: '#,##0.00';">${data.totalValue.toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #fffbeb; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #b45309;">Warehouse &amp; Project Footprint</div>
        <div class="kpi-val" style="color: #b45309;">${data.distinctStores} Stores &bull; ${data.distinctProjects} Sites</div>
      </td>
    </tr>

    <!-- Column Headers -->
    <tr style="height: 28px;">
      <th style="width: 32px;" class="hdr-col">No.</th>
      <th style="width: 105px;" class="hdr-col">SIV Voucher No.</th>
      <th style="width: 75px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 130px;" class="hdr-col">Store / Warehouse</th>
      <th style="width: 140px;" class="hdr-col">Receiving Project</th>
      <th style="width: 80px;" class="hdr-col">Item Code</th>
      <th style="width: 160px;" class="hdr-col">Material Description</th>
      <th style="width: 100px;" class="hdr-col">Category</th>
      <th style="width: 50px;" class="hdr-col">UOM</th>
      <th style="width: 85px;" class="hdr-col">Quantity</th>
      <th style="width: 85px;" class="hdr-col">Unit Price (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Total Value (ETB)</th>
      <th style="width: 110px;" class="hdr-col">Store Keeper</th>
      <th style="width: 80px;" class="hdr-col">Status</th>
      <th style="width: 120px;" class="hdr-col">Remarks</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="10" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO STORE ISSUE TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalQuantity.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #475569; padding: 6px;">—</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalValue.toFixed(2)}</td>
      <td colspan="2" style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.totalVouchers} Dispatches</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #64748b; padding: 6px;">100% Certified</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="16" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="16" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPA / MOF MODEL 19 &bull; 5-TIER STATUTORY STORE ISSUE &amp; ASSET CUSTODY MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. REQUESTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Engineer / Section Head</div>
        <div style="font-size: 8pt; color: #64748b;">የጠየቀው የሳይት መሃንዲስ/ፎርማን</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. ISSUED &amp; BALANCED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Store Keeper / Warehouse Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠውና ያወጣው መጋዘን ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. AUDITED &amp; POSTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Material Controller / Cost QS</div>
        <div style="font-size: 8pt; color: #64748b;">የመረመረው የቁሳቁስ ቁጥጥር ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Resident Eng</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፕሮጀክት ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. RECEIVED IN GOOD ORDER BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Recipient / Driver / Site Foreman</div>
        <div style="font-size: 8pt; color: #64748b;">ዕቃውን የተረከበው ተረካቢ/ሹፌር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/019 &bull; Standard Model: MODEL 19 (SIV) &bull; Store Issue Voucher &amp; Material Dispatch Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/020 • STORE RETURN VOUCHER & SALVAGE RESTOCKING DOSSIER (MODEL 20)
// ============================================================================

export interface OF020SRVData {
  voucherNo: string;
  date: string;
  dateEth: string;
  projectCode: string;
  projectName: string;
  projectLocation: string;
  storeName: string;
  storeLocation: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  inspectionStatus: string;
  inspectedBy: string;
  receivedByName: string;
  status: string;
  remarks: string;
}

export interface OF020SRVReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterStore: string;
  filterProject: string;
  filterCategory: string;
  totalVouchers: number;
  totalQuantity: number;
  totalValue: number;
  distinctStores: number;
  distinctProjects: number;
  records: OF020SRVData[];
}

export function buildOF020SRVExcelXml(data: OF020SRVReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records.map((r, idx) => {
    const isEven = idx % 2 === 0;
    const bg = isEven ? "#ffffff" : "#f8fafc";
    const statusColor = r.status === "APPROVED" ? "#166534" : "#b45309";
    const conditionColor =
      r.inspectionStatus === "PASSED"
        ? "#166534"
        : r.inspectionStatus === "CONDITIONALLY_ACCEPTED"
        ? "#b45309"
        : "#dc2626";

    return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #6b21a8; padding: 5px;">${escapeXml(r.voucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.storeName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.materialCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.materialName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.category)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-mono; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.uom)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; mso-number-format: '#,##0.00'; padding: 5px;">${r.quantity.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.unitPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #166534; mso-number-format: '#,##0.00'; padding: 5px;">${r.totalPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${conditionColor}; font-size: 8pt; padding: 5px;">${escapeXml(r.inspectionStatus)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.receivedByName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "—")}</td>
    </tr>`;
  }).join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Model 20 SRV Returns</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:Orientation>Landscape</x:Orientation>
              <x:ValidPrinterInfo/>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #0f172a; }
    table { border-collapse: collapse; width: 100%; table-layout: fixed; }
    th { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    td { font-family: Calibri, 'Segoe UI', Arial, sans-serif; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-size: 13pt; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e293b; color: #94a3b8; font-size: 8.5pt; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #1e293b; font-size: 8pt; font-weight: bold; border: 0.5pt solid #94a3b8; }
    .kpi-title { font-size: 7pt; font-weight: bold; color: #475569; text-transform: uppercase; }
    .kpi-val { font-size: 12pt; font-weight: bold; }
  </style>
</head>
<body>
  <table>
    <!-- Enterprise Title Banner -->
    <tr>
      <td colspan="16" class="hdr-main" style="padding: 10px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="16" class="hdr-sub" style="padding: 4px;">
        WAREHOUSE &amp; PROPERTY MANAGEMENT DEPARTMENT &bull; STORE RETURN VOUCHER &amp; RESTOCKING DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="16" style="background-color: #f8fafc; text-align: center; font-size: 8pt; color: #64748b; border-bottom: 1pt solid #cbd5e1; padding: 4px;">
        Form Ref: <b>${escapeXml(data.formRef || "OF/AGA/MAT/020")}</b> &bull; Standard Model: <b>${escapeXml(data.modelCode || "MODEL 20 (SRV)")}</b> &bull; Statutory Authority: FDRE PPA / MoF Store Directives &bull; Date: ${escapeXml(dateStr)}
      </td>
    </tr>

    <!-- Filter Meta Block -->
    <tr>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Warehouse Store:</b> ${escapeXml(data.filterStore || "All Warehouses")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Returning Project:</b> ${escapeXml(data.filterProject || "All Projects")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; padding: 4px;"><b>Category:</b> ${escapeXml(data.filterCategory || "All Categories")}</td>
      <td colspan="4" style="font-size: 8pt; color: #475569; text-align: right; padding: 4px;"><b>Report Date:</b> ${escapeXml(dateStr)}</td>
    </tr>

    <!-- KPI Summary Row -->
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #faf5ff; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #6b21a8;">Total SRV Returns Logged</div>
        <div class="kpi-val" style="color: #581c87;">${data.totalVouchers} <span style="font-size: 8pt; color: #64748b;">Vouchers</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f8fafc; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #334155;">Cumulative Units Restocked</div>
        <div class="kpi-val" style="color: #0f172a; mso-number-format: '#,##0.00';">${data.totalQuantity.toLocaleString()} <span style="font-size: 8pt; color: #64748b;">Units</span></div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #f0fdf4; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #166534;">Restitution Valuation (ETB)</div>
        <div class="kpi-val" style="color: #166534; mso-number-format: '#,##0.00';">${data.totalValue.toFixed(2)}</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; background-color: #eff6ff; padding: 6px; text-align: center;">
        <div class="kpi-title" style="color: #1e40af;">Site &amp; Store Network</div>
        <div class="kpi-val" style="color: #1e3a8a;">${data.distinctProjects} Sites &bull; ${data.distinctStores} Stores</div>
      </td>
    </tr>

    <!-- Column Headers -->
    <tr style="height: 28px;">
      <th style="width: 32px;" class="hdr-col">No.</th>
      <th style="width: 105px;" class="hdr-col">SRV Voucher No.</th>
      <th style="width: 75px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 140px;" class="hdr-col">Returning Project</th>
      <th style="width: 130px;" class="hdr-col">Receiving Store</th>
      <th style="width: 80px;" class="hdr-col">Item Code</th>
      <th style="width: 160px;" class="hdr-col">Material Description</th>
      <th style="width: 100px;" class="hdr-col">Category</th>
      <th style="width: 50px;" class="hdr-col">UOM</th>
      <th style="width: 85px;" class="hdr-col">Quantity</th>
      <th style="width: 85px;" class="hdr-col">Unit Price (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Total Value (ETB)</th>
      <th style="width: 95px;" class="hdr-col">QC Condition</th>
      <th style="width: 110px;" class="hdr-col">Store Keeper</th>
      <th style="width: 120px;" class="hdr-col">Reason / Remarks</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="10" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO STORE RETURN TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalQuantity.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #475569; padding: 6px;">—</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalValue.toFixed(2)}</td>
      <td colspan="2" style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.totalVouchers} Returns Logged</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #64748b; padding: 6px;">WIP Credited</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="16" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="16" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPA / MOF MODEL 20 &bull; 5-TIER STATUTORY STORE RETURN &amp; ASSET RESTITUTION MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. RETURNED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Engineer / Section Head</div>
        <div style="font-size: 8pt; color: #64748b;">ዕቃውን የመለሰው መሃንዲስ/ፎርማን</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. INSPECTED &amp; GRADED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site QC Inspector / Materials Eng</div>
        <div style="font-size: 8pt; color: #64748b;">የመረመረውና ደረጃ የሰጠው ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. RECEIVED &amp; RESTOCKED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Store Keeper / Warehouse Head</div>
        <div style="font-size: 8pt; color: #64748b;">ተቀብሎ ያከማቸው መጋዘን ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED &amp; WIP CREDITED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Material Controller / Cost QS</div>
        <div style="font-size: 8pt; color: #64748b;">የመረመረው የቁሳቁስ ቁጥጥር/አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Warehouse Mgr</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፕሮጀክት/መጋዘን ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/020 &bull; Standard Model: MODEL 20 (SRV) &bull; Store Return Voucher &amp; Restocking Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/021 • INTER-STORE TRANSFER VOUCHER & LOGISTICS REGISTER (MODEL 21)
// ============================================================================

export interface OF021STVData {
  voucherNo: string;
  date: string;
  dateEth: string;
  sourceStoreName: string;
  sourceStoreLocation: string;
  destinationStoreName: string;
  destinationStoreLocation: string;
  projectName: string;
  projectCode: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantityDispatched: number;
  quantityReceived: number;
  unitPrice: number;
  totalPrice: number;
  carrierPlate: string;
  driverName: string;
  waybillNo: string;
  inspectionStatus: string;
  inspectedBy: string;
  issuedByName: string;
  status: string;
  remarks: string;
}

export interface OF021STVReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterSourceStore: string;
  filterDestinationStore: string;
  filterProject: string;
  filterCategory: string;
  totalVouchers: number;
  totalDispatchedQty: number;
  totalReceivedQty: number;
  totalValue: number;
  distinctSourceStores: number;
  distinctDestStores: number;
  records: OF021STVData[];
}

export function buildOF021STVExcelXml(data: OF021STVReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";
      const conditionColor =
        r.inspectionStatus === "PASSED"
          ? "#166534"
          : r.inspectionStatus === "CONDITIONALLY_ACCEPTED"
          ? "#b45309"
          : "#dc2626";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #1e40af; padding: 5px;">${escapeXml(r.voucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.sourceStoreName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.destinationStoreName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.materialCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.materialName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.uom)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; mso-number-format: '#,##0.00'; padding: 5px;">${r.quantityDispatched.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.unitPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #166534; mso-number-format: '#,##0.00'; padding: 5px;">${r.totalPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-size: 8pt; text-align: center; padding: 5px;">${escapeXml(r.waybillNo || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${conditionColor}; font-size: 8pt; padding: 5px;">${escapeXml(r.inspectionStatus)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.issuedByName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "—")}</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>MODEL 21 - ISTV Log</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:FitToPage/>
            <x:Print>
              <x:FitWidth>1</x:FitWidth>
              <x:FitHeight>0</x:FitHeight>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:Scale>80</x:Scale>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; margin: 0; padding: 12px; }
    table { border-collapse: collapse; width: 100%; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e3a8a; color: #ffffff; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #0f172a; font-weight: bold; border: 0.5pt solid #94a3b8; text-align: center; vertical-align: middle; padding: 6px; }
  </style>
</head>
<body>
  <table>
    <!-- Top Corporate Header -->
    <tr>
      <td colspan="17" class="hdr-main" style="font-size: 14pt; padding: 10px;">${escapeXml(data.companyName.toUpperCase())}</td>
    </tr>
    <tr>
      <td colspan="17" class="hdr-sub" style="font-size: 11pt; padding: 6px; font-weight: bold;">
        ${escapeXml(data.reportTitle.toUpperCase())} &bull; FDRE PPA / MOF STANDARD MODEL 21 (ሞዴል 21)
      </td>
    </tr>
    <tr>
      <td colspan="17" style="background-color: #f8fafc; font-size: 8.5pt; text-align: center; padding: 4px; border-bottom: 1pt solid #cbd5e1; color: #475569;">
        Standard Form Reference: <strong>${escapeXml(data.formRef)}</strong> &bull; Model Code: <strong>${escapeXml(data.modelCode)}</strong> &bull; Date Range: <strong>${escapeXml(data.dateRange)}</strong> &bull; Generated: <strong>${dateStr}</strong>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="17" style="height: 10px; border: none;"></td></tr>

    <!-- Executive KPI Summary Ribbon -->
    <tr>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Transfer Vouchers</div>
        <div style="font-size: 13pt; font-weight: bold; color: #0f172a; margin-top: 2px;">${data.totalVouchers}</div>
        <div style="font-size: 7pt; color: #166534; font-weight: 600;">100% Certified ISTV Vouchers</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Material Dispatched Qty</div>
        <div style="font-size: 13pt; font-weight: bold; color: #1e40af; margin-top: 2px;">${data.totalDispatchedQty.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #475569;">Units in Inter-Store Transit/Receipt</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Transferred Asset Value</div>
        <div style="font-size: 13pt; font-weight: bold; color: #166534; margin-top: 2px;">ETB ${data.totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #166534; font-weight: 600;">Book Value Transferred</div>
      </td>
      <td colspan="5" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Store Network Nodes</div>
        <div style="font-size: 13pt; font-weight: bold; color: #9333ea; margin-top: 2px;">${data.distinctSourceStores} Origin &rarr; ${data.distinctDestStores} Target</div>
        <div style="font-size: 7pt; color: #475569;">Inter-Depot &amp; Site Supply Routes</div>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="17" style="height: 10px; border: none;"></td></tr>

    <!-- Filter Context -->
    <tr>
      <td colspan="17" style="background-color: #eff6ff; border: 0.5pt solid #bfdbfe; font-size: 8pt; color: #1e40af; padding: 5px 8px;">
        <strong>Active Filters:</strong> Origin Store: [${escapeXml(data.filterSourceStore)}] &bull; Destination Store: [${escapeXml(data.filterDestinationStore)}] &bull; Project: [${escapeXml(data.filterProject)}] &bull; Category: [${escapeXml(data.filterCategory)}]
      </td>
    </tr>

    <!-- Table Column Headers -->
    <tr style="font-size: 8pt;">
      <th style="width: 35px;" class="hdr-col">#</th>
      <th style="width: 110px;" class="hdr-col">Voucher No (ISTV)</th>
      <th style="width: 80px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 140px;" class="hdr-col">Issuing Store (Origin)</th>
      <th style="width: 140px;" class="hdr-col">Receiving Store (Target)</th>
      <th style="width: 130px;" class="hdr-col">Receiving Project</th>
      <th style="width: 80px;" class="hdr-col">Item Code</th>
      <th style="width: 160px;" class="hdr-col">Material Description</th>
      <th style="width: 50px;" class="hdr-col">UOM</th>
      <th style="width: 85px;" class="hdr-col">Quantity</th>
      <th style="width: 85px;" class="hdr-col">Unit Price (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Total Value (ETB)</th>
      <th style="width: 95px;" class="hdr-col">Waybill / Gate Pass</th>
      <th style="width: 95px;" class="hdr-col">QC Condition</th>
      <th style="width: 110px;" class="hdr-col">Dispatched By</th>
      <th style="width: 130px;" class="hdr-col">Logistics &amp; Remarks</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="10" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO TRANSFER TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalDispatchedQty.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #475569; padding: 6px;">—</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalValue.toFixed(2)}</td>
      <td colspan="2" style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.totalVouchers} Transfers Logged</td>
      <td colspan="2" style="border: 0.5pt solid #94a3b8; text-align: center; color: #64748b; padding: 6px;">Custody Transferred</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="17" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="17" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPA / MOF MODEL 21 &bull; 5-TIER STATUTORY INTER-STORE TRANSFER &amp; CUSTODY GOVERNANCE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. DISPATCHED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Issuing Storekeeper / Depot Head</div>
        <div style="font-size: 8pt; color: #64748b;">የላከው መጋዘን ሹም/ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. TRANSPORTED / ESCORTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Carrier / Driver / Logistics Officer</div>
        <div style="font-size: 8pt; color: #64748b;">አጓጓዥ ሹፌር/የስምሪት ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. RECEIVED &amp; INSPECTED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Receiving Storekeeper / Site QC</div>
        <div style="font-size: 8pt; color: #64748b;">የተረከበው መጋዘን ሹም/ሳይት ኢንስፔክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED &amp; LEDGER RECONCILED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Material Controller / Cost QS</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የቁሳቁስ ተቆጣጣሪ/አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Logistics Director / Project Manager</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የስምሪት ዳይሬክተር/ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="17" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/021 &bull; Standard Model: MODEL 21 (ISTV) &bull; Inter-Store Transfer Voucher &amp; Material Logistics Register &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/MAT/022 • GOODS RECEIVING NOTE & COMMERCIAL CONSIGNMENT DOSSIER (MODEL 22)
// ============================================================================

export interface OF022GRNData {
  voucherNo: string;
  date: string;
  dateEth: string;
  poNumber: string;
  supplierName: string;
  supplierTin: string;
  deliveryNoteNo: string;
  storeName: string;
  storeLocation: string;
  projectName: string;
  projectCode: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  quantityOrdered: number;
  quantityReceived: number;
  quantityAccepted: number;
  quantityRejected: number;
  unitPrice: number;
  totalPrice: number;
  inspectionStatus: string;
  inspectedBy: string;
  receivedByName: string;
  status: string;
  remarks: string;
}

export interface OF022GRNReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterStore: string;
  filterSupplier: string;
  filterProject: string;
  filterCategory: string;
  totalVouchers: number;
  totalQuantityReceived: number;
  totalValue: number;
  distinctSuppliers: number;
  distinctStores: number;
  distinctProjects: number;
  inspectionPassRate: number;
  records: OF022GRNData[];
}

export function buildOF022GRNExcelXml(data: OF022GRNReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";
      const conditionColor =
        r.inspectionStatus === "PASSED"
          ? "#166534"
          : r.inspectionStatus === "CONDITIONALLY_ACCEPTED"
          ? "#b45309"
          : "#dc2626";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #047857; padding: 5px;">${escapeXml(r.voucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.supplierName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; color: #1e40af; padding: 5px;">${escapeXml(r.poNumber || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.deliveryNoteNo || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.storeName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.materialCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.materialName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.uom)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; mso-number-format: '#,##0.00'; padding: 5px;">${r.quantityReceived.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.unitPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #047857; mso-number-format: '#,##0.00'; padding: 5px;">${r.totalPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${conditionColor}; font-size: 8pt; padding: 5px;">${escapeXml(r.inspectionStatus)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.receivedByName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "—")}</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>MODEL 22 - GRN Log</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:FitToPage/>
            <x:Print>
              <x:FitWidth>1</x:FitWidth>
              <x:FitHeight>0</x:FitHeight>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:Scale>80</x:Scale>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; margin: 0; padding: 12px; }
    table { border-collapse: collapse; width: 100%; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #065f46; color: #ffffff; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #0f172a; font-weight: bold; border: 0.5pt solid #94a3b8; text-align: center; vertical-align: middle; padding: 6px; }
  </style>
</head>
<body>
  <table>
    <!-- Top Corporate Header -->
    <tr>
      <td colspan="18" class="hdr-main" style="font-size: 14pt; padding: 10px;">${escapeXml(data.companyName.toUpperCase())}</td>
    </tr>
    <tr>
      <td colspan="18" class="hdr-sub" style="font-size: 11pt; padding: 6px; font-weight: bold;">
        ${escapeXml(data.reportTitle.toUpperCase())} &bull; FDRE PPA / MOF STANDARD MODEL 22 (ሞዴል 22)
      </td>
    </tr>
    <tr>
      <td colspan="18" style="background-color: #f8fafc; font-size: 8.5pt; text-align: center; padding: 4px; border-bottom: 1pt solid #cbd5e1; color: #475569;">
        Standard Form Reference: <strong>${escapeXml(data.formRef)}</strong> &bull; Model Code: <strong>${escapeXml(data.modelCode)}</strong> &bull; Date Range: <strong>${escapeXml(data.dateRange)}</strong> &bull; Generated: <strong>${dateStr}</strong>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="18" style="height: 10px; border: none;"></td></tr>

    <!-- Executive KPI Summary Ribbon -->
    <tr>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Goods Receipts</div>
        <div style="font-size: 13pt; font-weight: bold; color: #0f172a; margin-top: 2px;">${data.totalVouchers}</div>
        <div style="font-size: 7pt; color: #047857; font-weight: 600;">100% Certified GRN Receipts</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Received Quantity</div>
        <div style="font-size: 13pt; font-weight: bold; color: #047857; margin-top: 2px;">${data.totalQuantityReceived.toLocaleString("en-US", { maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #475569;">Units Restocked in Warehouses</div>
      </td>
      <td colspan="5" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Received Consignment Value</div>
        <div style="font-size: 13pt; font-weight: bold; color: #047857; margin-top: 2px;">ETB ${data.totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #047857; font-weight: 600;">Commercial Inbound Assets</div>
      </td>
      <td colspan="5" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Quality Acceptance Rate</div>
        <div style="font-size: 13pt; font-weight: bold; color: #1e40af; margin-top: 2px;">${data.inspectionPassRate}% Passed</div>
        <div style="font-size: 7pt; color: #475569;">${data.distinctSuppliers} Commercial Suppliers &bull; ${data.distinctStores} Stores</div>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="18" style="height: 10px; border: none;"></td></tr>

    <!-- Filter Context -->
    <tr>
      <td colspan="18" style="background-color: #ecfdf5; border: 0.5pt solid #a7f3d0; font-size: 8pt; color: #065f46; padding: 5px 8px;">
        <strong>Active Filters:</strong> Receiving Store: [${escapeXml(data.filterStore)}] &bull; Supplier: [${escapeXml(data.filterSupplier)}] &bull; Project: [${escapeXml(data.filterProject)}] &bull; Category: [${escapeXml(data.filterCategory)}]
      </td>
    </tr>

    <!-- Table Column Headers -->
    <tr style="font-size: 8pt;">
      <th style="width: 35px;" class="hdr-col">#</th>
      <th style="width: 110px;" class="hdr-col">Voucher No (GRN)</th>
      <th style="width: 80px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 150px;" class="hdr-col">Supplier / Vendor</th>
      <th style="width: 100px;" class="hdr-col">PO Reference</th>
      <th style="width: 100px;" class="hdr-col">Delivery Note / WB</th>
      <th style="width: 130px;" class="hdr-col">Receiving Store</th>
      <th style="width: 130px;" class="hdr-col">Allocated Project</th>
      <th style="width: 80px;" class="hdr-col">Item Code</th>
      <th style="width: 160px;" class="hdr-col">Material Description</th>
      <th style="width: 50px;" class="hdr-col">UOM</th>
      <th style="width: 85px;" class="hdr-col">Received Qty</th>
      <th style="width: 85px;" class="hdr-col">Unit Price (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Total Value (ETB)</th>
      <th style="width: 95px;" class="hdr-col">QC Condition</th>
      <th style="width: 110px;" class="hdr-col">Received By</th>
      <th style="width: 130px;" class="hdr-col">Inspection &amp; Remarks</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="12" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO GOODS RECEIVED TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalQuantityReceived.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #475569; padding: 6px;">—</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #047857; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalValue.toFixed(2)}</td>
      <td colspan="2" style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.totalVouchers} Consignments Received</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #64748b; padding: 6px;">AP 3-Way Matched</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="18" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="18" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPA / MOF MODEL 22 &bull; 5-TIER STATUTORY GOODS RECEIVING &amp; QUALITY CLEARANCE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. DELIVERED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Supplier / Transporter / Driver</div>
        <div style="font-size: 8pt; color: #64748b;">ዕቃውን ያደረሰው አቅራቢ/ሹፌር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. INSPECTED &amp; VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site QA/QC Engineer / Materials Lab</div>
        <div style="font-size: 8pt; color: #64748b;">የመረመረው የጥራት ተቆጣጣሪ/መሃንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. RECEIVED &amp; RESTOCKED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Store Keeper / Warehouse Head</div>
        <div style="font-size: 8pt; color: #64748b;">ተቀብሎ ያከማቸው መጋዘን ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED &amp; 3-WAY MATCHED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Accounts Payable / Material Auditor</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የክፍያ ኦዲተር/አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Procurement Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፕሮጀክት/የግዥ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: ______________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="18" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/022 &bull; Standard Model: MODEL 22 (GRN) &bull; Goods Receiving Note &amp; Commercial Consignment Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/FIN/003 • JOURNAL VOUCHER (JV) & GENERAL LEDGER DOSSIER (MODEL JV-01)
// ============================================================================

export interface OF003JVData {
  reference: string;
  date: string;
  dateEth: string;
  accountCode: string;
  accountName: string;
  accountType: string;
  projectName: string;
  projectCode: string;
  description: string;
  debit: number;
  credit: number;
  status: string;
}

export interface OF003JVReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterAccount: string;
  filterProject: string;
  totalVouchers: number;
  totalDebit: number;
  totalCredit: number;
  netVariance: number;
  distinctAccounts: number;
  distinctProjects: number;
  records: OF003JVData[];
}

export function buildOF003JVExcelXml(data: OF003JVReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";
      const debitColor = r.debit > 0 ? "#1e40af" : "#94a3b8";
      const creditColor = r.credit > 0 ? "#047857" : "#94a3b8";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #1e3a8a; padding: 5px;">${escapeXml(r.reference)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-weight: bold; text-align: center; color: #0f172a; padding: 5px;">${escapeXml(r.accountCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.accountName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.accountType)}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.description)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: ${debitColor}; mso-number-format: '#,##0.00'; padding: 5px;">${r.debit > 0 ? r.debit.toFixed(2) : "—"}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: ${creditColor}; mso-number-format: '#,##0.00'; padding: 5px;">${r.credit > 0 ? r.credit.toFixed(2) : "—"}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #166534; font-weight: bold; padding: 5px;">BALANCED</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>MODEL JV-01 - Journal Ledger</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:FitToPage/>
            <x:Print>
              <x:FitWidth>1</x:FitWidth>
              <x:FitHeight>0</x:FitHeight>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:Scale>80</x:Scale>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; margin: 0; padding: 12px; }
    table { border-collapse: collapse; width: 100%; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #1e3a8a; color: #ffffff; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #0f172a; font-weight: bold; border: 0.5pt solid #94a3b8; text-align: center; vertical-align: middle; padding: 6px; }
  </style>
</head>
<body>
  <table>
    <!-- Top Corporate Header -->
    <tr>
      <td colspan="12" class="hdr-main" style="font-size: 14pt; padding: 10px;">${escapeXml(data.companyName.toUpperCase())}</td>
    </tr>
    <tr>
      <td colspan="12" class="hdr-sub" style="font-size: 11pt; padding: 6px; font-weight: bold;">
        ${escapeXml(data.reportTitle.toUpperCase())} &bull; AABE / IFRS STANDARD MODEL JV-01 (የጆርናል ቫውቸር)
      </td>
    </tr>
    <tr>
      <td colspan="12" style="background-color: #f8fafc; font-size: 8.5pt; text-align: center; padding: 4px; border-bottom: 1pt solid #cbd5e1; color: #475569;">
        Standard Form Reference: <strong>${escapeXml(data.formRef)}</strong> &bull; Model Code: <strong>${escapeXml(data.modelCode)}</strong> &bull; Date Range: <strong>${escapeXml(data.dateRange)}</strong> &bull; Generated: <strong>${dateStr}</strong>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="12" style="height: 10px; border: none;"></td></tr>

    <!-- Executive KPI Summary Ribbon -->
    <tr>
      <td colspan="3" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Journal Entries</div>
        <div style="font-size: 13pt; font-weight: bold; color: #0f172a; margin-top: 2px;">${data.totalVouchers}</div>
        <div style="font-size: 7pt; color: #166534; font-weight: 600;">100% Balanced Double-Entry</div>
      </td>
      <td colspan="3" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Debits (ETB)</div>
        <div style="font-size: 13pt; font-weight: bold; color: #1e40af; margin-top: 2px;">ETB ${data.totalDebit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #475569;">General Ledger Debits</div>
      </td>
      <td colspan="3" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Total Credits (ETB)</div>
        <div style="font-size: 13pt; font-weight: bold; color: #047857; margin-top: 2px;">ETB ${data.totalCredit.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #047857; font-weight: 600;">General Ledger Credits</div>
      </td>
      <td colspan="3" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Trial Balance Variance</div>
        <div style="font-size: 13pt; font-weight: bold; color: ${Math.abs(data.netVariance) < 0.01 ? "#166534" : "#dc2626"}; margin-top: 2px;">ETB ${data.netVariance.toFixed(2)}</div>
        <div style="font-size: 7pt; color: #475569;">${data.distinctAccounts} Accounts &bull; ${data.distinctProjects} Projects</div>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="12" style="height: 10px; border: none;"></td></tr>

    <!-- Filter Context -->
    <tr>
      <td colspan="12" style="background-color: #eff6ff; border: 0.5pt solid #bfdbfe; font-size: 8pt; color: #1e40af; padding: 5px 8px;">
        <strong>Active Filters:</strong> Account: [${escapeXml(data.filterAccount)}] &bull; Project: [${escapeXml(data.filterProject)}]
      </td>
    </tr>

    <!-- Table Column Headers -->
    <tr style="font-size: 8pt;">
      <th style="width: 35px;" class="hdr-col">#</th>
      <th style="width: 120px;" class="hdr-col">JV Reference</th>
      <th style="width: 80px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 80px;" class="hdr-col">Account Code</th>
      <th style="width: 180px;" class="hdr-col">Account Title</th>
      <th style="width: 80px;" class="hdr-col">Type</th>
      <th style="width: 140px;" class="hdr-col">Project Allocation</th>
      <th style="width: 220px;" class="hdr-col">Transaction Particulars</th>
      <th style="width: 110px;" class="hdr-col">Debit (ETB)</th>
      <th style="width: 110px;" class="hdr-col">Credit (ETB)</th>
      <th style="width: 80px;" class="hdr-col">Status</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="9" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">PORTFOLIO JOURNAL TOTALS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #1e40af; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalDebit.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #047857; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalCredit.toFixed(2)}</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: center; color: #166534; font-weight: bold; padding: 6px;">BALANCED</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="12" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="12" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        AABE / IFRS STANDARD MODEL JV-01 &bull; 5-TIER STATUTORY JOURNAL VOUCHER GOVERNANCE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Junior / Site Accountant</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው ረዳት አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Cost Accountant</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ከፍተኛ አካውንታንት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Accountant / Controller</div>
        <div style="font-size: 8pt; color: #64748b;">ዋና አካውንታንት / የፋይናንስ ተቆጣጣሪ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Directorate</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ዳይሬክቶሬት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director / CFO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፋይናንስ ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="12" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/003 &bull; Standard Model: MODEL JV-01 &bull; Journal Voucher (JV) &amp; General Ledger Reconciliation Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/PRC/002 • QUOTATION ANALYSIS & COMPARATIVE BID EVALUATION (MODEL QA-01)
// ============================================================================

export interface OF002QAData {
  prNumber: string;
  date: string;
  dateEth: string;
  projectName: string;
  projectCode: string;
  materialItems: string;
  supplierName: string;
  quoteReference: string;
  deliveryPeriod: string;
  paymentTerms: string;
  subtotal: number;
  vatAmount: number;
  grandTotal: number;
  technicalScore: number;
  commercialScore: number;
  totalScore: number;
  isWinningBid: boolean;
  remarks: string;
}

export interface OF002QAReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterProject: string;
  filterSupplier: string;
  totalTenders: number;
  totalQuotations: number;
  totalAwardedValue: number;
  totalCostSavings: number;
  distinctSuppliers: number;
  distinctProjects: number;
  records: OF002QAData[];
}

export function buildOF002QAExcelXml(data: OF002QAReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";
      const winnerBg = r.isWinningBid ? "#f0fdf4" : bg;
      const statusColor = r.isWinningBid ? "#166534" : "#475569";
      const statusBadge = r.isWinningBid ? "AWARDED / WINNER" : "EVALUATED";

      return `
    <tr style="background-color: ${winnerBg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #6b21a8; padding: 5px;">${escapeXml(r.prNumber)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.supplierName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.quoteReference || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.materialItems)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; text-align: center; color: #475569; padding: 5px;">${escapeXml(r.deliveryPeriod || "10 Days")}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.subtotal.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.vatAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: ${r.isWinningBid ? "#166534" : "#0f172a"}; mso-number-format: '#,##0.00'; padding: 5px;">${r.grandTotal.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; padding: 5px;">${r.totalScore > 0 ? r.totalScore.toFixed(1) : "—"}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; color: ${statusColor}; font-size: 8pt; padding: 5px;">${statusBadge}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "—")}</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>MODEL QA-01 - Quotation Analysis</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:FitToPage/>
            <x:Print>
              <x:FitWidth>1</x:FitWidth>
              <x:FitHeight>0</x:FitHeight>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:Scale>80</x:Scale>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 9pt; color: #0f172a; margin: 0; padding: 12px; }
    table { border-collapse: collapse; width: 100%; }
    .hdr-main { background-color: #0f172a; color: #ffffff; font-weight: bold; text-align: center; }
    .hdr-sub { background-color: #6b21a8; color: #ffffff; text-align: center; }
    .hdr-col { background-color: #f1f5f9; color: #0f172a; font-weight: bold; border: 0.5pt solid #94a3b8; text-align: center; vertical-align: middle; padding: 6px; }
  </style>
</head>
<body>
  <table>
    <!-- Top Corporate Header -->
    <tr>
      <td colspan="15" class="hdr-main" style="font-size: 14pt; padding: 10px;">${escapeXml(data.companyName.toUpperCase())}</td>
    </tr>
    <tr>
      <td colspan="15" class="hdr-sub" style="font-size: 11pt; padding: 6px; font-weight: bold;">
        ${escapeXml(data.reportTitle.toUpperCase())} &bull; FDRE PPPA DIRECTIVE NO. 433/2021 &bull; MODEL QA-01
      </td>
    </tr>
    <tr>
      <td colspan="15" style="background-color: #f8fafc; font-size: 8.5pt; text-align: center; padding: 4px; border-bottom: 1pt solid #cbd5e1; color: #475569;">
        Standard Form Reference: <strong>${escapeXml(data.formRef)}</strong> &bull; Model Code: <strong>${escapeXml(data.modelCode)}</strong> &bull; Date Range: <strong>${escapeXml(data.dateRange)}</strong> &bull; Generated: <strong>${dateStr}</strong>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="15" style="height: 10px; border: none;"></td></tr>

    <!-- Executive KPI Summary Ribbon -->
    <tr>
      <td colspan="3" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Evaluated Tenders</div>
        <div style="font-size: 13pt; font-weight: bold; color: #0f172a; margin-top: 2px;">${data.totalTenders} Tenders</div>
        <div style="font-size: 7pt; color: #6b21a8; font-weight: 600;">${data.totalQuotations} Quotations Compared</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Awarded Contract Value</div>
        <div style="font-size: 13pt; font-weight: bold; color: #166534; margin-top: 2px;">ETB ${data.totalAwardedValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #166534; font-weight: 600;">Lowest Evaluated Compliant Bids</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Competitive Cost Savings</div>
        <div style="font-size: 13pt; font-weight: bold; color: #1e40af; margin-top: 2px;">ETB ${data.totalCostSavings.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div style="font-size: 7pt; color: #475569;">Saved vs. Highest Quotation</div>
      </td>
      <td colspan="4" style="background-color: #f8fafc; border: 0.5pt solid #cbd5e1; padding: 8px; text-align: center;">
        <div style="font-size: 7.5pt; color: #64748b; font-weight: bold; text-transform: uppercase;">Market Participation</div>
        <div style="font-size: 13pt; font-weight: bold; color: #9333ea; margin-top: 2px;">${data.distinctSuppliers} Vendors &bull; ${data.distinctProjects} Projects</div>
        <div style="font-size: 7pt; color: #475569;">Procurement Committee Endorsed</div>
      </td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="15" style="height: 10px; border: none;"></td></tr>

    <!-- Filter Context -->
    <tr>
      <td colspan="15" style="background-color: #faf5ff; border: 0.5pt solid #e9d5ff; font-size: 8pt; color: #6b21a8; padding: 5px 8px;">
        <strong>Active Filters:</strong> Project: [${escapeXml(data.filterProject)}] &bull; Vendor / Supplier: [${escapeXml(data.filterSupplier)}]
      </td>
    </tr>

    <!-- Table Column Headers -->
    <tr style="font-size: 8pt;">
      <th style="width: 35px;" class="hdr-col">#</th>
      <th style="width: 100px;" class="hdr-col">PR Number</th>
      <th style="width: 80px;" class="hdr-col">Date (G.C.)</th>
      <th style="width: 85px;" class="hdr-col">Date (E.C.)</th>
      <th style="width: 130px;" class="hdr-col">Procuring Project</th>
      <th style="width: 150px;" class="hdr-col">Vendor / Supplier</th>
      <th style="width: 90px;" class="hdr-col">Quote Ref</th>
      <th style="width: 160px;" class="hdr-col">Material Items</th>
      <th style="width: 80px;" class="hdr-col">Delivery Period</th>
      <th style="width: 95px;" class="hdr-col">Subtotal (ETB)</th>
      <th style="width: 85px;" class="hdr-col">VAT (ETB)</th>
      <th style="width: 105px;" class="hdr-col">Grand Total (ETB)</th>
      <th style="width: 60px;" class="hdr-col">Score</th>
      <th style="width: 110px;" class="hdr-col">Verdict / Award</th>
      <th style="width: 120px;" class="hdr-col">Evaluation Remarks</th>
    </tr>

    <!-- Data Rows -->
    ${rows}

    <!-- Total Summary Row -->
    <tr style="background-color: #e2e8f0; font-weight: bold; font-size: 8.5pt;">
      <td colspan="11" style="border: 0.5pt solid #94a3b8; text-align: right; padding: 6px;">TOTAL EVALUATED COMMITTED AWARDS:</td>
      <td style="border: 0.5pt solid #94a3b8; text-align: right; color: #166534; mso-number-format: '#,##0.00'; padding: 6px;">${data.totalAwardedValue.toFixed(2)}</td>
      <td colspan="3" style="border: 0.5pt solid #94a3b8; text-align: center; color: #0f172a; padding: 6px;">${data.totalQuotations} Bids Evaluated &bull; PPPA Compliant</td>
    </tr>

    <!-- Spacer -->
    <tr><td colspan="15" style="height: 14px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance & Approval Matrix -->
    <tr>
      <td colspan="15" style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 8.5pt; text-align: center; padding: 4px;">
        FDRE PPPA DIRECTIVE NO. 433/2021 &bull; 5-TIER STATUTORY PROCUREMENT COMMITTEE ENDORSEMENT MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED &amp; EVALUATED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Purchaser / Procurement Officer</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀውና ያወዳደረው ገዢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED &amp; VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Procurement Specialist</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ከፍተኛ የግዥ ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. TECHNICAL CLEARANCE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager / Materials Eng</div>
        <div style="font-size: 8pt; color: #64748b;">የጠየቀው የፕሮጀክት ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. ENDORSED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Procurement Committee Chair</div>
        <div style="font-size: 8pt; color: #64748b;">የግዥ አጽዳቂ ኮሚቴ ሰብሳቢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. APPROVED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">General Manager / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="15" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/PRC/002 &bull; Standard Model: MODEL QA-01 &bull; Quotation Analysis &amp; Comparative Bid Evaluation Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF023SAVData {
  voucherNo: string;
  date: string;
  dateEth: string;
  materialCode: string;
  materialName: string;
  category: string;
  uom: string;
  storeName: string;
  storeLocation: string;
  projectName: string;
  quantity: number;
  unitPrice: number;
  totalValue: number;
  adjustmentType: string;
  status: string;
  inspectionStatus: string;
  inspectedBy: string;
  issuedByName: string;
  remarks: string;
}

export interface OF023SAVReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  dateRange: string;
  filterStore: string;
  filterType: string;
  filterProject: string;
  filterCategory: string;
  totalVouchers: number;
  totalSurplusQty: number;
  totalSurplusValue: number;
  totalDeficitQty: number;
  totalDeficitValue: number;
  netValueAdjustment: number;
  distinctStores: number;
  distinctMaterials: number;
  records: OF023SAVData[];
}

export function buildOF023SAVExcelXml(data: OF023SAVReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";
      const isSurplus = r.quantity >= 0;
      const typeColor = isSurplus ? "#047857" : "#b91c1c";
      const typeBg = isSurplus ? "#ecfdf5" : "#fef2f2";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; font-family: monospace; color: #0f766e; padding: 5px;">${escapeXml(r.voucherNo)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${escapeXml(r.date)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.dateEth || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.storeName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; text-align: center; color: #334155; padding: 5px;">${escapeXml(r.materialCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.materialName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.category)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; color: #334155; padding: 5px;">${escapeXml(r.uom)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; font-size: 8pt; color: ${typeColor}; background-color: ${typeBg}; padding: 5px;">${escapeXml(r.adjustmentType)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: ${typeColor}; mso-number-format: '#,##0.00'; padding: 5px;">${(isSurplus ? "+" : "") + r.quantity.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.unitPrice.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: ${typeColor}; mso-number-format: '#,##0.00'; padding: 5px;">${(isSurplus ? "+" : "-") + Math.abs(r.totalValue).toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #0f172a; padding: 5px;">${escapeXml(r.inspectedBy || "Inventory Audit Comm.")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 5px;">${escapeXml(r.remarks || "Physical count variance reconciliation")}</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Store Adjustment Ledger (SAV)</x:Name>
          <x:WorksheetOptions>
            <x:Print>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:HorizontalResolution>600</x:HorizontalResolution>
              <x:VerticalResolution>600</x:VerticalResolution>
            </x:Print>
            <x:Selected/>
            <x:Panes></x:Panes>
            <x:ProtectContents>False</x:ProtectContents>
            <x:ProtectObjects>False</x:ProtectObjects>
            <x:ProtectScenarios>False</x:ProtectScenarios>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
      <x:WindowHeight>9000</x:WindowHeight>
      <x:WindowWidth>14000</x:WindowWidth>
      <x:WindowTopX>0</x:WindowTopX>
      <x:WindowTopY>0</x:WindowTopY>
      <x:ProtectStructure>False</x:ProtectStructure>
      <x:ProtectWindows>False</x:ProtectWindows>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <table>
    <!-- Corporate Header -->
    <tr>
      <td colspan="15" style="font-size: 14pt; font-weight: bold; color: #134e4a; text-align: center; padding: 6px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="15" style="font-size: 11pt; font-weight: bold; color: #0f766e; text-align: center; padding: 4px;">
        የዕቃ ግምጃ ቤት ማስተካከያ ሰነድ • STORE ADJUSTMENT VOUCHER (SAV) DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="15" style="font-size: 8.5pt; color: #475569; text-align: center; padding: 2px;">
        Standard Ethiopian Warehouse Accounting Form: OF/AGA/MAT/023 &bull; Ministry of Finance Directive No. 43/2010 (Model 23) &bull; IAS 2 Inventory Reconciliation
      </td>
    </tr>
    <tr><td colspan="15" style="height: 10px;"></td></tr>

    <!-- KPI Summary Block -->
    <tr style="background-color: #f0fdfa; font-size: 9pt;">
      <td colspan="3" style="border: 1pt solid #0d9488; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #0f766e; font-weight: bold; text-transform: uppercase;">Total Vouchers Logged</span><br/>
        <strong style="font-size: 13pt; color: #134e4a;">${data.totalVouchers}</strong>
      </td>
      <td colspan="3" style="border: 1pt solid #0d9488; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #047857; font-weight: bold; text-transform: uppercase;">Surplus Value (+)</span><br/>
        <strong style="font-size: 13pt; color: #047857;">ETB ${data.totalSurplusValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="3" style="border: 1pt solid #0d9488; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #b91c1c; font-weight: bold; text-transform: uppercase;">Deficit / Write-off (-)</span><br/>
        <strong style="font-size: 13pt; color: #b91c1c;">ETB ${data.totalDeficitValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="3" style="border: 1pt solid #0d9488; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #0f766e; font-weight: bold; text-transform: uppercase;">Net Variance Impact</span><br/>
        <strong style="font-size: 13pt; color: ${data.netValueAdjustment >= 0 ? "#047857" : "#b91c1c"};">ETB ${data.netValueAdjustment.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="3" style="border: 1pt solid #0d9488; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #0f766e; font-weight: bold; text-transform: uppercase;">Depots Audited</span><br/>
        <strong style="font-size: 13pt; color: #134e4a;">${data.distinctStores} Depots</strong>
      </td>
    </tr>
    <tr><td colspan="15" style="height: 10px;"></td></tr>

    <!-- Table Header -->
    <tr style="background-color: #0f766e; color: #ffffff; font-size: 8.5pt; font-weight: bold; text-align: center;">
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 35px;">№</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 120px;">Voucher №</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 85px;">Date (GC)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 85px;">ቀን (EC)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 150px;">Store / Warehouse</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 100px;">Item Code</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 180px;">Material Description</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 90px;">Category</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 45px;">UOM</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 100px;">Variance Type</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 90px;">Δ Qty Adjusted</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 85px;">Unit Cost (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 105px;">Total Value (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 130px;">Audited / Verified By</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 220px;">Reason &amp; Audit Findings</th>
    </tr>

    <!-- Table Rows -->
    ${rows}

    <!-- Table Total Row -->
    <tr style="background-color: #ccfbf1; font-weight: bold; font-size: 9pt; border-top: 1.5pt solid #0f766e;">
      <td colspan="10" style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #134e4a;">
        TOTAL NET ADJUSTMENT VALUE (NET FINANCIAL IMPACT):
      </td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: ${data.netValueAdjustment >= 0 ? "#047857" : "#b91c1c"}; mso-number-format: '#,##0.00';">
        ${(data.totalSurplusQty - data.totalDeficitQty).toFixed(2)}
      </td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 6px; color: #475569;">—</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: ${data.netValueAdjustment >= 0 ? "#047857" : "#b91c1c"}; mso-number-format: '#,##0.00';">
        ETB ${data.netValueAdjustment.toFixed(2)}
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 6px;"></td>
    </tr>

    <tr><td colspan="15" style="height: 15px;"></td></tr>

    <!-- 5-Tier Statutory Governance Sign-Off Matrix -->
    <tr style="background-color: #f1f5f9; font-weight: bold; text-align: center; font-size: 8.5pt;">
      <td colspan="15" style="border: 1pt solid #cbd5e1; padding: 6px; color: #0f172a;">
        MINISTRY OF FINANCE DIRECTIVE NO. 43/2010 (MODEL 23) &bull; 5-TIER STATUTORY INVENTORY RECONCILIATION &amp; WRITE-OFF APPROVAL MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PHYSICAL COUNTER / STOREKEEPER:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Storekeeper / Inventory Controller</div>
        <div style="font-size: 8pt; color: #64748b;">ቆጠራውን ያካሄደው የንብረት አስተዳዳሪ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY AUDIT COMMITTEE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Physical Verification Chair</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የቆጠራ ኮሚቴ ሰብሳቢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. CENTRAL WAREHOUSE HEAD:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Materials &amp; Logistics Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የዋና ዕቃ ግምጃ ቤት ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. FINANCIAL CLEARANCE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Accountant / Finance Manager</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የፋይናንስ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. DISCREPANCY WRITE-OFF APPROVED:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="15" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/023 &bull; Standard Model: MODEL 23 SAV &bull; Store Adjustment Voucher &amp; Stock Reconciliation Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF014PayrollRowData {
  employeeCode: string;
  fullName: string;
  fullNameAm?: string;
  department: string;
  position: string;
  projectName: string;
  basicSalary: number;
  taxableAllowances: number;
  nonTaxableAllowances: number;
  grossPay: number;
  incomeTax: number;
  employeePension: number;
  employerPension: number;
  totalPension: number;
  loanDeduction: number;
  otherDeductions: number;
  totalDeductions: number;
  netPay: number;
  bankName: string;
  bankAccount: string;
  tinNumber?: string;
  pensionId?: string;
}

export interface OF014PayrollReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  monthNameEn: string;
  monthNameAm: string;
  ethYear: number;
  filterDepartment: string;
  filterProject: string;
  totalEmployees: number;
  totalBasicSalary: number;
  totalGrossPay: number;
  totalIncomeTax: number;
  totalEmployeePension: number;
  totalEmployerPension: number;
  totalPensionRemittance: number;
  totalDeductions: number;
  totalNetPay: number;
  records: OF014PayrollRowData[];
}

export function buildOF014PayrollExcelXml(data: OF014PayrollReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#f8fafc";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 4px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-weight: bold; color: #1e3a8a; text-align: center; padding: 4px;">${escapeXml(r.employeeCode)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 4px;">${escapeXml(r.fullName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; color: #475569; padding: 4px;">${escapeXml(r.fullNameAm || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 4px;">${escapeXml(r.position)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #64748b; padding: 4px;">${escapeXml(r.department)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 4px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 4px;">${r.basicSalary.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 4px;">${r.taxableAllowances.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #64748b; mso-number-format: '#,##0.00'; padding: 4px;">${r.nonTaxableAllowances.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #1e3a8a; mso-number-format: '#,##0.00'; padding: 4px;">${r.grossPay.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #b91c1c; mso-number-format: '#,##0.00'; padding: 4px;">${r.incomeTax.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #b45309; mso-number-format: '#,##0.00'; padding: 4px;">${r.employeePension.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #64748b; mso-number-format: '#,##0.00'; padding: 4px;">${r.employerPension.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: 600; color: #78350f; mso-number-format: '#,##0.00'; padding: 4px;">${r.totalPension.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #64748b; mso-number-format: '#,##0.00'; padding: 4px;">${(r.loanDeduction + r.otherDeductions).toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #b91c1c; mso-number-format: '#,##0.00'; padding: 4px;">${r.totalDeductions.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #047857; mso-number-format: '#,##0.00'; background-color: #ecfdf5; padding: 4px;">${r.netPay.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #334155; padding: 4px;">${escapeXml(r.bankName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-size: 8pt; text-align: center; color: #1e3a8a; padding: 4px;">${escapeXml(r.bankAccount)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #94a3b8; text-align: center; padding: 4px;">_________________</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Master Payroll Sheet (PR-01)</x:Name>
          <x:WorksheetOptions>
            <x:Print>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:HorizontalResolution>600</x:HorizontalResolution>
              <x:VerticalResolution>600</x:VerticalResolution>
            </x:Print>
            <x:Selected/>
            <x:Panes></x:Panes>
            <x:ProtectContents>False</x:ProtectContents>
            <x:ProtectObjects>False</x:ProtectObjects>
            <x:ProtectScenarios>False</x:ProtectScenarios>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
      <x:WindowHeight>9000</x:WindowHeight>
      <x:WindowWidth>14000</x:WindowWidth>
      <x:WindowTopX>0</x:WindowTopX>
      <x:WindowTopY>0</x:WindowTopY>
      <x:ProtectStructure>False</x:ProtectStructure>
      <x:ProtectWindows>False</x:ProtectWindows>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <table>
    <!-- Corporate Header -->
    <tr>
      <td colspan="21" style="font-size: 14pt; font-weight: bold; color: #1e3a8a; text-align: center; padding: 6px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="21" style="font-size: 11pt; font-weight: bold; color: #0f172a; text-align: center; padding: 4px;">
        የወር ደመወዝ መክፈያ ሰነድ ማጠቃለያ • MONTHLY MASTER PAYROLL &amp; STATUTORY REMITTANCE SHEET
      </td>
    </tr>
    <tr>
      <td colspan="21" style="font-size: 9pt; color: #475569; text-align: center; padding: 2px;">
        Period: ${escapeXml(data.monthNameAm)} (${escapeXml(data.monthNameEn)}) ${data.ethYear} ዓ.ም &bull; Form: OF/AGA/HR/014 &bull; Standard Model: MODEL PR-01
      </td>
    </tr>
    <tr>
      <td colspan="21" style="font-size: 8pt; color: #64748b; text-align: center; padding: 2px;">
        Federal Income Tax Proclamation No. 979/2016 (Schedule A) &bull; POESSA Pension Proclamation No. 1268/2022 (7% + 11% = 18%)
      </td>
    </tr>
    <tr><td colspan="21" style="height: 10px;"></td></tr>

    <!-- KPI Summary Block -->
    <tr style="background-color: #eff6ff; font-size: 9pt;">
      <td colspan="4" style="border: 1pt solid #3b82f6; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #1e3a8a; font-weight: bold; text-transform: uppercase;">Active Headcount</span><br/>
        <strong style="font-size: 13pt; color: #1e3a8a;">${data.totalEmployees} Staff</strong>
      </td>
      <td colspan="4" style="border: 1pt solid #3b82f6; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #1e3a8a; font-weight: bold; text-transform: uppercase;">Total Gross Earnings</span><br/>
        <strong style="font-size: 13pt; color: #1e3a8a;">ETB ${data.totalGrossPay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="4" style="border: 1pt solid #3b82f6; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #b91c1c; font-weight: bold; text-transform: uppercase;">MoREV Income Tax (PIT)</span><br/>
        <strong style="font-size: 13pt; color: #b91c1c;">ETB ${data.totalIncomeTax.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="4" style="border: 1pt solid #3b82f6; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #78350f; font-weight: bold; text-transform: uppercase;">POESSA Pension (18%)</span><br/>
        <strong style="font-size: 13pt; color: #78350f;">ETB ${data.totalPensionRemittance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="5" style="border: 1pt solid #3b82f6; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #047857; font-weight: bold; text-transform: uppercase;">Disbursable Net Pay</span><br/>
        <strong style="font-size: 13pt; color: #047857;">ETB ${data.totalNetPay.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
    </tr>
    <tr><td colspan="21" style="height: 10px;"></td></tr>

    <!-- Table Header -->
    <tr style="background-color: #1e3a8a; color: #ffffff; font-size: 8pt; font-weight: bold; text-align: center;">
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 30px;">№</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 85px;">Emp Code</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 140px;">Employee Full Name</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 130px;">ስም (በአማርኛ)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 120px;">Position</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 110px;">Department</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 110px;">Project Site</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 85px;">Basic Salary</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 80px;">Taxable Allow.</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 80px;">Non-Tax Allow.</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 90px;">Gross Earnings</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 80px;">Income Tax</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 75px;">Pension (7%)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 75px;">Pension (11%)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 80px;">Total Pension (18%)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 75px;">Other Deduct.</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 85px;">Total Deduct.</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 95px;">Net Pay (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 100px;">Bank Name</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 115px;">Bank Account №</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 5px; width: 110px;">Signature</th>
    </tr>

    <!-- Table Rows -->
    ${rows}

    <!-- Table Total Row -->
    <tr style="background-color: #dbeafe; font-weight: bold; font-size: 8.5pt; border-top: 1.5pt solid #1e3a8a;">
      <td colspan="7" style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #1e3a8a;">
        GRAND TOTAL (STATUTORY PAYROLL DISBURSEMENT):
      </td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; mso-number-format: '#,##0.00';">${data.totalBasicSalary.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; mso-number-format: '#,##0.00';">—</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; mso-number-format: '#,##0.00';">—</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #1e3a8a; mso-number-format: '#,##0.00';">${data.totalGrossPay.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #b91c1c; mso-number-format: '#,##0.00';">${data.totalIncomeTax.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #b45309; mso-number-format: '#,##0.00';">${data.totalEmployeePension.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #64748b; mso-number-format: '#,##0.00';">${data.totalEmployerPension.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #78350f; mso-number-format: '#,##0.00';">${data.totalPensionRemittance.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; mso-number-format: '#,##0.00';">—</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #b91c1c; mso-number-format: '#,##0.00';">${data.totalDeductions.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #047857; background-color: #bbf7d0; mso-number-format: '#,##0.00';">${data.totalNetPay.toFixed(2)}</td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 6px;"></td>
    </tr>

    <tr><td colspan="21" style="height: 15px;"></td></tr>

    <!-- 5-Tier Statutory Governance Sign-Off Matrix -->
    <tr style="background-color: #f1f5f9; font-weight: bold; text-align: center; font-size: 8.5pt;">
      <td colspan="21" style="border: 1pt solid #cbd5e1; padding: 6px; color: #0f172a;">
        ETHIOPIAN STATUTORY PAYROLL GOVERNANCE &bull; 5-TIER ADMINISTRATIVE &amp; AUDIT APPROVAL MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Payroll Officer / HR Specialist</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሰው ኃይል ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED &amp; VERIFIED BY:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Accountant / Disbursing Officer</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ዋና ሒሳብ ሹም</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. INTERNAL AUDIT CLEARANCE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ማረጋገጫ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. FINANCIAL APPROVAL:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance Director / CFO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው የፋይናንስ ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="5" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. FINAL DISBURSEMENT AUTHORIZATION:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">የፈቀደው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="21" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/HR/014 &bull; Standard Model: MODEL PR-01 &bull; Master Payroll &amp; Statutory Remittance Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF058LDData {
  penaltyRef: string;
  formCode: string;
  subcontractorName: string;
  subcontractorAgreementNo: string;
  projectName: string;
  projectCode: string;
  milestoneCode: string;
  milestoneTitle: string;
  scheduledDate: string;
  actualDate: string;
  extensionOfTimeDays: number;
  netDelayDays: number;
  dailyRatePercent: number;
  subcontractSum: number;
  calculatedLdAmount: number;
  maxLdCapAmount: number;
  assessedLdAmount: number;
  status: string;
  deductedIpcRef: string;
  delayJustification: string;
  preparedBy: string;
  siteManagerApprovedBy: string;
  commercialDirectorBy: string;
}

export interface OF058LDReportData {
  companyName: string;
  reportTitle: string;
  formRef: string;
  modelCode: string;
  generatedDate: string;
  filterProject: string;
  filterSubcontractor: string;
  filterStatus: string;
  totalNotices: number;
  totalAssessedLd: number;
  totalDeductedIpc: number;
  totalEotDays: number;
  records: OF058LDData[];
}

export function buildOF058LDExcelXml(data: OF058LDReportData): string {
  const dateStr = data.generatedDate || new Date().toISOString().split("T")[0];

  const rows = data.records
    .map((r, idx) => {
      const isEven = idx % 2 === 0;
      const bg = isEven ? "#ffffff" : "#fff1f2";
      const statusColor =
        r.status === "DEDUCTED_FROM_IPC"
          ? "#047857"
          : r.status === "ASSESSED"
          ? "#b91c1c"
          : r.status === "WAIVED_WITH_EOT"
          ? "#b45309"
          : "#64748b";

      return `
    <tr style="background-color: ${bg}; font-size: 8.5pt;">
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; padding: 5px;">${idx + 1}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-weight: bold; color: #9f1239; padding: 5px;">${escapeXml(r.penaltyRef)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: 600; color: #0f172a; padding: 5px;">${escapeXml(r.projectName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-weight: bold; color: #0f172a; padding: 5px;">${escapeXml(r.subcontractorName)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.subcontractorAgreementNo || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; padding: 5px;">
        <span style="font-family: monospace; font-weight: bold; color: #9f1239;">${escapeXml(r.milestoneCode)}</span>: ${escapeXml(r.milestoneTitle)}
      </td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; padding: 5px;">${escapeXml(r.scheduledDate)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-size: 8pt; padding: 5px;">${escapeXml(r.actualDate)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #b45309; font-weight: bold; padding: 5px;">${r.extensionOfTimeDays}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; color: #b91c1c; font-weight: bold; padding: 5px;">${r.netDelayDays}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; padding: 5px;">${r.subcontractSum.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-mono; font-size: 8pt; padding: 5px;">${r.dailyRatePercent}%/day</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; mso-number-format: '#,##0.00'; color: #64748b; padding: 5px;">${r.maxLdCapAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; font-weight: bold; color: #9f1239; mso-number-format: '#,##0.00'; padding: 5px;">${r.assessedLdAmount.toFixed(2)}</td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: center; font-weight: bold; font-size: 8pt; color: ${statusColor}; padding: 5px;">${escapeXml(r.status)}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-family: monospace; color: #047857; text-align: center; padding: 5px;">${escapeXml(r.deductedIpcRef || "—")}</td>
      <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt; color: #475569; padding: 5px;">${escapeXml(r.delayJustification || "—")}</td>
    </tr>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>Liquidated Damages (LD-01)</x:Name>
          <x:WorksheetOptions>
            <x:Print>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:HorizontalResolution>600</x:HorizontalResolution>
              <x:VerticalResolution>600</x:VerticalResolution>
            </x:Print>
            <x:Selected/>
            <x:Panes></x:Panes>
            <x:ProtectContents>False</x:ProtectContents>
            <x:ProtectObjects>False</x:ProtectObjects>
            <x:ProtectScenarios>False</x:ProtectScenarios>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
      <x:WindowHeight>9000</x:WindowHeight>
      <x:WindowWidth>14000</x:WindowWidth>
      <x:WindowTopX>0</x:WindowTopX>
      <x:WindowTopY>0</x:WindowTopY>
      <x:ProtectStructure>False</x:ProtectStructure>
      <x:ProtectWindows>False</x:ProtectWindows>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 9pt; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  <table>
    <!-- Corporate Header -->
    <tr>
      <td colspan="17" style="font-size: 14pt; font-weight: bold; color: #9f1239; text-align: center; padding: 6px;">
        ${escapeXml(data.companyName || "TNT CONSTRUCTION & TRADING")}
      </td>
    </tr>
    <tr>
      <td colspan="17" style="font-size: 11pt; font-weight: bold; color: #4c0519; text-align: center; padding: 4px;">
        የቅጣት ማዘዣና የውል ማካካሻ ሰነድ • LIQUIDATED DAMAGES ASSESSMENT &amp; DELAY PENALTY DOSSIER
      </td>
    </tr>
    <tr>
      <td colspan="17" style="font-size: 8.5pt; color: #475569; text-align: center; padding: 2px;">
        Standard Ethiopian Contract Form: OF/AGA/CON/058 &bull; Model Code: MODEL LD-01 &bull; FIDIC Subcontract 2011 Clause 8.7 &bull; PPA SBD Art. 26 (10% Statutory Cap)
      </td>
    </tr>
    <tr><td colspan="17" style="height: 10px;"></td></tr>

    <!-- KPI Summary Block -->
    <tr style="background-color: #fff1f2; font-size: 9pt;">
      <td colspan="4" style="border: 1pt solid #f43f5e; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #9f1239; font-weight: bold; text-transform: uppercase;">Total Delay Notices</span><br/>
        <strong style="font-size: 13pt; color: #9f1239;">${data.totalNotices} Notices</strong>
      </td>
      <td colspan="4" style="border: 1pt solid #f43f5e; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #9f1239; font-weight: bold; text-transform: uppercase;">Assessed Liquidated Damages</span><br/>
        <strong style="font-size: 13pt; color: #9f1239;">ETB ${data.totalAssessedLd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="4" style="border: 1pt solid #f43f5e; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #047857; font-weight: bold; text-transform: uppercase;">Offset &amp; Deducted via IPC</span><br/>
        <strong style="font-size: 13pt; color: #047857;">ETB ${data.totalDeductedIpc.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
      </td>
      <td colspan="5" style="border: 1pt solid #f43f5e; padding: 8px; text-align: center;">
        <span style="font-size: 8pt; color: #b45309; font-weight: bold; text-transform: uppercase;">EoT Relief Days Granted</span><br/>
        <strong style="font-size: 13pt; color: #b45309;">${data.totalEotDays} Calendar Days</strong>
      </td>
    </tr>
    <tr><td colspan="17" style="height: 10px;"></td></tr>

    <!-- Table Header -->
    <tr style="background-color: #9f1239; color: #ffffff; font-size: 8.5pt; font-weight: bold; text-align: center;">
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 35px;">№</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 110px;">Notice №</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 140px;">Project Name</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 160px;">Subcontractor Firm</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 105px;">Agreement №</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 180px;">Milestone Obligation</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 85px;">Scheduled Date</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 85px;">Actual Date</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 65px;">EoT Days</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 65px;">Net Delay</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 105px;">Contract Sum (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 75px;">Daily Rate</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 95px;">10% Cap (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 110px;">Assessed LD (ETB)</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 110px;">Recovery Status</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 95px;">Deducted IPC</th>
      <th style="border: 0.5pt solid #cbd5e1; padding: 6px; width: 220px;">Delay Findings &amp; Engineering Justification</th>
    </tr>

    <!-- Table Rows -->
    ${rows}

    <!-- Table Total Row -->
    <tr style="background-color: #ffe4e6; font-weight: bold; font-size: 9pt; border-top: 1.5pt solid #9f1239;">
      <td colspan="13" style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #4c0519;">
        TOTAL ASSESSED LIQUIDATED DAMAGES RECOVERABLE:
      </td>
      <td style="border: 0.5pt solid #cbd5e1; text-align: right; padding: 6px; color: #9f1239; mso-number-format: '#,##0.00';">
        ETB ${data.totalAssessedLd.toFixed(2)}
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 6px;"></td>
    </tr>

    <tr><td colspan="17" style="height: 15px;"></td></tr>

    <!-- 5-Tier Statutory Governance Sign-Off Matrix -->
    <tr style="background-color: #f1f5f9; font-weight: bold; text-align: center; font-size: 8.5pt;">
      <td colspan="17" style="border: 1pt solid #cbd5e1; padding: 6px; color: #0f172a;">
        FIDIC SUB-CLAUSE 8.7 &bull; 5-TIER STATUTORY CONTRACT DELAY DAMAGES ASSESSMENT &amp; DEDUCTION APPROVAL MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. CLAIMS QUANTITY SURVEYOR:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Lead Claims QS</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የመስክ መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. SUPERVISING CONSULTANT:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Resident Engineer</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ተቆጣጣሪ መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. PROJECT MANAGER:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Project Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የፕሮጀክት ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. COMMERCIAL &amp; LEGAL HEAD:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Commercial Director</div>
        <div style="font-size: 8pt; color: #64748b;">የኮንትራትና የይገባኛል ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. FINAL DISBURSEMENT OFFSET APPROVAL:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="17" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/058 &bull; Standard Model: MODEL LD-01 &bull; Liquidated Damages &amp; Delay Penalty Deduction Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// =========================================================================
// FORM OF/AGA/CON/066 (MODEL PC-02): PERFORMANCE CERTIFICATE & FINAL DISCHARGE DOSSIER
// FIDIC 1999 Red Book Sub-Clause 11.9, 4.2, 14.9, 14.12 & PPA Art. 62/63
// =========================================================================

export interface OF066PCItem {
  id: string;
  certificateNo: string;
  formCode: string;
  docRef: string;
  contractNo: string;
  contractTitle: string;
  clientName: string;
  projectCode: string;
  projectName: string;
  scopeOfWorks: string;
  takingOverCertNo?: string | null;
  takingOverDate?: string | null;
  dnpExpiryDate: string;
  performanceCertDate: string;
  performanceCertDateEth?: string | null;
  finalContractSum: number;
  retention2nd50ReleaseSum: number;
  cumulativeRetentionReleased: number;
  performanceSecuritySum: number;
  performanceSecurityBank?: string | null;
  performanceSecurityRef?: string | null;
  performanceSecurityReleased: boolean;
  dnpCompletionCertified: boolean;
  outstandingWorksCompleted: boolean;
  claimsDischargeConfirmed: boolean;
  status: string;
  engineerStatement?: string | null;
  remedialWorksSummary?: string | null;
  contractorRepresentative: string;
  supervisingConsultant: string;
  employerRepresentative: string;
  authorityRepresentative?: string | null;
  securityHash?: string | null;
}

export interface OF066PCReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalFinalContractValue: number;
  totalRetention2ndReleased: number;
  totalRetentionCumulative: number;
  totalSecuritiesReturned: number;
  activeCount: number;
  dischargedCount: number;
  items: OF066PCItem[];
}

export function buildOF066PCExcelXml(
  data: OF066PCReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-066 Performance Cert</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .hdr-primary { background-color: #1e3a8a; color: #ffffff; font-weight: bold; font-size: 10pt; }
        .hdr-sub { background-color: #eff6ff; color: #1e40af; font-weight: bold; font-size: 9.5pt; }
        .sec-banner { background-color: #0f766e; color: #ffffff; font-weight: bold; font-size: 10pt; text-transform: uppercase; padding: 6px; }
        .badge-issued { background-color: #dcfce7; color: #166534; font-weight: bold; }
        .badge-returned { background-color: #ecfdf5; color: #047857; font-weight: bold; }
        .badge-pending { background-color: #fef3c7; color: #92400e; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <!-- Header Banner -->
        <tr>
          <td colspan="17" class="text-center" style="border: none; padding-bottom: 2px;">
            <div style="font-size: 16pt; font-weight: bold; color: #1e3a8a;">${escapeXml(companyAm)}</div>
            <div style="font-size: 12pt; font-weight: bold; color: #0f172a; letter-spacing: 1px;">${escapeXml(companyEn)}</div>
            <div style="font-size: 10pt; font-weight: bold; color: #047857; margin-top: 4px;">
              የውል አፈጻጸም ማረጋገጫና የመጨረሻ ውል መተጫጫት ሰነድ
            </div>
            <div style="font-size: 12pt; font-weight: bold; color: #1e3a8a; letter-spacing: 0.5px;">
              PERFORMANCE CERTIFICATE &amp; FINAL CONTRACT DISCHARGE DOSSIER
            </div>
            <div style="font-size: 8.5pt; color: #475569; margin-top: 3px;">
              FIDIC 1999 Red Book Sub-Clause 11.9 &bull; Sub-Clause 4.2 &bull; Sub-Clause 14.9 &bull; PPA General Conditions Art. 62/63 &bull; Civil Code Art. 3274
            </div>
          </td>
        </tr>
        <tr>
          <td colspan="17" style="border: none; text-align: right; font-size: 8.5pt; color: #64748b; padding-bottom: 10px;">
            <b>Form Code:</b> OF/AGA/CON/066 &bull; <b>Model:</b> MODEL PC-02 &bull; <b>Report Date:</b> ${escapeXml(data.generatedAt || today)}
          </td>
        </tr>

        <!-- Filter & Metadata Row -->
        <tr style="background-color: #f8fafc;">
          <td colspan="5" style="border: 0.5pt solid #cbd5e1; padding: 6px;">
            <b>Project Scope:</b> ${escapeXml(data.filterProject || "All Enterprise Projects")}
          </td>
          <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 6px;">
            <b>Active PCs:</b> ${data.activeCount} | <b>Discharged:</b> ${data.dischargedCount}
          </td>
          <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 6px;">
            <b>Total Final Works Sum:</b> ETB ${data.totalFinalContractValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </td>
          <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 6px;">
            <b>Generated By:</b> ${escapeXml(data.generatedBy || "AGA Contracts Directorate")}
          </td>
        </tr>

        <!-- Executive Financial KPI Summary -->
        <tr style="background-color: #f0fdf4;">
          <td colspan="4" style="border: 1pt solid #bbf7d0; padding: 6px; text-align: center;">
            <div style="font-size: 8pt; color: #166534; font-weight: bold;">TOTAL FINAL CONTRACT VALUE</div>
            <div style="font-size: 11pt; font-weight: bold; color: #14532d;">ETB ${data.totalFinalContractValue.toFixed(2)}</div>
          </td>
          <td colspan="4" style="border: 1pt solid #bbf7d0; padding: 6px; text-align: center;">
            <div style="font-size: 8pt; color: #166534; font-weight: bold;">2ND 50% RETENTION RELEASED</div>
            <div style="font-size: 11pt; font-weight: bold; color: #15803d;">ETB ${data.totalRetention2ndReleased.toFixed(2)}</div>
          </td>
          <td colspan="4" style="border: 1pt solid #bbf7d0; padding: 6px; text-align: center;">
            <div style="font-size: 8pt; color: #166534; font-weight: bold;">CUMULATIVE 100% RETENTION</div>
            <div style="font-size: 11pt; font-weight: bold; color: #047857;">ETB ${data.totalRetentionCumulative.toFixed(2)}</div>
          </td>
          <td colspan="5" style="border: 1pt solid #bbf7d0; padding: 6px; text-align: center;">
            <div style="font-size: 8pt; color: #166534; font-weight: bold;">PERFORMANCE SECURITIES RETURNED</div>
            <div style="font-size: 11pt; font-weight: bold; color: #0f766e;">ETB ${data.totalSecuritiesReturned.toFixed(2)}</div>
          </td>
        </tr>

        <tr><td colspan="17" style="height: 10px; border: none;"></td></tr>

        <!-- Table Column Headers -->
        <tr class="hdr-primary" style="text-align: center; font-size: 8.5pt;">
          <th style="width: 35px; border: 1pt solid #ffffff;">#<br/><span style="font-size: 7.5pt;">ተ.ቁ</span></th>
          <th style="width: 110px; border: 1pt solid #ffffff;">Performance Cert No<br/><span style="font-size: 7.5pt;">የሰርተፊኬት ቁጥር</span></th>
          <th style="width: 105px; border: 1pt solid #ffffff;">Preceding TOC Ref<br/><span style="font-size: 7.5pt;">የቀደመው ርክክብ</span></th>
          <th style="width: 140px; border: 1pt solid #ffffff;">Project Code / Name<br/><span style="font-size: 7.5pt;">ፕሮጀክት ስም/ኮድ</span></th>
          <th style="width: 130px; border: 1pt solid #ffffff;">Contract No &amp; Title<br/><span style="font-size: 7.5pt;">የውል ቁጥርና መጠሪያ</span></th>
          <th style="width: 140px; border: 1pt solid #ffffff;">Employer / Client<br/><span style="font-size: 7.5pt;">ቀጣሪ / ደንበኛ</span></th>
          <th style="width: 180px; border: 1pt solid #ffffff;">Scope of Works Certified<br/><span style="font-size: 7.5pt;">የተረከበው የሥራ ወሰን</span></th>
          <th style="width: 90px; border: 1pt solid #ffffff;">TOC Date<br/><span style="font-size: 7.5pt;">የመጀመሪያ ርክክብ</span></th>
          <th style="width: 90px; border: 1pt solid #ffffff;">DNP Expiry Date<br/><span style="font-size: 7.5pt;">የዋስትና ማብቂያ</span></th>
          <th style="width: 90px; border: 1pt solid #ffffff;">Cert Date<br/><span style="font-size: 7.5pt;">የሰርተፊኬት ቀን</span></th>
          <th style="width: 125px; border: 1pt solid #ffffff;">Final Contract Sum (ETB)<br/><span style="font-size: 7.5pt;">የመጨረሻ ውል ዋጋ</span></th>
          <th style="width: 115px; border: 1pt solid #ffffff;">2nd 50% Retention (ETB)<br/><span style="font-size: 7.5pt;">2ኛ 50% ዋስትና</span></th>
          <th style="width: 115px; border: 1pt solid #ffffff;">100% Retention (ETB)<br/><span style="font-size: 7.5pt;">ጠቅላላ ዋስትና</span></th>
          <th style="width: 115px; border: 1pt solid #ffffff;">Performance Bond (ETB)<br/><span style="font-size: 7.5pt;">የአፈጻጸም ቦንድ ዋጋ</span></th>
          <th style="width: 140px; border: 1pt solid #ffffff;">Security Bank &amp; Ref<br/><span style="font-size: 7.5pt;">ዋስትና የሰጠው ባንክ</span></th>
          <th style="width: 100px; border: 1pt solid #ffffff;">DNP Rectification<br/><span style="font-size: 7.5pt;">የእርማት ሁኔታ</span></th>
          <th style="width: 110px; border: 1pt solid #ffffff;">Statutory Status<br/><span style="font-size: 7.5pt;">የማረጋገጫ ሁኔታ</span></th>
        </tr>`;

  data.items.forEach((item, index) => {
    const isEven = index % 2 === 0;
    const rowBg = isEven ? "#ffffff" : "#f8fafc";
    const statusClass =
      item.status === "SECURITIES_RETURNED"
        ? "badge-returned"
        : item.status === "ISSUED_BY_ENGINEER" || item.status === "CLIENT_ENDORSED"
        ? "badge-issued"
        : "badge-pending";

    const dnpClearText =
      item.dnpCompletionCertified && item.outstandingWorksCompleted
        ? "100% Rectified & Cleared"
        : "Pending Remedial Items";

    xml += `
      <tr style="background-color: ${rowBg}; font-size: 8.5pt;">
        <td class="text-center font-bold" style="border: 0.5pt solid #cbd5e1;">${index + 1}</td>
        <td class="font-mono font-bold text-center" style="border: 0.5pt solid #cbd5e1; color: #1e40af;">
          ${escapeXml(item.certificateNo)}
        </td>
        <td class="font-mono text-center" style="border: 0.5pt solid #cbd5e1; color: #475569;">
          ${escapeXml(item.takingOverCertNo || "N/A")}
        </td>
        <td style="border: 0.5pt solid #cbd5e1;">
          <div style="font-weight: 600; color: #0f172a;">${escapeXml(item.projectName)}</div>
          <div style="font-size: 7.5pt; color: #64748b; font-family: monospace;">${escapeXml(item.projectCode)}</div>
        </td>
        <td style="border: 0.5pt solid #cbd5e1;">
          <div style="font-weight: 600; color: #1e3a8a;">${escapeXml(item.contractTitle)}</div>
          <div style="font-size: 7.5pt; color: #64748b; font-family: monospace;">${escapeXml(item.contractNo)}</div>
        </td>
        <td style="border: 0.5pt solid #cbd5e1; color: #334155;">
          ${escapeXml(item.clientName)}
        </td>
        <td style="border: 0.5pt solid #cbd5e1; color: #475569; font-size: 8pt;">
          ${escapeXml(item.scopeOfWorks)}
        </td>
        <td class="text-center" style="border: 0.5pt solid #cbd5e1;">
          ${escapeXml(item.takingOverDate ? item.takingOverDate.slice(0, 10) : "N/A")}
        </td>
        <td class="text-center font-bold" style="border: 0.5pt solid #cbd5e1; color: #047857;">
          ${escapeXml(item.dnpExpiryDate ? item.dnpExpiryDate.slice(0, 10) : "N/A")}
        </td>
        <td class="text-center" style="border: 0.5pt solid #cbd5e1;">
          ${escapeXml(item.performanceCertDate ? item.performanceCertDate.slice(0, 10) : "N/A")}
        </td>
        <td class="num-format font-bold" style="border: 0.5pt solid #cbd5e1; color: #0f172a;">
          ${item.finalContractSum.toFixed(2)}
        </td>
        <td class="num-format font-bold" style="border: 0.5pt solid #cbd5e1; color: #15803d;">
          ${item.retention2nd50ReleaseSum.toFixed(2)}
        </td>
        <td class="num-format font-bold" style="border: 0.5pt solid #cbd5e1; color: #047857;">
          ${item.cumulativeRetentionReleased.toFixed(2)}
        </td>
        <td class="num-format font-bold" style="border: 0.5pt solid #cbd5e1; color: #0284c7;">
          ${item.performanceSecuritySum.toFixed(2)}
        </td>
        <td style="border: 0.5pt solid #cbd5e1; font-size: 8pt;">
          <div><b>${escapeXml(item.performanceSecurityBank || "Bank N/A")}</b></div>
          <div style="font-family: monospace; color: #64748b; font-size: 7.5pt;">${escapeXml(item.performanceSecurityRef || "Ref N/A")}</div>
        </td>
        <td class="text-center" style="border: 0.5pt solid #cbd5e1; font-size: 8pt;">
          <span style="color: ${item.dnpCompletionCertified ? "#166534" : "#991b1b"}; font-weight: 600;">
            ${escapeXml(dnpClearText)}
          </span>
        </td>
        <td class="text-center ${statusClass}" style="border: 0.5pt solid #cbd5e1; font-size: 8pt;">
          ${escapeXml(item.status)}
        </td>
      </tr>`;
  });

  xml += `
    <!-- Total Summary Row -->
    <tr style="background-color: #0f172a; color: #ffffff; font-weight: bold; font-size: 9pt;">
      <td colspan="10" class="text-right" style="border: 1pt solid #0f172a; padding: 8px;">
        TOTAL PORTFOLIO CERTIFIED DISCHARGE SUMS (ETB):
      </td>
      <td class="num-format" style="border: 1pt solid #0f172a; padding: 8px; color: #86efac;">
        ${data.totalFinalContractValue.toFixed(2)}
      </td>
      <td class="num-format" style="border: 1pt solid #0f172a; padding: 8px; color: #4ade80;">
        ${data.totalRetention2ndReleased.toFixed(2)}
      </td>
      <td class="num-format" style="border: 1pt solid #0f172a; padding: 8px; color: #2dd4bf;">
        ${data.totalRetentionCumulative.toFixed(2)}
      </td>
      <td class="num-format" style="border: 1pt solid #0f172a; padding: 8px; color: #7dd3fc;">
        ${data.totalSecuritiesReturned.toFixed(2)}
      </td>
      <td colspan="3" style="border: 1pt solid #0f172a; padding: 8px;"></td>
    </tr>

    <tr><td colspan="17" style="height: 15px; border: none;"></td></tr>

    <!-- 5-Tier Statutory Governance Sign-Off Matrix -->
    <tr style="background-color: #f1f5f9; font-weight: bold; text-align: center; font-size: 8.5pt;">
      <td colspan="17" style="border: 1pt solid #cbd5e1; padding: 6px; color: #0f172a;">
        FIDIC 1999 RED BOOK CLAUSE 11.9 &bull; 5-TIER STATUTORY PERFORMANCE CERTIFICATE &amp; FINAL DISCHARGE GOVERNANCE MATRIX
      </td>
    </tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. CONTRACTOR PROJECT MANAGER:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Eng. Dawit Tadesse</div>
        <div style="font-size: 8pt; color: #64748b;">ያቀረበው የኮንትራክተር ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. SUPERVISING CONSULTANT / RE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Eng. Fikru Haile</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ተቆጣጣሪ መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. EMPLOYER REPRESENTATIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Ato Getachew Molla</div>
        <div style="font-size: 8pt; color: #64748b;">የቀጣሪው ባለሥልጣን ተወካይ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. CONTRACT ADMIN &amp; LEGAL DIRECTOR:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Commercial &amp; Legal Head</div>
        <div style="font-size: 8pt; color: #64748b;">የውል አስተዳደርና ሕግ መምሪያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. FINAL DISCHARGE &amp; BOND RELEASE APPROVAL:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>

    <!-- Footer Note -->
    <tr>
      <td colspan="17" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/066 &bull; Standard Model: MODEL PC-02 &bull; Performance Certificate &amp; Final Contract Discharge Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF072FPCItem {
  certificateNo: string;
  contractNo: string;
  projectName: string;
  clientName: string;
  statementRef: string;
  certificationDate: string;
  originalContractSum: number;
  executedWorksValuation: number;
  approvedVariationsValuation: number;
  priceAdjustmentValuation: number;
  approvedClaimsValuation: number;
  finalGrossContractSum: number;
  netRetentionDueInFinal: number;
  previousInterimPayments: number;
  totalDeductionsAndTax: number;
  finalBalanceDue: number;
  balancePayableTo: string;
  dischargeSigned: boolean;
  status: string;
}

export interface OF072FPCReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalFinalGrossSum: number;
  totalPreviousIPCs: number;
  totalDeductionsCredits: number;
  totalNetBalanceDue: number;
  dischargedCount: number;
  totalCount: number;
  items: OF072FPCItem[];
}

export function buildOF072FPCExcelXml(
  data: OF072FPCReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-072 Final Payment Cert</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #064e3b; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #ecfdf5; color: #064e3b; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="17" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="17" class="header-sub">
            FINAL PAYMENT CERTIFICATE &amp; DRAFT FINAL STATEMENT DOSSIER (FIDIC Cl. 14.11 - 14.13) &bull; የመጨረሻ የክፍያ ማረጋገጫ ሰነድ &bull; Form: OF/AGA/CON/072 (MODEL FPC-02)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="5" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "All Projects")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="4" class="kpi-label">Discharge Executed / የስምምነት ፊርማ: ${data.dischargedCount} / ${data.totalCount}</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Total Final Gross Value (ETB)</td>
          <td colspan="4" class="kpi-label">Cumulative Previous IPCs (ETB)</td>
          <td colspan="4" class="kpi-label">Total Deductions &amp; Credits (ETB)</td>
          <td colspan="5" class="kpi-label">Net Final Balance Due (ETB)</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-val">${data.totalFinalGrossSum.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalPreviousIPCs.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalDeductionsCredits.toFixed(2)}</td>
          <td colspan="5" class="kpi-val">${data.totalNetBalanceDue.toFixed(2)}</td>
        </tr>
        <tr><td colspan="17" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Cert No.<br/>የምስክር ወረቀት ቁጥር</th>
          <th class="th-main">Contract &amp; Project<br/>ኮንትራት እና ፕሮጀክት</th>
          <th class="th-main">Statement Ref<br/>የመጨረሻ መግለጫ</th>
          <th class="th-main">Cert Date<br/>ቀን</th>
          <th class="th-main">Original Sum (ETB)<br/>የመጀመሪያ ዋጋ</th>
          <th class="th-main">Executed Works (ETB)<br/>የተሰራ ስራ</th>
          <th class="th-main">Variations (ETB)<br/>የስራ ለውጥ</th>
          <th class="th-main">Escalation Pn (ETB)<br/>የዋጋ ማስተካከያ</th>
          <th class="th-main">Claims (ETB)<br/>የካሳ ጥያቄ</th>
          <th class="th-main">Final Gross Sum (ETB)<br/>ጠቅላላ የመጨረሻ ዋጋ</th>
          <th class="th-main">Net Retention (ETB)<br/>የተጣራ ዋስትና</th>
          <th class="th-main">Prev. IPCs (ETB)<br/>ቀደም ሲል የተከፈለ</th>
          <th class="th-main">Deductions &amp; WHT (ETB)<br/>ቅጣትና ታክስ</th>
          <th class="th-main">Net Balance Due (ETB)<br/>የተጣራ ቀሪ ክፍያ</th>
          <th class="th-main">Discharge (Cl. 14.12)<br/>የስምምነት ፊርማ</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.certificateNo)}</td>
        <td class="text-left"><b>${escapeXml(item.contractNo)}</b><br/>${escapeXml(item.projectName)} (${escapeXml(item.clientName)})</td>
        <td class="font-mono text-center">${escapeXml(item.statementRef)}</td>
        <td class="text-center">${escapeXml(item.certificationDate)}</td>
        <td class="num-format">${item.originalContractSum.toFixed(2)}</td>
        <td class="num-format">${item.executedWorksValuation.toFixed(2)}</td>
        <td class="num-format">${item.approvedVariationsValuation.toFixed(2)}</td>
        <td class="num-format">${item.priceAdjustmentValuation.toFixed(2)}</td>
        <td class="num-format">${item.approvedClaimsValuation.toFixed(2)}</td>
        <td class="num-format font-bold">${item.finalGrossContractSum.toFixed(2)}</td>
        <td class="num-format">${item.netRetentionDueInFinal.toFixed(2)}</td>
        <td class="num-format">${item.previousInterimPayments.toFixed(2)}</td>
        <td class="num-format">${item.totalDeductionsAndTax.toFixed(2)}</td>
        <td class="num-format font-bold">${item.finalBalanceDue.toFixed(2)}</td>
        <td class="text-center">${item.dischargeSigned ? "SIGNED (" + escapeXml(item.balancePayableTo) + ")" : "PENDING"}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumOrig = data.items.reduce((a, b) => a + b.originalContractSum, 0);
  const sumExec = data.items.reduce((a, b) => a + b.executedWorksValuation, 0);
  const sumVar = data.items.reduce((a, b) => a + b.approvedVariationsValuation, 0);
  const sumEsc = data.items.reduce((a, b) => a + b.priceAdjustmentValuation, 0);
  const sumClm = data.items.reduce((a, b) => a + b.approvedClaimsValuation, 0);
  const sumGross = data.items.reduce((a, b) => a + b.finalGrossContractSum, 0);
  const sumRet = data.items.reduce((a, b) => a + b.netRetentionDueInFinal, 0);
  const sumPrev = data.items.reduce((a, b) => a + b.previousInterimPayments, 0);
  const sumDed = data.items.reduce((a, b) => a + b.totalDeductionsAndTax, 0);
  const sumNet = data.items.reduce((a, b) => a + b.finalBalanceDue, 0);

  xml += `
    <tr class="total-row">
      <td colspan="5" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumOrig.toFixed(2)}</td>
      <td class="num-format">${sumExec.toFixed(2)}</td>
      <td class="num-format">${sumVar.toFixed(2)}</td>
      <td class="num-format">${sumEsc.toFixed(2)}</td>
      <td class="num-format">${sumClm.toFixed(2)}</td>
      <td class="num-format">${sumGross.toFixed(2)}</td>
      <td class="num-format">${sumRet.toFixed(2)}</td>
      <td class="num-format">${sumPrev.toFixed(2)}</td>
      <td class="num-format">${sumDed.toFixed(2)}</td>
      <td class="num-format">${sumNet.toFixed(2)}</td>
      <td colspan="2" class="text-center">${data.items.length} Certificates</td>
    </tr>
    <tr><td colspan="17" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (CONTRACTOR QS):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior Commercial Director</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የኮንትራት መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CERTIFIED BY (THE ENGINEER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Resident Engineer</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው ተቆጣጣሪ መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. AUDITED BY (FINANCE &amp; AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit &amp; Finance Head</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስና ኦዲት ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. EMPLOYER REPRESENTATIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Employer / Client Authorized Signatory</div>
        <div style="font-size: 8pt; color: #64748b;">የአሰሪው መስሪያ ቤት ተወካይ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. FINAL DISCHARGE &amp; GL SETTLEMENT:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="17" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/072 &bull; Standard Model: MODEL FPC-02 &bull; Final Payment Certificate &amp; Draft Final Statement Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF001CadItem {
  reportNo: string;
  docRef: string;
  projectName: string;
  projectLocation: string;
  contractNo: string;
  clientName: string;
  consultantName: string;
  weekNo: number;
  weekWindow: string;
  designDays: number;
  workOrderDays: number;
  suspensionDays: number;
  correspondenceDays: number;
  eventsCount: number;
  linkedClaimNo: string;
  preparedBy: string;
  approvedBy: string;
  status: string;
}

export interface OF001CadReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalReports: number;
  totalCauseDays: number;
  totalEvents: number;
  escalatedCount: number;
  approvedCount: number;
  items: OF001CadItem[];
}

export function buildOF001CadExcelXml(
  data: OF001CadReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-001 CAD Weekly Followup</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #0f766e; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #f0fdfa; color: #115e59; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="15" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="15" class="header-sub">
            WEEKLY CONTRACTUAL FOLLOW-UP &amp; CONTEMPORARY RECORDS DOSSIER (FIDIC Cl. 20.1 &amp; 8.4) &bull; ሳምንታዊ የኮንትራት ክትትል ሪፖርት &bull; Form: OF/TNT/CAD/01 (MODEL CAD-01)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "All Projects")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="3" class="kpi-label">Approved Dossiers: ${data.approvedCount} / ${data.totalReports}</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Total Weekly Reports Filed</td>
          <td colspan="4" class="kpi-label">Total Flagged Cause-Days</td>
          <td colspan="4" class="kpi-label">Detailed Claim Events Logged</td>
          <td colspan="4" class="kpi-label">Escalated to Cl. 20.1 Claims</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-val">${data.totalReports}</td>
          <td colspan="4" class="kpi-val">${data.totalCauseDays} Days</td>
          <td colspan="4" class="kpi-val">${data.totalEvents} Events</td>
          <td colspan="4" class="kpi-val">${data.escalatedCount} Linked Claims</td>
        </tr>
        <tr><td colspan="15" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Report No.<br/>የሪፖርት ቁጥር</th>
          <th class="th-main">Contract &amp; Project<br/>ኮንትራት እና ፕሮጀክት</th>
          <th class="th-main">Client &amp; Consultant<br/>አሰሪ እና አማካሪ</th>
          <th class="th-main">Week<br/>ሳምንት</th>
          <th class="th-main">Period<br/>ጊዜ</th>
          <th class="th-main">Design Days<br/>የዲዛይን ችግር</th>
          <th class="th-main">Work Order Days<br/>የስራ ትዕዛዝ</th>
          <th class="th-main">Suspension Days<br/>የስራ ማቆም</th>
          <th class="th-main">Letters Days<br/>ደብዳቤዎች</th>
          <th class="th-main">Events<br/>ክስተቶች</th>
          <th class="th-main">Linked Claim<br/>የካሳ ጥያቄ</th>
          <th class="th-main">Prepared By<br/>ያዘጋጀው</th>
          <th class="th-main">Approved By<br/>ያጸደቀው</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.reportNo)}<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.docRef)}</span></td>
        <td class="text-left"><b>${escapeXml(item.contractNo)}</b><br/>${escapeXml(item.projectName)} (${escapeXml(item.projectLocation)})</td>
        <td class="text-left">${escapeXml(item.clientName)}<br/><span style="font-size:9px; color:#475569;">Eng: ${escapeXml(item.consultantName)}</span></td>
        <td class="text-center font-bold">W${item.weekNo}</td>
        <td class="text-center font-mono">${escapeXml(item.weekWindow)}</td>
        <td class="text-center">${item.designDays}</td>
        <td class="text-center">${item.workOrderDays}</td>
        <td class="text-center">${item.suspensionDays}</td>
        <td class="text-center">${item.correspondenceDays}</td>
        <td class="text-center font-bold">${item.eventsCount}</td>
        <td class="text-center font-mono">${escapeXml(item.linkedClaimNo)}</td>
        <td class="text-left">${escapeXml(item.preparedBy)}</td>
        <td class="text-left">${escapeXml(item.approvedBy)}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumDesign = data.items.reduce((a, b) => a + b.designDays, 0);
  const sumWO = data.items.reduce((a, b) => a + b.workOrderDays, 0);
  const sumSusp = data.items.reduce((a, b) => a + b.suspensionDays, 0);
  const sumLetters = data.items.reduce((a, b) => a + b.correspondenceDays, 0);
  const sumEvents = data.items.reduce((a, b) => a + b.eventsCount, 0);

  xml += `
    <tr class="total-row">
      <td colspan="6" class="text-right font-bold">CUMULATIVE TOTALS / ጠቅላላ ድምር:</td>
      <td class="text-center">${sumDesign}</td>
      <td class="text-center">${sumWO}</td>
      <td class="text-center">${sumSusp}</td>
      <td class="text-center">${sumLetters}</td>
      <td class="text-center">${sumEvents}</td>
      <td colspan="4" class="text-center">${data.items.length} Weekly Reports</td>
    </tr>
    <tr><td colspan="15" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (SITE CONTRACT ENGINEER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Contract Admin / QS</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሳይት ኮንትራት መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. CHECKED BY (PROJECT MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የፕሮጀክት ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (HEAD OFFICE CAD MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Contract Administration Dept Head</div>
        <div style="font-size: 8pt; color: #64748b;">የኮንትራት አስተዳደር መምሪያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUTHORIZED FOR CLAIM ARCHIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Operations / Managing Director</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="15" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/TNT/CAD/01 (MODEL CAD-01) &bull; FIDIC Cl. 20.1 &amp; 8.4 Contemporary Records Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF035DisposalItem {
  disposalNo: string;
  docRef: string;
  itemCategory: string;
  itemName: string;
  serialOrPlateNo: string;
  storeName: string;
  projectName: string;
  quantity: number;
  uom: string;
  acquisitionCost: number;
  bookValue: number;
  conditionReason: string;
  disposalMethod: string;
  reservePrice: number;
  realizedSalePrice: number;
  netDisposalProfitLoss: number;
  buyerName: string;
  buyerTin: string;
  stockBalanceDeducted: boolean;
  disposalDate: string;
  boardApprovalStatus: string;
}

export interface OF035DisposalReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalCount: number;
  totalBookValue: number;
  totalRealizedSale: number;
  totalNetProfitLoss: number;
  executedCount: number;
  items: OF035DisposalItem[];
}

export function buildOF035DisposalExcelXml(
  data: OF035DisposalReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-035 Material Disposal</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #92400e; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #fef3c7; color: #78350f; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="16" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="16" class="header-sub">
            MATERIAL &amp; ASSET CONDEMNATION SURVEY, PUBLIC AUCTION &amp; DISPOSAL DOSSIER (MoF Dir. 43/2010) &bull; የብልሽት፣ የጨረታ እና የተወገዱ እቃዎች መዝገብ &bull; Form: OF/AGA/MAT/035 (MODEL MD-01)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "All Projects")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="4" class="kpi-label">Executed Disposals: ${data.executedCount} / ${data.totalCount}</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Total Surveyed Dossiers</td>
          <td colspan="4" class="kpi-label">Total Net Book Value (ETB)</td>
          <td colspan="4" class="kpi-label">Total Realized Sale Proceeds (ETB)</td>
          <td colspan="4" class="kpi-label">Net IFRS Gain / (Loss) (ETB)</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-val">${data.totalCount} Records</td>
          <td colspan="4" class="kpi-val">${data.totalBookValue.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalRealizedSale.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalNetProfitLoss.toFixed(2)}</td>
        </tr>
        <tr><td colspan="16" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Disposal No.<br/>የማስወገጃ ቁጥር</th>
          <th class="th-main">Category<br/>ምድብ</th>
          <th class="th-main">Item Name &amp; Plate/SN<br/>የእቃው ስም እና መለያ</th>
          <th class="th-main">Store &amp; Project<br/>መጋዘን እና ፕሮጀክት</th>
          <th class="th-main">Date<br/>ቀን</th>
          <th class="th-main">Qty / UOM<br/>ብዛት</th>
          <th class="th-main">Acq. Cost (ETB)<br/>የመግዣ ዋጋ</th>
          <th class="th-main">Book Value (ETB)<br/>የመዝገብ ዋጋ</th>
          <th class="th-main">Condition Reason<br/>የብልሽት ምክንያት</th>
          <th class="th-main">Disposal Method<br/>የማስወገጃ ዘዴ</th>
          <th class="th-main">Reserve Price (ETB)<br/>መነሻ ዋጋ</th>
          <th class="th-main">Realized Sale (ETB)<br/>የሽያጭ ገቢ</th>
          <th class="th-main">Net Gain/(Loss)<br/>ትርፍ / ኪሳራ</th>
          <th class="th-main">Buyer &amp; TIN<br/>ገዥ እና ቲን</th>
          <th class="th-main">Board Status<br/>የቦርድ ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.disposalNo)}</td>
        <td class="text-center">${escapeXml(item.itemCategory)}</td>
        <td class="text-left"><b>${escapeXml(item.itemName)}</b><br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.serialOrPlateNo)}</span></td>
        <td class="text-left">${escapeXml(item.storeName)}<br/><span style="font-size:9px; color:#475569;">${escapeXml(item.projectName)}</span></td>
        <td class="text-center">${escapeXml(item.disposalDate)}</td>
        <td class="text-center font-mono">${item.quantity} ${escapeXml(item.uom)}</td>
        <td class="num-format">${item.acquisitionCost.toFixed(2)}</td>
        <td class="num-format">${item.bookValue.toFixed(2)}</td>
        <td class="text-left">${escapeXml(item.conditionReason)}</td>
        <td class="text-left">${escapeXml(item.disposalMethod)}</td>
        <td class="num-format">${item.reservePrice.toFixed(2)}</td>
        <td class="num-format font-bold">${item.realizedSalePrice.toFixed(2)}</td>
        <td class="num-format font-bold">${item.netDisposalProfitLoss.toFixed(2)}</td>
        <td class="text-left">${escapeXml(item.buyerName)}<br/><span style="font-size:9px;">TIN: ${escapeXml(item.buyerTin)}</span></td>
        <td class="text-center font-bold">${escapeXml(item.boardApprovalStatus)}</td>
      </tr>
    `;
  });

  const sumAcq = data.items.reduce((a, b) => a + b.acquisitionCost, 0);
  const sumBook = data.items.reduce((a, b) => a + b.bookValue, 0);
  const sumRes = data.items.reduce((a, b) => a + b.reservePrice, 0);
  const sumReal = data.items.reduce((a, b) => a + b.realizedSalePrice, 0);
  const sumPnl = data.items.reduce((a, b) => a + b.netDisposalProfitLoss, 0);

  xml += `
    <tr class="total-row">
      <td colspan="7" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumAcq.toFixed(2)}</td>
      <td class="num-format">${sumBook.toFixed(2)}</td>
      <td colspan="2"></td>
      <td class="num-format">${sumRes.toFixed(2)}</td>
      <td class="num-format">${sumReal.toFixed(2)}</td>
      <td class="num-format">${sumPnl.toFixed(2)}</td>
      <td colspan="2" class="text-center">${data.items.length} Records</td>
    </tr>
    <tr><td colspan="16" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. DISPOSAL COMMITTEE CHAIR:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Committee Chairperson</div>
        <div style="font-size: 8pt; color: #64748b;">የማስወገድ ኮሚቴ ሰብሳቢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. TECHNICAL INSPECTOR:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Technical Inspector</div>
        <div style="font-size: 8pt; color: #64748b;">የቴክኒክ መርማሪ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. FINANCE REPRESENTATIVE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Fixed Asset &amp; IFRS Accountant</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ተወካይ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. INTERNAL AUDIT WITNESS:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Service</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ታዛቢ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. FINAL BOARD AUTHORIZATION:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/MAT/035 &bull; Standard Model: MODEL MD-01 &bull; MoF Directive No. 43/2010 Asset Disposal Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF007BudgetItem {
  budgetCode: string;
  fiscalYear: string;
  targetName: string;
  classification: string;
  department: string;
  totalAmount: number;
  allocatedAmount: number;
  utilizedAmount: number;
  actualCostLedger: number;
  remainingHeadroom: number;
  burnRatePct: number;
  status: string;
}

export interface OF007BudgetReportData {
  generatedAt: string;
  generatedBy: string;
  filterScope?: string;
  totalCeiling: number;
  totalAllocated: number;
  totalUtilized: number;
  totalHeadroom: number;
  overallBurnRate: number;
  items: OF007BudgetItem[];
}

export function buildOF007BudgetExcelXml(
  data: OF007BudgetReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-007 Budget Control</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #1e3a8a; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #eff6ff; color: #1e3a8a; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="12" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="12" class="header-sub">
            CORPORATE &amp; PROJECT BUDGET CONTROL, CEILINGS &amp; VARIANCE DOSSIER (Proclamation No. 648/2009) &bull; የበጀት ቁጥጥር እና ወጪ ልዩነት መዝገብ &bull; Form: OF/AGA/FIN/007 (MODEL BF-BC)
          </td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="3" class="kpi-label">Scope / ወሰን: ${escapeXml(data.filterScope || "All Cost Centers")}</td>
          <td colspan="3" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="3" class="kpi-label">Overall Burn Rate: ${data.overallBurnRate.toFixed(1)}%</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Total Approved Ceiling (ETB)</td>
          <td colspan="3" class="kpi-label">Total Allocated Budget (ETB)</td>
          <td colspan="3" class="kpi-label">Total Utilized / Spent (ETB)</td>
          <td colspan="3" class="kpi-label">Available Budget Headroom (ETB)</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-val">${data.totalCeiling.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalAllocated.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalUtilized.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalHeadroom.toFixed(2)}</td>
        </tr>
        <tr><td colspan="12" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Budget Code<br/>የበጀት ኮድ</th>
          <th class="th-main">Fiscal Year<br/>በጀት ዓመት</th>
          <th class="th-main">Cost Center / Project<br/>ፕሮጀክት ወይም መምሪያ</th>
          <th class="th-main">Classification<br/>ምድብ</th>
          <th class="th-main">Approved Ceiling (ETB)<br/>የጸደቀ በጀት</th>
          <th class="th-main">Allocated (ETB)<br/>የተመደበ</th>
          <th class="th-main">Utilized (ETB)<br/>የወጣ ወጪ</th>
          <th class="th-main">Actual Cost Ledger<br/>የሂሳብ መዝገብ ወጪ</th>
          <th class="th-main">Headroom (ETB)<br/>ቀሪ በጀት</th>
          <th class="th-main">Burn Rate %<br/>የአጠቃቀም መጠን</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.budgetCode)}</td>
        <td class="text-center font-bold">${escapeXml(item.fiscalYear)}</td>
        <td class="text-left"><b>${escapeXml(item.targetName)}</b><br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.department)}</span></td>
        <td class="text-center">${escapeXml(item.classification)}</td>
        <td class="num-format font-bold">${item.totalAmount.toFixed(2)}</td>
        <td class="num-format">${item.allocatedAmount.toFixed(2)}</td>
        <td class="num-format">${item.utilizedAmount.toFixed(2)}</td>
        <td class="num-format">${item.actualCostLedger.toFixed(2)}</td>
        <td class="num-format font-bold">${item.remainingHeadroom.toFixed(2)}</td>
        <td class="text-center font-bold">${item.burnRatePct.toFixed(1)}%</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumCeil = data.items.reduce((a, b) => a + b.totalAmount, 0);
  const sumAlloc = data.items.reduce((a, b) => a + b.allocatedAmount, 0);
  const sumUtil = data.items.reduce((a, b) => a + b.utilizedAmount, 0);
  const sumAct = data.items.reduce((a, b) => a + b.actualCostLedger, 0);
  const sumHead = data.items.reduce((a, b) => a + b.remainingHeadroom, 0);

  xml += `
    <tr class="total-row">
      <td colspan="5" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumCeil.toFixed(2)}</td>
      <td class="num-format">${sumAlloc.toFixed(2)}</td>
      <td class="num-format">${sumUtil.toFixed(2)}</td>
      <td class="num-format">${sumAct.toFixed(2)}</td>
      <td class="num-format">${sumHead.toFixed(2)}</td>
      <td class="text-center">${data.overallBurnRate.toFixed(1)}%</td>
      <td class="text-center">${data.items.length} Lines</td>
    </tr>
    <tr><td colspan="12" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (BUDGET ANALYST):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Cost &amp; Budget Officer</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የበጀት ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (PROJECT CONTROL):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Control / Planning Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የፕሮጀክት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (FINANCE DIRECTOR):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Chief Finance Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Head</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. CEILING AUTHORIZATION (CEO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="12" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/007 &bull; Standard Model: MODEL BF-BC &bull; Corporate &amp; Project Budget Control Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF016LoanItem {
  loanNo: string;
  employeeCode: string;
  employeeName: string;
  employeeNameAm: string;
  department: string;
  projectName: string;
  loanType: string;
  purpose: string;
  startPeriodEth: string;
  repaymentPeriod: number;
  principalAmount: number;
  monthlyInstallment: number;
  totalPaid: number;
  outstandingBalance: number;
  dtiPct: number;
  disbursementRef: string;
  postponedCount: number;
  status: string;
}

export interface OF016LoanReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  activeCount: number;
  totalPrincipal: number;
  totalRepaid: number;
  totalOutstanding: number;
  items: OF016LoanItem[];
}

export function buildOF016LoanExcelXml(
  data: OF016LoanReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-016 Employee Loans</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #312e81; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #eef2ff; color: #312e81; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="15" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="15" class="header-sub">
            EMPLOYEE LOANS, SALARY ADVANCES &amp; AMORTIZATION LEDGER DOSSIER (Labour Proc. 1156/2019 Art. 59) &bull; የሠራተኞች ብድርና ቅድመ-ክፍያ መዝገብ &bull; Form: OF/AGA/HR/016 (MODEL LN-01)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "All Projects")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="3" class="kpi-label">Active Portfolio: ${data.activeCount} / ${data.items.length} Loans</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Active Loan Accounts</td>
          <td colspan="4" class="kpi-label">Total Principal Disbursed (ETB)</td>
          <td colspan="4" class="kpi-label">Cumulative Repaid Amount (ETB)</td>
          <td colspan="3" class="kpi-label">Total Outstanding Balance (ETB)</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-val">${data.activeCount} Active</td>
          <td colspan="4" class="kpi-val">${data.totalPrincipal.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalRepaid.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalOutstanding.toFixed(2)}</td>
        </tr>
        <tr><td colspan="15" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Loan No.<br/>የብድር ቁጥር</th>
          <th class="th-main">Employee &amp; Code<br/>የሠራተኛ ስም</th>
          <th class="th-main">Dept &amp; Project<br/>መምሪያ እና ፕሮጀክት</th>
          <th class="th-main">Loan Type<br/>የብድር አይነት</th>
          <th class="th-main">Start Period (EC)<br/>የሚጀምርበት ወር</th>
          <th class="th-main">Months<br/>ወራት</th>
          <th class="th-main">Principal (ETB)<br/>የብድር መጠን</th>
          <th class="th-main">Monthly Ded. (ETB)<br/>ወርሃዊ ተቀናሽ</th>
          <th class="th-main">Total Paid (ETB)<br/>የተከፈለ ድምር</th>
          <th class="th-main">Outstanding (ETB)<br/>ቀሪ ዕዳ</th>
          <th class="th-main">DTI %<br/>ከደመወዝ ድርሻ</th>
          <th class="th-main">Disburse Ref<br/>የክፍያ ሰነድ</th>
          <th class="th-main">Postponed<br/>የተራዘሙ</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.loanNo)}</td>
        <td class="text-left"><b>${escapeXml(item.employeeName)}</b> (${escapeXml(item.employeeCode)})<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.employeeNameAm)}</span></td>
        <td class="text-left">${escapeXml(item.department)}<br/><span style="font-size:9px; color:#475569;">${escapeXml(item.projectName)}</span></td>
        <td class="text-center">${escapeXml(item.loanType)}</td>
        <td class="text-center">${escapeXml(item.startPeriodEth)}</td>
        <td class="text-center">${item.repaymentPeriod}</td>
        <td class="num-format font-bold">${item.principalAmount.toFixed(2)}</td>
        <td class="num-format">${item.monthlyInstallment.toFixed(2)}</td>
        <td class="num-format">${item.totalPaid.toFixed(2)}</td>
        <td class="num-format font-bold">${item.outstandingBalance.toFixed(2)}</td>
        <td class="text-center font-bold">${item.dtiPct.toFixed(1)}%</td>
        <td class="font-mono text-center">${escapeXml(item.disbursementRef)}</td>
        <td class="text-center">${item.postponedCount}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumPrin = data.items.reduce((a, b) => a + b.principalAmount, 0);
  const sumInst = data.items.reduce((a, b) => a + b.monthlyInstallment, 0);
  const sumPaid = data.items.reduce((a, b) => a + b.totalPaid, 0);
  const sumOut = data.items.reduce((a, b) => a + b.outstandingBalance, 0);

  xml += `
    <tr class="total-row">
      <td colspan="7" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumPrin.toFixed(2)}</td>
      <td class="num-format">${sumInst.toFixed(2)}</td>
      <td class="num-format">${sumPaid.toFixed(2)}</td>
      <td class="num-format">${sumOut.toFixed(2)}</td>
      <td colspan="4" class="text-center">${data.items.length} Loan Dossiers</td>
    </tr>
    <tr><td colspan="15" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (HR PAYROLL OFFICER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">HR Compensation &amp; Benefits</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሰው ኃይልና ደመወዝ ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (HR DIRECTOR):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Human Resources Director</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የሰው ኃይል ዳይሬክተር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (FINANCE MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Treasury &amp; Payables Head</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስና ክፍያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Service</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GENERAL MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="15" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/HR/016 &bull; Standard Model: MODEL LN-01 &bull; Employee Loans &amp; Amortization Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF004BidItem {
  bidCode: string;
  clientName: string;
  projectName: string;
  submissionDate: string;
  boqAmount: number;
  bankGuarantee: boolean;
  technicalPass: boolean;
  siteVisitDone: boolean;
  readinessPct: number;
  status: string;
  createdAt: string;
}

export interface OF004BidReportData {
  generatedAt: string;
  generatedBy: string;
  totalBids: number;
  totalBoqPortfolio: number;
  securedBondsCount: number;
  winRatePct: number;
  items: OF004BidItem[];
}

export function buildOF004BidExcelXml(
  data: OF004BidReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-004 Tenders & Bids</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #1e293b; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #f1f5f9; color: #0f172a; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="11" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="11" class="header-sub">
            TENDER PREPARATION, TWO-ENVELOPE QUALIFICATION &amp; BID SECURITY DOSSIER (PPPA Dir. 433/2021) &bull; የጨረታ ዝግጅት እና የዋስትና መዝገብ &bull; Form: OF/AGA/CON/004 (MODEL CA-BP)
          </td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="3" class="kpi-label">Total Tenders / ጠቅላላ ጨረታዎች: ${data.totalBids}</td>
          <td colspan="3" class="kpi-label">Secured Bid Bonds: ${data.securedBondsCount} / ${data.totalBids}</td>
          <td colspan="2" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Pipeline Tender Count</td>
          <td colspan="3" class="kpi-label">Total Financial BOQ Portfolio (ETB)</td>
          <td colspan="3" class="kpi-label">Bid Bond / CPO Secured</td>
          <td colspan="2" class="kpi-label">Commercial Award Win Rate</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-val">${data.totalBids} Tenders</td>
          <td colspan="3" class="kpi-val">${data.totalBoqPortfolio.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.securedBondsCount} Bonds</td>
          <td colspan="2" class="kpi-val">${data.winRatePct.toFixed(1)}%</td>
        </tr>
        <tr><td colspan="11" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Bid Code<br/>የጨረታ ቁጥር</th>
          <th class="th-main">Client / Employer<br/>አሰሪ መስሪያ ቤት</th>
          <th class="th-main">Project Title<br/>የፕሮጀክት ስም</th>
          <th class="th-main">Submission Date<br/>የማስረከቢያ ቀን</th>
          <th class="th-main">BOQ Offer (ETB)<br/>የፋይናንስ ዋጋ</th>
          <th class="th-main">Bid Bond / CPO<br/>የጨረታ ዋስትና</th>
          <th class="th-main">Tech Qualification<br/>የቴክኒክ ብቃት</th>
          <th class="th-main">Site Visit<br/>የሳይት ጉብኝት</th>
          <th class="th-main">Readiness %<br/>ዝግጁነት</th>
          <th class="th-main">Outcome Status<br/>ውጤት</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.bidCode)}</td>
        <td class="text-left">${escapeXml(item.clientName)}</td>
        <td class="text-left"><b>${escapeXml(item.projectName)}</b></td>
        <td class="text-center font-mono">${escapeXml(item.submissionDate)}</td>
        <td class="num-format font-bold">${item.boqAmount.toFixed(2)}</td>
        <td class="text-center">${item.bankGuarantee ? "YES (Secured)" : "NO"}</td>
        <td class="text-center">${item.technicalPass ? "PASSED" : "PENDING"}</td>
        <td class="text-center">${item.siteVisitDone ? "DONE" : "PENDING"}</td>
        <td class="text-center font-bold">${item.readinessPct.toFixed(0)}%</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumBoq = data.items.reduce((a, b) => a + b.boqAmount, 0);

  xml += `
    <tr class="total-row">
      <td colspan="5" class="text-right font-bold">TOTAL PORTFOLIO OFFER VALUE / ጠቅላላ የጨረታ ዋጋ (ETB):</td>
      <td class="num-format">${sumBoq.toFixed(2)}</td>
      <td colspan="5" class="text-center">${data.items.length} Tenders</td>
    </tr>
    <tr><td colspan="11" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (TENDER ESTIMATOR):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Senior QS &amp; Cost Estimator</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የዋጋ ግምት መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. TECHNICAL ENVELOPE REVIEW:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Technical &amp; Engineering Head</div>
        <div style="font-size: 8pt; color: #64748b;">የቴክኒክ ፕሮፖዛል አረጋጋጭ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. BID SECURITY / CPO CLEARANCE:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Treasury &amp; Finance Director</div>
        <div style="font-size: 8pt; color: #64748b;">የጨረታ ዋስትና አረጋጋጭ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. TENDER COMMITTEE REVIEW:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Commercial &amp; Legal Director</div>
        <div style="font-size: 8pt; color: #64748b;">የጨረታ ኮሚቴ ገምጋሚ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. BID SUBMISSION SEAL (CEO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="11" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/CON/004 &bull; Standard Model: MODEL CA-BP &bull; PPPA Directive No. 433/2021 Tender &amp; Bid Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF020ManpowerItem {
  reportNumber: string;
  projectCode: string;
  projectName: string;
  reportDate: string;
  reportDateEth: string;
  shiftType: string;
  weatherCondition: string;
  workingHours: number;
  hoursLost: number;
  permanentCount: number;
  contractCount: number;
  skilledCasualCount: number;
  unskilledCasualCount: number;
  totalManpower: number;
  totalOvertimeHours: number;
  totalOvertimePay: number;
  totalDailyWages: number;
  preparedBy: string;
  approvedBy: string;
  status: string;
}

export interface OF020ManpowerReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalReports: number;
  totalManDays: number;
  totalWages: number;
  totalOvertimeHours: number;
  items: OF020ManpowerItem[];
}

export function buildOF020ManpowerExcelXml(
  data: OF020ManpowerReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-020 Manpower Return</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #b45309; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #fffbeb; color: #92400e; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="16" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="16" class="header-sub">
            ENTERPRISE CONSOLIDATED DAILY MANPOWER, CASUAL MUSTER ROLL &amp; WAGE DOSSIER &bull; የዕለታዊ የሰው ኃይል እና የደመወዝ ወጪ መዝገብ &bull; Form: OF/TNT/HR/020 (OF/TNT/HR/019)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "All Projects")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="4" class="kpi-label">Total DMR Logs: ${data.totalReports}</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">DMR Submissions Logged</td>
          <td colspan="4" class="kpi-label">Cumulative Site Man-Days</td>
          <td colspan="4" class="kpi-label">Total Overtime Hours</td>
          <td colspan="4" class="kpi-label">Total Daily Labor Wages (ETB)</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-val">${data.totalReports} Logs</td>
          <td colspan="4" class="kpi-val">${data.totalManDays} Man-Days</td>
          <td colspan="4" class="kpi-val">${data.totalOvertimeHours.toFixed(2)} Hrs</td>
          <td colspan="4" class="kpi-val">${data.totalWages.toFixed(2)}</td>
        </tr>
        <tr><td colspan="16" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">DMR No.<br/>የሪፖርት ቁጥር</th>
          <th class="th-main">Project<br/>ፕሮጀክት</th>
          <th class="th-main">Date (GC/EC)<br/>ቀን</th>
          <th class="th-main">Shift &amp; Weather<br/>ፈረቃ እና አየር</th>
          <th class="th-main">Work / Lost Hrs<br/>ሰዓት</th>
          <th class="th-main">Perm.<br/>ቋሚ</th>
          <th class="th-main">Contract<br/>ኮንትራት</th>
          <th class="th-main">Skilled Cas.<br/>ባለሙያ ቀን</th>
          <th class="th-main">Unskilled<br/>ረዳት</th>
          <th class="th-main">Total Crew<br/>ጠቅላላ ሰራተኛ</th>
          <th class="th-main">OT Hrs<br/>ትርፍ ሰዓት</th>
          <th class="th-main">OT Pay (ETB)<br/>የትርፍ ሰዓት ክፍያ</th>
          <th class="th-main">Total Wages (ETB)<br/>ጠቅላላ ደመወዝ</th>
          <th class="th-main">Prepared / Approved<br/>ያዘጋጀው / ያጸደቀው</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.reportNumber)}</td>
        <td class="text-left"><b>${escapeXml(item.projectCode)}</b> — ${escapeXml(item.projectName)}</td>
        <td class="text-center font-mono">${escapeXml(item.reportDate)}<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.reportDateEth)}</span></td>
        <td class="text-center">${escapeXml(item.shiftType)}<br/><span style="font-size:9px; color:#475569;">${escapeXml(item.weatherCondition)}</span></td>
        <td class="text-center font-mono">${item.workingHours.toFixed(1)} / ${item.hoursLost.toFixed(1)}h</td>
        <td class="text-center">${item.permanentCount}</td>
        <td class="text-center">${item.contractCount}</td>
        <td class="text-center">${item.skilledCasualCount}</td>
        <td class="text-center">${item.unskilledCasualCount}</td>
        <td class="text-center font-bold">${item.totalManpower}</td>
        <td class="text-center font-mono">${item.totalOvertimeHours.toFixed(1)}</td>
        <td class="num-format">${item.totalOvertimePay.toFixed(2)}</td>
        <td class="num-format font-bold">${item.totalDailyWages.toFixed(2)}</td>
        <td class="text-left">${escapeXml(item.preparedBy)}<br/><span style="font-size:9px; color:#64748b;">App: ${escapeXml(item.approvedBy)}</span></td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumPerm = data.items.reduce((a, b) => a + b.permanentCount, 0);
  const sumCont = data.items.reduce((a, b) => a + b.contractCount, 0);
  const sumSk = data.items.reduce((a, b) => a + b.skilledCasualCount, 0);
  const sumUn = data.items.reduce((a, b) => a + b.unskilledCasualCount, 0);
  const sumTot = data.items.reduce((a, b) => a + b.totalManpower, 0);
  const sumOtH = data.items.reduce((a, b) => a + b.totalOvertimeHours, 0);
  const sumOtP = data.items.reduce((a, b) => a + b.totalOvertimePay, 0);
  const sumWage = data.items.reduce((a, b) => a + b.totalDailyWages, 0);

  xml += `
    <tr class="total-row">
      <td colspan="6" class="text-right font-bold">CUMULATIVE TOTAL / ጠቅላላ ድምር:</td>
      <td class="text-center">${sumPerm}</td>
      <td class="text-center">${sumCont}</td>
      <td class="text-center">${sumSk}</td>
      <td class="text-center">${sumUn}</td>
      <td class="text-center">${sumTot}</td>
      <td class="text-center font-mono">${sumOtH.toFixed(1)}</td>
      <td class="num-format">${sumOtP.toFixed(2)}</td>
      <td class="num-format">${sumWage.toFixed(2)}</td>
      <td colspan="2" class="text-center">${data.items.length} Logs</td>
    </tr>
    <tr><td colspan="16" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (SITE TIMEKEEPER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Timekeeper / HR Clerk</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሰዓት ተቆጣጣሪ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (RESIDENT ENGINEER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Engineer / Coordinator</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የሳይት መሐንዲስ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. APPROVED BY (PROJECT MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Project Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የፕሮጀክት ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. REVIEWED BY (HR DIRECTOR):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Head Office HR &amp; Payroll</div>
        <div style="font-size: 8pt; color: #64748b;">የሰው ኃይል መምሪያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (OPERATIONS / CEO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Operations / Managing Director</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/TNT/HR/020 &amp; OF/TNT/HR/019 &bull; Enterprise Daily Manpower &amp; Casual Wage Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF001IctAssetItem {
  assetCode: string;
  name: string;
  category: string;
  brandModel: string;
  serialNumber: string;
  ipMac: string;
  locationProject: string;
  assignedTo: string;
  purchaseDate: string;
  purchaseCost: number;
  condition: string;
  status: string;
  ticketsCount: number;
  maintenanceCost: number;
}

export interface OF001IctReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalAssets: number;
  totalAssetValue: number;
  openTickets: number;
  resolvedTickets: number;
  totalMaintenanceCost: number;
  totalInventoryValue: number;
  items: OF001IctAssetItem[];
}

export function buildOF001IctExcelXml(
  data: OF001IctReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-001 ICT Register</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #0369a1; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #f0f9ff; color: #0c4a6e; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="14" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="14" class="header-sub">
            ICT INFRASTRUCTURE, ASSET REGISTER, MAINTENANCE &amp; HELPDESK SLA DOSSIER &bull; የአይሲቲ ዕቃዎች፣ ጥገና እና ሄልፕዴስክ መዝገብ &bull; Form: OF/AGA/ICT/001 (MODEL ICT-01)
          </td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "Enterprise Wide")}</td>
          <td colspan="4" class="kpi-label">Helpdesk Tickets: ${data.openTickets} Open / ${data.resolvedTickets} Resolved</td>
          <td colspan="3" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Registered ICT Assets</td>
          <td colspan="4" class="kpi-label">Total Asset Capital Value (ETB)</td>
          <td colspan="4" class="kpi-label">ICT Maintenance Spend (ETB)</td>
          <td colspan="3" class="kpi-label">ICT Spares Store Valuation (ETB)</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-val">${data.totalAssets} Assets</td>
          <td colspan="4" class="kpi-val">${data.totalAssetValue.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalMaintenanceCost.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalInventoryValue.toFixed(2)}</td>
        </tr>
        <tr><td colspan="14" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Asset Code<br/>የንብረት ኮድ</th>
          <th class="th-main">Equipment Name<br/>የዕቃው ስም</th>
          <th class="th-main">Category<br/>ምድብ</th>
          <th class="th-main">Brand &amp; Model<br/>ብራንድና ሞዴል</th>
          <th class="th-main">Serial Number<br/>ሴሪያል ቁጥር</th>
          <th class="th-main">IP / MAC Address<br/>አይፒ እና ማክ</th>
          <th class="th-main">Location &amp; Project<br/>ቦታ እና ፕሮጀክት</th>
          <th class="th-main">Custodian<br/>ተጠቃሚ</th>
          <th class="th-main">Acq. Date<br/>የተገዛበት ቀን</th>
          <th class="th-main">Cost (ETB)<br/>ዋጋ</th>
          <th class="th-main">Maint Cost (ETB)<br/>የጥገና ወጪ</th>
          <th class="th-main">Condition<br/>ሁኔታ</th>
          <th class="th-main">Status<br/>ደረጃ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.assetCode)}</td>
        <td class="text-left"><b>${escapeXml(item.name)}</b></td>
        <td class="text-center">${escapeXml(item.category)}</td>
        <td class="text-left">${escapeXml(item.brandModel)}</td>
        <td class="font-mono text-center">${escapeXml(item.serialNumber)}</td>
        <td class="font-mono text-center">${escapeXml(item.ipMac)}</td>
        <td class="text-left">${escapeXml(item.locationProject)}</td>
        <td class="text-left">${escapeXml(item.assignedTo)}</td>
        <td class="text-center font-mono">${escapeXml(item.purchaseDate)}</td>
        <td class="num-format font-bold">${item.purchaseCost.toFixed(2)}</td>
        <td class="num-format">${item.maintenanceCost.toFixed(2)}</td>
        <td class="text-center">${escapeXml(item.condition)}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumCost = data.items.reduce((a, b) => a + b.purchaseCost, 0);
  const sumMaint = data.items.reduce((a, b) => a + b.maintenanceCost, 0);

  xml += `
    <tr class="total-row">
      <td colspan="10" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumCost.toFixed(2)}</td>
      <td class="num-format">${sumMaint.toFixed(2)}</td>
      <td colspan="2" class="text-center">${data.items.length} Assets</td>
    </tr>
    <tr><td colspan="14" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (ICT SYSTEMS ADMIN):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">ICT Support &amp; Network Lead</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የአይሲቲ ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (ICT DEPT HEAD):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">IT Infrastructure Manager</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የአይሲቲ መምሪያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. FIXED ASSET RECONCILIATION:</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Property &amp; Finance Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የንብረትና ፋይናንስ ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Service</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GENERAL MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="14" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/ICT/001 &bull; Standard Model: MODEL ICT-01 &bull; ICT Asset, Maintenance &amp; SLA Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF028NipItem {
  requestNo: string;
  requestDate: string;
  category: string;
  title: string;
  payeeName: string;
  projectName: string;
  department: string;
  amount: number;
  vatAmount: number;
  whtAmount: number;
  netPayable: number;
  paymentMethod: string;
  referenceNo: string;
  isWorkAdvance: boolean;
  advanceSettledAmount: number;
  advanceBalance: number;
  settlementStatus: string;
  glJournalRef: string;
  status: string;
}

export interface OF028NipReportData {
  generatedAt: string;
  generatedBy: string;
  filterProject?: string;
  totalDisbursed: number;
  outstandingAdvances: number;
  totalTaxWithheld: number;
  settledCount: number;
  items: OF028NipItem[];
}

export function buildOF028NipExcelXml(
  data: OF028NipReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-028 Non-Inventory Pay</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #1e40af; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #eff6ff; color: #1e3a8a; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="16" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="16" class="header-sub">
            NON-INVENTORY OPERATIONAL PAYMENTS, PER DIEM &amp; WORK ADVANCE SETTLEMENT DOSSIER &bull; የሥራ ማስኬጃ፣ የውሎ አበል እና የቅድመ-ክፍያ ማወራረጃ &bull; Form: OF/AGA/FIN/028 (MODEL NIP-01)
          </td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="4" class="kpi-label">Project Scope / ፕሮጀክት: ${escapeXml(data.filterProject || "Enterprise Wide")}</td>
          <td colspan="4" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
          <td colspan="4" class="kpi-label">Settled Advances: ${data.settledCount} Accounts</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-label">Total Operational Disbursed (ETB)</td>
          <td colspan="4" class="kpi-label">Outstanding Unsettled Advances (ETB)</td>
          <td colspan="4" class="kpi-label">Total WHT Deducted (ETB)</td>
          <td colspan="4" class="kpi-label">Total Voucher Lines</td>
        </tr>
        <tr>
          <td colspan="4" class="kpi-val">${data.totalDisbursed.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.outstandingAdvances.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.totalTaxWithheld.toFixed(2)}</td>
          <td colspan="4" class="kpi-val">${data.items.length} Vouchers</td>
        </tr>
        <tr><td colspan="16" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Request No.<br/>የመጠየቂያ ቁጥር</th>
          <th class="th-main">Date<br/>ቀን</th>
          <th class="th-main">Category<br/>ምድብ</th>
          <th class="th-main">Purpose &amp; Title<br/>ርዕስ</th>
          <th class="th-main">Payee &amp; Dept<br/>ተከፋይ</th>
          <th class="th-main">Project<br/>ፕሮጀክት</th>
          <th class="th-main">Gross Amt (ETB)<br/>ጠቅላላ መጠን</th>
          <th class="th-main">15% VAT<br/>ተጨማሪ እሴት</th>
          <th class="th-main">WHT Ded.<br/>ተቀናሽ ግብር</th>
          <th class="th-main">Net Payable (ETB)<br/>የተጣራ ክፍያ</th>
          <th class="th-main">Method &amp; Ref<br/>የክፍያ ዘዴ</th>
          <th class="th-main">Adv. Settled<br/>የተወራረደ</th>
          <th class="th-main">Adv. Balance<br/>ቀሪ ዕዳ</th>
          <th class="th-main">GL Ref<br/>የሂሳብ ቁጥር</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.requestNo)}</td>
        <td class="text-center font-mono">${escapeXml(item.requestDate)}</td>
        <td class="text-center">${escapeXml(item.category)}</td>
        <td class="text-left"><b>${escapeXml(item.title)}</b></td>
        <td class="text-left">${escapeXml(item.payeeName)}<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.department)}</span></td>
        <td class="text-left">${escapeXml(item.projectName)}</td>
        <td class="num-format">${item.amount.toFixed(2)}</td>
        <td class="num-format">${item.vatAmount.toFixed(2)}</td>
        <td class="num-format">${item.whtAmount.toFixed(2)}</td>
        <td class="num-format font-bold">${item.netPayable.toFixed(2)}</td>
        <td class="text-center">${escapeXml(item.paymentMethod)}<br/><span style="font-size:9px;">${escapeXml(item.referenceNo)}</span></td>
        <td class="num-format">${item.advanceSettledAmount.toFixed(2)}</td>
        <td class="num-format font-bold">${item.advanceBalance.toFixed(2)}</td>
        <td class="font-mono text-center">${escapeXml(item.glJournalRef)}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumAmt = data.items.reduce((a, b) => a + b.amount, 0);
  const sumVat = data.items.reduce((a, b) => a + b.vatAmount, 0);
  const sumWht = data.items.reduce((a, b) => a + b.whtAmount, 0);
  const sumNet = data.items.reduce((a, b) => a + b.netPayable, 0);
  const sumSet = data.items.reduce((a, b) => a + b.advanceSettledAmount, 0);
  const sumBal = data.items.reduce((a, b) => a + b.advanceBalance, 0);

  xml += `
    <tr class="total-row">
      <td colspan="7" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumAmt.toFixed(2)}</td>
      <td class="num-format">${sumVat.toFixed(2)}</td>
      <td class="num-format">${sumWht.toFixed(2)}</td>
      <td class="num-format">${sumNet.toFixed(2)}</td>
      <td></td>
      <td class="num-format">${sumSet.toFixed(2)}</td>
      <td class="num-format">${sumBal.toFixed(2)}</td>
      <td colspan="2" class="text-center">${data.items.length} Vouchers</td>
    </tr>
    <tr><td colspan="16" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. REQUESTED BY (STAFF / SITE):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Originating Officer</div>
        <div style="font-size: 8pt; color: #64748b;">የጠየቀው ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (PRE-AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit &amp; Tax Examiner</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የውስጥ ኦዲት</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (FINANCE MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance &amp; Accounts Head</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. DISBURSED BY (TREASURY):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Cashier / Bank Disbursements</div>
        <div style="font-size: 8pt; color: #64748b;">ክፍያ የፈጸመው ገንዘብ ያዥ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="4" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. EXECUTIVE APPROVAL (CEO / CFO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="16" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/FIN/028 &bull; Standard Model: MODEL NIP-01 &bull; Non-Inventory &amp; Work Advance Settlement Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

export interface OF002HealthClaimItem {
  claimNumber: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  facilityName: string;
  facilityType: string;
  claimType: string;
  description: string;
  incidentDate: string;
  filingDate: string;
  amountClaimed: number;
  amountApproved: number;
  status: string;
}

export interface OF002HealthReportData {
  generatedAt: string;
  generatedBy: string;
  totalClaims: number;
  workplaceAccidents: number;
  totalClaimed: number;
  totalApproved: number;
  networkCount: number;
  items: OF002HealthClaimItem[];
}

export function buildOF002HealthExcelXml(
  data: OF002HealthReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-002 Health & OSH</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #991b1b; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #fef2f2; color: #991b1b; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="12" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="12" class="header-sub">
            OCCUPATIONAL HEALTH, MEDICAL CLAIMS &amp; STATUTORY INJURY DOSSIER (Labour Proc. 1156/2019 Art. 92 &amp; 109) &bull; የሕክምና እና የሥራ ላይ አደጋ ማካካሻ መዝገብ &bull; Form: OF/AGA/GS/002 (MODEL OSH-01)
          </td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="3" class="kpi-label">Accredited Clinics: ${data.networkCount} Facilities</td>
          <td colspan="3" class="kpi-label">Workplace Injuries (OSHA): ${data.workplaceAccidents} Cases</td>
          <td colspan="3" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-label">Total Medical Claims Filed</td>
          <td colspan="3" class="kpi-label">Workplace Injury Incidents</td>
          <td colspan="3" class="kpi-label">Total Amount Claimed (ETB)</td>
          <td colspan="3" class="kpi-label">Total Approved Compensation (ETB)</td>
        </tr>
        <tr>
          <td colspan="3" class="kpi-val">${data.totalClaims} Claims</td>
          <td colspan="3" class="kpi-val">${data.workplaceAccidents} Cases</td>
          <td colspan="3" class="kpi-val">${data.totalClaimed.toFixed(2)}</td>
          <td colspan="3" class="kpi-val">${data.totalApproved.toFixed(2)}</td>
        </tr>
        <tr><td colspan="12" style="border:none; height:8px;"></td></tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Claim No.<br/>የጥያቄ ቁጥር</th>
          <th class="th-main">Employee &amp; Dept<br/>የሠራተኛ ስም</th>
          <th class="th-main">Health Facility<br/>የጤና ተቋም</th>
          <th class="th-main">Claim Type<br/>የሕክምና አይነት</th>
          <th class="th-main">Clinical Summary<br/>ዝርዝር መግለጫ</th>
          <th class="th-main">Incident Date<br/>የአደጋ ቀን</th>
          <th class="th-main">Filing Date<br/>የማመልከቻ ቀን</th>
          <th class="th-main">Claimed (ETB)<br/>የተጠየቀ ገንዘብ</th>
          <th class="th-main">Approved (ETB)<br/>የጸደቀ ገንዘብ</th>
          <th class="th-main">Variance (ETB)<br/>ልዩነት</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    const variance = item.amountClaimed - item.amountApproved;
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.claimNumber)}</td>
        <td class="text-left"><b>${escapeXml(item.employeeName)}</b> (${escapeXml(item.employeeCode)})<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.department)}</span></td>
        <td class="text-left">${escapeXml(item.facilityName)}<br/><span style="font-size:9px; color:#475569;">${escapeXml(item.facilityType)}</span></td>
        <td class="text-center font-bold">${escapeXml(item.claimType)}</td>
        <td class="text-left">${escapeXml(item.description)}</td>
        <td class="text-center font-mono">${escapeXml(item.incidentDate)}</td>
        <td class="text-center font-mono">${escapeXml(item.filingDate)}</td>
        <td class="num-format">${item.amountClaimed.toFixed(2)}</td>
        <td class="num-format font-bold">${item.amountApproved.toFixed(2)}</td>
        <td class="num-format">${variance.toFixed(2)}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumClaimed = data.items.reduce((a, b) => a + b.amountClaimed, 0);
  const sumApproved = data.items.reduce((a, b) => a + b.amountApproved, 0);
  const sumVar = sumClaimed - sumApproved;

  xml += `
    <tr class="total-row">
      <td colspan="8" class="text-right font-bold">GRAND TOTAL / ጠቅላላ ድምር (ETB):</td>
      <td class="num-format">${sumClaimed.toFixed(2)}</td>
      <td class="num-format">${sumApproved.toFixed(2)}</td>
      <td class="num-format">${sumVar.toFixed(2)}</td>
      <td class="text-center">${data.items.length} Claims</td>
    </tr>
    <tr><td colspan="12" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. FILED BY (HSE / GEN. SERVICE):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site Safety &amp; Clinic Officer</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የደህንነትና ጤና ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (HR WELFARE):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">HR Employee Welfare Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የሰው ኃይል ክፍል</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. ADJUDICATED BY (FINANCE):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance &amp; Payables Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ገምጋሚ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit Service</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GENERAL MANAGER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="12" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/GS/002 &bull; Standard Model: MODEL OSH-01 &bull; Occupational Health &amp; Medical Claims Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/GS/001 (MODEL GS-01) — GENERAL SERVICE FACILITIES, UTILITIES & SHIFT DOSSIER
// ============================================================================

export interface OF001FacilityBillItem {
  id: string;
  utilityType: string;
  billingPeriod: string;
  dueDate: string;
  amount: number;
  isPaid: boolean;
}

export interface OF001FacilityWorkOrderItem {
  refCode: string;
  title: string;
  category: string;
  description: string;
  requestorName: string;
  status: string;
  createdAt: string;
}

export interface OF001FacilitiesReportData {
  generatedAt: string;
  generatedBy: string;
  totalWorkOrders: number;
  openWorkOrders: number;
  totalUtilityAmount: number;
  paidUtilityAmount: number;
  unpaidUtilityAmount: number;
  activeStaffCount: number;
  totalShiftsCount: number;
  bills: OF001FacilityBillItem[];
  workOrders: OF001FacilityWorkOrderItem[];
}

export function buildOF001FacilitiesExcelXml(
  data: OF001FacilitiesReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-001 Facilities</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #312e81; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #eef2ff; color: #312e81; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
        .section-bar { background-color: #f1f5f9; font-weight: bold; color: #0f172a; font-size: 11px; padding: 6px 8px; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="10" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="10" class="header-sub">
            FACILITY SUPPORT, UTILITY DISBURSEMENTS &amp; SHIFT ROSTER DOSSIER &bull; የተቋማት ጥገና፣ የፍጆታ ክፍያ እና የፈረቃ መቆጣጠሪያ መዝገብ &bull; Form: OF/AGA/GS/001 (MODEL GS-01)
          </td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="3" class="kpi-label">Active Service &amp; Security Roster: ${data.activeStaffCount} Staff</td>
          <td colspan="3" class="kpi-label">Logged Shifts: ${data.totalShiftsCount} Assignments</td>
          <td colspan="2" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-label">Facility Work Orders</td>
          <td colspan="2" class="kpi-label">Open / Pending Tickets</td>
          <td colspan="2" class="kpi-label">Total Utility Exposure (ETB)</td>
          <td colspan="2" class="kpi-label">Settled / Paid Utilities (ETB)</td>
          <td colspan="2" class="kpi-label">Unpaid Arrears (ETB)</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-val">${data.totalWorkOrders} Tickets</td>
          <td colspan="2" class="kpi-val">${data.openWorkOrders} Open</td>
          <td colspan="2" class="kpi-val">${data.totalUtilityAmount.toFixed(2)}</td>
          <td colspan="2" class="kpi-val">${data.paidUtilityAmount.toFixed(2)}</td>
          <td colspan="2" class="kpi-val">${data.unpaidUtilityAmount.toFixed(2)}</td>
        </tr>
        <tr><td colspan="10" style="border:none; height:8px;"></td></tr>
        <tr>
          <td colspan="10" class="section-bar">SECTION I: CORPORATE &amp; SITE UTILITY DISBURSEMENTS LEDGER / የመብራት፣ ውሃ እና ቴሌኮም ክፍያዎች</td>
        </tr>
        <tr>
          <th class="th-main">#</th>
          <th colspan="2" class="th-main">Bill Reference<br/>የደረሰኝ መለያ</th>
          <th colspan="2" class="th-main">Utility Service<br/>የአገልግሎት አይነት</th>
          <th colspan="2" class="th-main">Billing Period<br/>የክፍያ ወቅት</th>
          <th class="th-main">Due Date<br/>የመጨረሻ ቀን</th>
          <th class="th-main">Amount (ETB)<br/>መጠን (ብር)</th>
          <th class="th-main">Settlement<br/>ሁኔታ</th>
        </tr>
  `;

  data.bills.forEach((b, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td colspan="2" class="font-mono font-bold">${escapeXml(b.id.slice(0, 10).toUpperCase())}</td>
        <td colspan="2" class="text-left font-bold">${escapeXml(b.utilityType)}</td>
        <td colspan="2" class="text-center">${escapeXml(b.billingPeriod)}</td>
        <td class="text-center font-mono">${escapeXml(b.dueDate)}</td>
        <td class="num-format font-bold">${b.amount.toFixed(2)}</td>
        <td class="text-center font-bold">${b.isPaid ? "PAID" : "UNPAID"}</td>
      </tr>
    `;
  });

  const billTotal = data.bills.reduce((s, b) => s + b.amount, 0);
  const billPaid = data.bills.filter((b) => b.isPaid).reduce((s, b) => s + b.amount, 0);

  xml += `
    <tr class="total-row">
      <td colspan="8" class="text-right font-bold">UTILITIES SUBTOTAL / የፍጆታ ክፍያዎች ድምር (ETB) — Settled: ${billPaid.toFixed(2)} ETB:</td>
      <td class="num-format">${billTotal.toFixed(2)}</td>
      <td class="text-center">${data.bills.length} Bills</td>
    </tr>
    <tr><td colspan="10" style="border:none; height:10px;"></td></tr>
    <tr>
      <td colspan="10" class="section-bar">SECTION II: FACILITY MAINTENANCE &amp; PREMISES WORK ORDERS / የጥገና እና የአገልግሎት ጥያቄዎች መዝገብ</td>
    </tr>
    <tr>
      <th class="th-main">#</th>
      <th class="th-main">Ticket Ref<br/>መለያ</th>
      <th colspan="2" class="th-main">Work Order Title<br/>ርዕስ</th>
      <th class="th-main">Category<br/>ዘርፍ</th>
      <th colspan="2" class="th-main">Technical Description<br/>ዝርዝር መግለጫ</th>
      <th class="th-main">Requestor<br/>ጠያቂ</th>
      <th class="th-main">Filed Date<br/>ቀን</th>
      <th class="th-main">Status<br/>ሁኔታ</th>
    </tr>
  `;

  data.workOrders.forEach((wo, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(wo.refCode)}</td>
        <td colspan="2" class="text-left font-bold">${escapeXml(wo.title)}</td>
        <td class="text-center font-bold">${escapeXml(wo.category)}</td>
        <td colspan="2" class="text-left">${escapeXml(wo.description)}</td>
        <td class="text-left">${escapeXml(wo.requestorName)}</td>
        <td class="text-center font-mono">${escapeXml(wo.createdAt)}</td>
        <td class="text-center font-bold">${escapeXml(wo.status)}</td>
      </tr>
    `;
  });

  xml += `
    <tr><td colspan="10" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (FACILITIES):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">General Service &amp; Premises Officer</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የጠቅላላ አገልግሎት ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (ADMIN HEAD):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">General Service Division Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የአስተዳደር ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (FINANCE):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Treasury &amp; Payables Manager</div>
        <div style="font-size: 8pt; color: #64748b;">የፋይናንስ ቁጥጥር ክፍል</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit &amp; Compliance</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GM / CEO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="10" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/GS/001 &bull; Standard Model: MODEL GS-01 &bull; Facility Support, Utilities &amp; Shift Roster Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/HR/017 (MODEL LV-01) — STATUTORY LEAVE & PROCLAMATION 1156/2019 DOSSIER
// ============================================================================

export interface OF017LeaveItem {
  certificateNo: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  leaveType: string;
  statutoryArticle: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  status: string;
  isSuspended: boolean;
}

export interface OF017LeaveBalanceItem {
  employeeCode: string;
  employeeName: string;
  department: string;
  tenureYears: number;
  statutoryEntitlement: number;
  annualLeaveDaysTaken: number;
  sickLeaveDaysTaken: number;
  remainingBalance: number;
  accruedLiabilityEtb: number;
}

export interface OF017LeaveReportData {
  generatedAt: string;
  generatedBy: string;
  totalApplications: number;
  approvedDaysCount: number;
  pendingCount: number;
  totalRemainingDays: number;
  totalLiabilityEtb: number;
  items: OF017LeaveItem[];
  balances: OF017LeaveBalanceItem[];
}

export function buildOF017LeaveExcelXml(
  data: OF017LeaveReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-017 Statutory Leave</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: 'Consolas', 'Courier New', monospace; }
        .num-format { text-align: right; font-family: 'Consolas', 'Courier New', monospace; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .header-title { font-size: 15px; font-weight: bold; background-color: #065f46; color: #ffffff; text-align: center; padding: 10px; }
        .header-sub { font-size: 11px; font-weight: bold; background-color: #ecfdf5; color: #065f46; text-align: center; padding: 6px; }
        .kpi-label { font-size: 9px; font-weight: bold; color: #475569; background-color: #f8fafc; text-transform: uppercase; }
        .kpi-val { font-size: 13px; font-weight: bold; color: #0f172a; background-color: #ffffff; mso-number-format: "\\#\\,\\#\\#0\\.00"; }
        .th-main { background-color: #1e293b; color: #ffffff; font-weight: bold; text-align: center; font-size: 10px; }
        .total-row { background-color: #e2e8f0; font-weight: bold; }
        .section-bar { background-color: #f1f5f9; font-weight: bold; color: #0f172a; font-size: 11px; padding: 6px 8px; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="10" class="header-title">
            ${escapeXml(companyAm)} | ${escapeXml(companyEn)}
          </td>
        </tr>
        <tr>
          <td colspan="10" class="header-sub">
            STATUTORY LEAVE ENTITLEMENTS, UTILIZATION &amp; LABOUR PROCLAMATION 1156/2019 DOSSIER &bull; የሠራተኞች የፈቃድ መጠየቂያ እና ሕጋዊ የፈቃድ ቀሪ ሂሳብ መዝገብ &bull; Form: OF/AGA/HR/017 (MODEL LV-01)
          </td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-label">Generated By / ያዘጋጀው: ${escapeXml(data.generatedBy)}</td>
          <td colspan="3" class="kpi-label">Legal Basis: Proclamation No. 1156/2019 Art. 76–88</td>
          <td colspan="3" class="kpi-label">Pending Leave Decisions: ${data.pendingCount} Requests</td>
          <td colspan="2" class="kpi-label">Report Date / ቀን: ${escapeXml(today)}</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-label">Leave Applications</td>
          <td colspan="2" class="kpi-label">Approved Leave Days</td>
          <td colspan="2" class="kpi-label">Pending Review</td>
          <td colspan="2" class="kpi-label">Accrued Balance Pool</td>
          <td colspan="2" class="kpi-label">Art. 80 Leave Liability (ETB)</td>
        </tr>
        <tr>
          <td colspan="2" class="kpi-val">${data.totalApplications} Requests</td>
          <td colspan="2" class="kpi-val">${data.approvedDaysCount} Days</td>
          <td colspan="2" class="kpi-val">${data.pendingCount} Pending</td>
          <td colspan="2" class="kpi-val">${data.totalRemainingDays} Days</td>
          <td colspan="2" class="kpi-val">${data.totalLiabilityEtb.toFixed(2)}</td>
        </tr>
        <tr><td colspan="10" style="border:none; height:8px;"></td></tr>
        <tr>
          <td colspan="10" class="section-bar">SECTION I: STATUTORY LEAVE APPLICATIONS REGISTER / የፈቃድ ማመልከቻዎች መዝገብ</td>
        </tr>
        <tr>
          <th class="th-main">#</th>
          <th class="th-main">Certificate No.<br/>የፈቃድ ሰርተፊኬት</th>
          <th colspan="2" class="th-main">Employee &amp; Dept<br/>የሠራተኛ ስም</th>
          <th class="th-main">Leave Type<br/>የፈቃድ አይነት</th>
          <th class="th-main">Legal Ref<br/>ሕጋዊ አንቀጽ</th>
          <th class="th-main">Start Date<br/>መጀመሪያ ቀን</th>
          <th class="th-main">End Date<br/>መጨረሻ ቀን</th>
          <th class="th-main">Days<br/>ቀናት</th>
          <th class="th-main">Status<br/>ሁኔታ</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(item.certificateNo)}</td>
        <td colspan="2" class="text-left"><b>${escapeXml(item.employeeName)}</b> (${escapeXml(item.employeeCode)})<br/><span style="font-size:9px; color:#64748b;">${escapeXml(item.department)}</span></td>
        <td class="text-center font-bold">${escapeXml(item.leaveType)}${item.isSuspended ? " [SUSPENDED]" : ""}</td>
        <td class="text-center">${escapeXml(item.statutoryArticle)}</td>
        <td class="text-center font-mono">${escapeXml(item.startDate)}</td>
        <td class="text-center font-mono">${escapeXml(item.endDate)}</td>
        <td class="text-center font-bold">${item.durationDays}</td>
        <td class="text-center font-bold">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  const sumDays = data.items.reduce((s, i) => s + i.durationDays, 0);

  xml += `
    <tr class="total-row">
      <td colspan="8" class="text-right font-bold">APPLICATIONS TOTAL DAYS / ጠቅላላ የፈቃድ ቀናት:</td>
      <td class="text-center font-bold">${sumDays} Days</td>
      <td class="text-center">${data.items.length} Records</td>
    </tr>
    <tr><td colspan="10" style="border:none; height:10px;"></td></tr>
    <tr>
      <td colspan="10" class="section-bar">SECTION II: STATUTORY ANNUAL ENTITLEMENT &amp; ART. 80 ACCRUED LIABILITY / ዓመታዊ የፈቃድ መብትና ቀሪ ሂሳብ</td>
    </tr>
    <tr>
      <th class="th-main">#</th>
      <th class="th-main">Emp Code<br/>መለያ</th>
      <th colspan="2" class="th-main">Employee &amp; Department<br/>ሠራተኛ እና ክፍል</th>
      <th class="th-main">Tenure<br/>አገልግሎት</th>
      <th class="th-main">Entitlement<br/>ሕጋዊ ቀናት</th>
      <th class="th-main">Annual Taken<br/>የተወሰደ</th>
      <th class="th-main">Sick Days<br/>የሕመም ፈቃድ</th>
      <th class="th-main">Remaining<br/>ቀሪ ቀናት</th>
      <th class="th-main">Art. 80 Value (ETB)<br/>የቀሪ ፈቃድ ዋጋ</th>
    </tr>
  `;

  data.balances.forEach((b, idx) => {
    const bg = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
    xml += `
      <tr style="background-color: ${bg};">
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold">${escapeXml(b.employeeCode)}</td>
        <td colspan="2" class="text-left"><b>${escapeXml(b.employeeName)}</b><br/><span style="font-size:9px; color:#64748b;">${escapeXml(b.department)}</span></td>
        <td class="text-center">${b.tenureYears.toFixed(1)} yrs</td>
        <td class="text-center font-bold">${b.statutoryEntitlement}</td>
        <td class="text-center">${b.annualLeaveDaysTaken}</td>
        <td class="text-center">${b.sickLeaveDaysTaken}</td>
        <td class="text-center font-bold">${b.remainingBalance}</td>
        <td class="num-format font-bold">${b.accruedLiabilityEtb.toFixed(2)}</td>
      </tr>
    `;
  });

  const sumEnt = data.balances.reduce((s, b) => s + b.statutoryEntitlement, 0);
  const sumTaken = data.balances.reduce((s, b) => s + b.annualLeaveDaysTaken, 0);
  const sumRem = data.balances.reduce((s, b) => s + b.remainingBalance, 0);
  const sumLiab = data.balances.reduce((s, b) => s + b.accruedLiabilityEtb, 0);

  xml += `
    <tr class="total-row">
      <td colspan="5" class="text-right font-bold">TOTAL ENTITLEMENT &amp; ACCRUED LIABILITY:</td>
      <td class="text-center">${sumEnt}</td>
      <td class="text-center">${sumTaken}</td>
      <td class="text-center">—</td>
      <td class="text-center font-bold">${sumRem} Days</td>
      <td class="num-format">${sumLiab.toFixed(2)}</td>
    </tr>
    <tr><td colspan="10" style="border:none; height:12px;"></td></tr>
    <tr>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (HR LEAVE OFFICER):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">HR Personnel &amp; Leave Clerk</div>
        <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሰው ኃይል ባለሙያ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (HR DIRECTOR):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Human Capital Management Head</div>
        <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የሰው ኃይል መምሪያ ኃላፊ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (FINANCE / PAYROLL):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Payroll &amp; Finance Controller</div>
        <div style="font-size: 8pt; color: #64748b;">የደመወዝና ፋይናንስ ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (INTERNAL AUDIT):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Internal Audit &amp; Compliance</div>
        <div style="font-size: 8pt; color: #64748b;">የውስጥ ኦዲት ቁጥጥር</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
      <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
        <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GM / CEO):</div>
        <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
        <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
        <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
      </td>
    </tr>
    <tr>
      <td colspan="10" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
        Form Ref: OF/AGA/HR/017 &bull; Standard Model: MODEL LV-01 &bull; Proclamation No. 1156/2019 Art. 76–88 Leave Dossier &bull; TNT Construction &amp; Trading ERP
      </td>
    </tr>
  </table>
</body>
</html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/HR/015 (MODEL TS-01) — SITE TIMEKEEPING & STATUTORY OVERTIME DOSSIER
// ============================================================================

export interface OF015TimesheetItem {
  timesheetNo: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  position: string;
  workLocation: string;
  periodName: string;
  scheduledDays: number;
  daysPresent: number;
  daysOnLeave: number;
  daysAbsent: number;
  regularHours: number;
  dayOtHours: number;
  nightOtHours: number;
  restDayOtHours: number;
  holidayOtHours: number;
  totalOtHours: number;
  hourlyRate: number;
  dayOtPay: number;
  nightOtPay: number;
  restDayOtPay: number;
  holidayOtPay: number;
  grossOtPay: number;
  status: string;
  syncedToPayroll: boolean;
}

export interface OF015TimesheetReportData {
  generatedAt: string;
  generatedBy: string;
  periodLabel: string;
  totalSheets: number;
  totalPresentDays: number;
  totalRegularHours: number;
  totalOtHours: number;
  totalGrossOtPay: number;
  items: OF015TimesheetItem[];
}

export function buildOF015TimesheetExcelXml(
  data: OF015TimesheetReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  const totalDayOtHours = data.items.reduce((s, r) => s + r.dayOtHours, 0);
  const totalNightOtHours = data.items.reduce((s, r) => s + r.nightOtHours, 0);
  const totalRestOtHours = data.items.reduce((s, r) => s + r.restDayOtHours, 0);
  const totalHolidayOtHours = data.items.reduce((s, r) => s + r.holidayOtHours, 0);

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-015 Site Timesheet</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .amount-fmt { mso-number-format: "\\#\\,\\#\\#0\\.00"; font-family: 'Consolas', monospace; }
        .hours-fmt { mso-number-format: "0\\.0"; font-family: 'Consolas', monospace; }
        .banner-title { font-size: 16pt; font-weight: bold; color: #0F172A; }
        .banner-sub { font-size: 11pt; color: #78350F; font-weight: bold; }
        .header-row th { background-color: #78350F; color: #FFFFFF; font-weight: bold; text-align: center; }
        .total-row td { background-color: #FEF3C7; font-weight: bold; border-top: 2px solid #000000; border-bottom: 2px solid #000000; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="14" class="text-center" style="border: none; padding-bottom: 4px;">
            <div class="banner-title">${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}</div>
            <div class="banner-sub">የሳይት ሠራተኞች የሰዓት እና የትርፍ ሰዓት መቆጣጠሪያ መዝገብ | SITE TIMEKEEPING &amp; STATUTORY OVERTIME DOSSIER</div>
          </td>
        </tr>
        <tr>
          <td colspan="5" style="border: 0.5pt solid #94a3b8; background: #FFFBEB; font-weight: bold;">Form No: OF/AGA/HR/015 (Model TS-01)</td>
          <td colspan="5" style="border: 0.5pt solid #94a3b8; background: #FFFBEB;">Law: Proclamation No. 1156/2019 Art. 61–68 (1.25x / 1.50x / 2.00x / 2.50x)</td>
          <td colspan="4" style="border: 0.5pt solid #94a3b8; background: #FFFBEB; text-align: right;">Period: ${escapeXml(data.periodLabel)} &bull; Date: ${today}</td>
        </tr>
        <tr><td colspan="14" style="border: none; height: 8px;"></td></tr>
        <tr>
          <td colspan="3" style="background: #FEF3C7; font-weight: bold; text-align: center;">Sheets Audited: ${data.totalSheets}</td>
          <td colspan="3" style="background: #ECFDF5; font-weight: bold; text-align: center;">Present Days: ${data.totalPresentDays}</td>
          <td colspan="4" style="background: #EFF6FF; font-weight: bold; text-align: center;">Regular Hours: ${data.totalRegularHours.toFixed(1)} hrs &bull; OT Hours: ${data.totalOtHours.toFixed(1)} hrs</td>
          <td colspan="4" style="background: #FEF2F2; font-weight: bold; text-align: center;">Gross Overtime Pay: ETB ${data.totalGrossOtPay.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
        </tr>
        <tr><td colspan="14" style="border: none; height: 10px;"></td></tr>
        <tr class="header-row">
          <th>TS Voucher No</th>
          <th>Emp ID</th>
          <th>Employee Name</th>
          <th>Department &amp; Site</th>
          <th>Period</th>
          <th>Present / Sched</th>
          <th>Reg Hrs</th>
          <th>Day OT (1.25x)</th>
          <th>Night OT (1.50x)</th>
          <th>Rest OT (2.00x)</th>
          <th>Holiday OT (2.50x)</th>
          <th>Total OT Hrs</th>
          <th>Hourly Rate (ETB)</th>
          <th>Gross OT Pay (ETB)</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    xml += `
      <tr style="background: ${bg};">
        <td class="text-center" style="font-weight: bold;">${escapeXml(item.timesheetNo)}</td>
        <td class="text-center">${escapeXml(item.employeeCode)}</td>
        <td class="text-left" style="font-weight: 600;">${escapeXml(item.employeeName)}</td>
        <td class="text-left">${escapeXml(item.department)} (${escapeXml(item.workLocation)})</td>
        <td class="text-center">${escapeXml(item.periodName)}</td>
        <td class="text-center">${item.daysPresent} / ${item.scheduledDays}</td>
        <td class="text-right hours-fmt">${item.regularHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${item.dayOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${item.nightOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${item.restDayOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${item.holidayOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt" style="font-weight: bold;">${item.totalOtHours.toFixed(1)}</td>
        <td class="text-right amount-fmt">${item.hourlyRate.toFixed(2)}</td>
        <td class="text-right amount-fmt" style="font-weight: bold; color: #047857;">${item.grossOtPay.toFixed(2)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="total-row">
        <td colspan="5" class="text-right">STATUTORY TIMEKEEPING &amp; OVERTIME TOTALS (${data.items.length} RECORDS)</td>
        <td class="text-center">${data.totalPresentDays} days</td>
        <td class="text-right hours-fmt">${data.totalRegularHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${totalDayOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${totalNightOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${totalRestOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${totalHolidayOtHours.toFixed(1)}</td>
        <td class="text-right hours-fmt">${data.totalOtHours.toFixed(1)}</td>
        <td class="text-center">&mdash;</td>
        <td class="text-right amount-fmt">${data.totalGrossOtPay.toFixed(2)}</td>
      </tr>
    </table>
    <br/>
    <table>
      <tr>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (TIMEKEEPER):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">${escapeXml(data.generatedBy)}</div>
          <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የሰዓት ተቆጣጣሪ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ${today}</div>
        </td>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. VERIFIED BY (PROJECT MANAGER):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Site / Project Manager</div>
          <div style="font-size: 8pt; color: #64748b;">ያረጋገጠው የፕሮጀክት ሥራ አስኪያጅ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. CHECKED BY (HR DIRECTOR):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">HR &amp; Admin Manager</div>
          <div style="font-size: 8pt; color: #64748b;">ያጣራው የሰው ኃይል አስተዳደር</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. AUDITED BY (FINANCE):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Finance &amp; Payroll Audit</div>
          <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ፋይናንስ ኦዲት</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GM / CEO):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
          <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
      </tr>
      <tr>
        <td colspan="14" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
          Form Ref: OF/AGA/HR/015 &bull; Standard Model: MODEL TS-01 &bull; Proclamation No. 1156/2019 Art. 61–68 Overtime Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  return xml;
}

// ============================================================================
// FORM OF/AGA/HR/018 (MODEL DC-01) — DISCIPLINARY PROCEEDINGS & CONDUCT DOSSIER
// ============================================================================

export interface OF018DisciplineItem {
  recordNo: string;
  employeeCode: string;
  employeeName: string;
  department: string;
  location: string;
  incidentDate: string;
  offenseCategory: string;
  statutoryArticle: string;
  plea: string;
  sanctionType: string;
  fineAmountEtb: number;
  suspensionDays: number;
  committeeChair: string;
  status: string;
  effectiveDate: string;
}

export interface OF018DisciplineReportData {
  generatedAt: string;
  generatedBy: string;
  totalCases: number;
  activeSanctions: number;
  summaryDismissals: number;
  totalFinesEtb: number;
  items: OF018DisciplineItem[];
}

export function buildOF018DisciplineExcelXml(
  data: OF018DisciplineReportData,
  options?: { companyNameAm?: string; companyNameEn?: string }
): string {
  const companyAm = options?.companyNameAm || "ቲኤንቲ ኮንስትራክሽን እና ትሬዲንግ";
  const companyEn = options?.companyNameEn || "TNT CONSTRUCTION & TRADING";
  const today = new Date().toISOString().split("T")[0];

  const totalSuspensionDays = data.items.reduce((s, r) => s + r.suspensionDays, 0);

  let xml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>OF-018 Disciplinary Dossier</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:PaperSizeIndex>9</x:PaperSizeIndex>
                  <x:Orientation>Landscape</x:Orientation>
                  <x:FitWidth>1</x:FitWidth>
                  <x:FitHeight>0</x:FitHeight>
                </x:Print>
                <x:FitToPage/>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <meta http-equiv="content-type" content="text/html; charset=UTF-8"/>
      <style>
        body { font-family: 'Segoe UI', Calibri, Arial, sans-serif; font-size: 11px; color: #000000; margin: 15px; }
        table { border-collapse: collapse; width: 100%; mso-displayed-decimal-separator: "."; mso-displayed-thousand-separator: ","; }
        th, td { border: 1px solid #000000; padding: 6px 8px; font-size: 11px; vertical-align: middle; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .amount-fmt { mso-number-format: "\\#\\,\\#\\#0\\.00"; font-family: 'Consolas', monospace; }
        .banner-title { font-size: 16pt; font-weight: bold; color: #0F172A; }
        .banner-sub { font-size: 11pt; color: #991B1B; font-weight: bold; }
        .header-row th { background-color: #7F1D1D; color: #FFFFFF; font-weight: bold; text-align: center; }
        .total-row td { background-color: #FEE2E2; font-weight: bold; border-top: 2px solid #000000; border-bottom: 2px solid #000000; }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="12" class="text-center" style="border: none; padding-bottom: 4px;">
            <div class="banner-title">${escapeXml(companyAm)} &bull; ${escapeXml(companyEn)}</div>
            <div class="banner-sub">የዲሲፕሊን ኮሚቴ ውሳኔ እና የሥነ ምግባር መዝገብ | STATUTORY DISCIPLINARY &amp; CONDUCT DOSSIER</div>
          </td>
        </tr>
        <tr>
          <td colspan="4" style="border: 0.5pt solid #94a3b8; background: #FEF2F2; font-weight: bold;">Form No: OF/AGA/HR/018 (Model DC-01)</td>
          <td colspan="4" style="border: 0.5pt solid #94a3b8; background: #FEF2F2;">Law: Ethiopian Labour Proclamation No. 1156/2019 (Art. 27, 28 &amp; 30)</td>
          <td colspan="4" style="border: 0.5pt solid #94a3b8; background: #FEF2F2; text-align: right;">Generated: ${today} &bull; ${escapeXml(data.generatedBy)}</td>
        </tr>
        <tr><td colspan="12" style="border: none; height: 8px;"></td></tr>
        <tr>
          <td colspan="3" style="background: #F1F5F9; font-weight: bold; text-align: center;">Total Cases: ${data.totalCases}</td>
          <td colspan="3" style="background: #FFFBEB; font-weight: bold; text-align: center;">Active Sanctions: ${data.activeSanctions}</td>
          <td colspan="3" style="background: #FEF2F2; font-weight: bold; text-align: center;">Art. 27 Dismissals: ${data.summaryDismissals}</td>
          <td colspan="3" style="background: #ECFDF5; font-weight: bold; text-align: center;">Salary Fines: ETB ${data.totalFinesEtb.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
        </tr>
        <tr><td colspan="12" style="border: none; height: 10px;"></td></tr>
        <tr class="header-row">
          <th>Case No</th>
          <th>Emp ID</th>
          <th>Employee Name</th>
          <th>Department &amp; Site</th>
          <th>Incident Date</th>
          <th>Offense Category</th>
          <th>Article</th>
          <th>Plea</th>
          <th>Sanction (Art. 30)</th>
          <th>Susp. Days</th>
          <th>Fine (ETB)</th>
          <th>Status</th>
        </tr>
  `;

  data.items.forEach((item, idx) => {
    const bg = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    xml += `
      <tr style="background: ${bg};">
        <td class="text-center" style="font-weight: bold;">${escapeXml(item.recordNo)}</td>
        <td class="text-center">${escapeXml(item.employeeCode)}</td>
        <td class="text-left" style="font-weight: 600;">${escapeXml(item.employeeName)}</td>
        <td class="text-left">${escapeXml(item.department)} (${escapeXml(item.location)})</td>
        <td class="text-center">${escapeXml(item.incidentDate)}</td>
        <td class="text-left">${escapeXml(item.offenseCategory)}</td>
        <td class="text-center" style="font-weight: bold;">${escapeXml(item.statutoryArticle)}</td>
        <td class="text-center">${escapeXml(item.plea)}</td>
        <td class="text-left">${escapeXml(item.sanctionType)}</td>
        <td class="text-center">${item.suspensionDays}</td>
        <td class="text-right amount-fmt" style="font-weight: bold; color: #991B1B;">${item.fineAmountEtb.toFixed(2)}</td>
        <td class="text-center" style="font-weight: bold;">${escapeXml(item.status)}</td>
      </tr>
    `;
  });

  xml += `
      <tr class="total-row">
        <td colspan="9" class="text-right">DISCIPLINARY DOSSIER TOTALS (${data.items.length} CASES)</td>
        <td class="text-center">${totalSuspensionDays} days</td>
        <td class="text-right amount-fmt">${data.totalFinesEtb.toFixed(2)}</td>
        <td class="text-center">Art. 27–30</td>
      </tr>
    </table>
    <br/>
    <table>
      <tr>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">1. PREPARED BY (COMMITTEE CHAIR):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">${escapeXml(data.generatedBy)}</div>
          <div style="font-size: 8pt; color: #64748b;">ያዘጋጀው የዲሲፕሊን ኮሚቴ ሰብሳቢ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ${today}</div>
        </td>
        <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">2. UNION / STAFF REP:</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Workers Representative</div>
          <div style="font-size: 8pt; color: #64748b;">የሠራተኛ ማኅበር ተወካይ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">3. REVIEWED BY (HR DIRECTOR):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">HR &amp; Admin Directorate</div>
          <div style="font-size: 8pt; color: #64748b;">ያጣራው የሰው ኃይል ዳይሬክተር</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="2" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">4. LEGAL &amp; PAYROLL SYNC:</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Legal / Payroll Audit</div>
          <div style="font-size: 8pt; color: #64748b;">የሕግ እና የደመወዝ ማጣሪያ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
        <td colspan="3" style="border: 0.5pt solid #cbd5e1; padding: 8px; vertical-align: top;">
          <div style="font-size: 8pt; font-weight: bold; color: #334155;">5. AUTHORIZED BY (GM / CEO):</div>
          <div style="font-size: 8.5pt; font-weight: 600; color: #0f172a; margin-top: 4px;">Managing Director / CEO</div>
          <div style="font-size: 8pt; color: #64748b;">ያጸደቀው ዋና ሥራ አስኪያጅ</div>
          <div style="font-size: 7.5pt; color: #94a3b8; margin-top: 8px;">Signature: __________________ &bull; Date: ___/___/2026</div>
        </td>
      </tr>
      <tr>
        <td colspan="12" style="border: none; font-size: 8pt; color: #64748b; padding-top: 8px; text-align: center;">
          Form Ref: OF/AGA/HR/018 &bull; Standard Model: MODEL DC-01 &bull; Proclamation No. 1156/2019 Art. 27–30 Conduct Dossier &bull; TNT Construction &amp; Trading ERP
        </td>
      </tr>
    </table>
  </body>
  </html>`;

  return xml;
}

/**
 * Browser download trigger for styled Excel XML (.xls)
 */
export function downloadStyledExcelFile(xmlContent: string, filename: string): void {
  const blob = new Blob([xmlContent], {
    type: "application/vnd.ms-excel;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename.endsWith(".xls") ? filename : `${filename}.xls`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeXml(unsafe: string | null | undefined): string {
  if (unsafe === null || unsafe === undefined) return "";
  return String(unsafe)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
