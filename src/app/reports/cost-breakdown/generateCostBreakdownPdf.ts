import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { CategoryGroup, CostBreakdownSummary } from "./types";
import { DEFAULT_COMPANY_SETTINGS } from "@/lib/companySettingsConstants";

export interface PdfExportOptions {
  groups: CategoryGroup[];
  summary: CostBreakdownSummary;
  projectName: string;
  projectCode?: string;
  selectedCategory: string;
  selectedStatus: string;
  searchQuery: string;
  activePreset: "all" | "labour" | "material" | "equipment" | "summary";
  companySetting?: {
    companyNameEn?: string | null;
    companyNameAm?: string | null;
    grade?: string | null;
    tinNumber?: string | null;
    vatNumber?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
  } | null;
}

export function buildCostBreakdownPdfDoc({
  groups,
  summary,
  projectName,
  projectCode,
  selectedCategory,
  selectedStatus,
  searchQuery,
  activePreset,
  companySetting,
}: PdfExportOptions): jsPDF {
  // Landscape A3 format (1190.55 pt x 841.89 pt) provides optimal width for 30 columns
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "pt",
    format: "a3",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 28;

  // Company Information
  const companyEn = companySetting?.companyNameEn || DEFAULT_COMPANY_SETTINGS.companyNameEn;
  const companyAm = companySetting?.companyNameAm || DEFAULT_COMPANY_SETTINGS.companyNameAm;
  const grade = companySetting?.grade || DEFAULT_COMPANY_SETTINGS.grade;
  const tin = companySetting?.tinNumber || DEFAULT_COMPANY_SETTINGS.tinNumber;
  const vat = companySetting?.vatNumber || DEFAULT_COMPANY_SETTINGS.vatNumber;
  const phone = companySetting?.phone || DEFAULT_COMPANY_SETTINGS.phone;
  const email = companySetting?.email || DEFAULT_COMPANY_SETTINGS.email;
  const address = companySetting?.address || DEFAULT_COMPANY_SETTINGS.address;

  // Header Box
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, margin, pageWidth - margin * 2, 85, "F");
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, margin, pageWidth - margin * 2, 85, "S");

  // Company Name & Credentials
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138); // Navy blue
  doc.text(companyEn, margin + 14, margin + 22);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`${companyAm}  •  ${grade}  •  ISO 9001:2015 Certified Enterprise`, margin + 14, margin + 37);

  doc.setFontSize(8.5);
  doc.text(
    `Head Office: ${address}  |  Tel: ${phone}  |  Email: ${email}  |  TIN: ${tin}  |  VAT Reg: ${vat}`,
    margin + 14,
    margin + 52
  );

  // Document Info Block (Right Aligned)
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  doc.text("DOCUMENT REF: OF/AGA/ENG/030", pageWidth - margin - 14, margin + 20, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text("FORM MODEL: OF-030 • FIDIC / MoWUD Standard", pageWidth - margin - 14, margin + 32, { align: "right" });
  doc.text(`DATE: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}`, pageWidth - margin - 14, margin + 44, { align: "right" });
  doc.text("CURRENCY: Ethiopian Birr (ETB)", pageWidth - margin - 14, margin + 56, { align: "right" });

  // Banner Title Bar
  doc.setFillColor(30, 58, 138);
  doc.rect(margin, margin + 65, pageWidth - margin * 2, 22, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text("30-COLUMN BUDGET & COST BREAKDOWN REPORT (ENGINEERING STANDARD RATE ANALYSIS)", pageWidth / 2, margin + 80, { align: "center" });

  // Project & Active Filter Info Strip
  const filterDesc = [
    `Project: ${projectCode ? `${projectCode} - ` : ""}${projectName}`,
    `Category: ${selectedCategory}`,
    selectedStatus !== "All" ? `Status: ${selectedStatus}` : null,
    searchQuery ? `Search: "${searchQuery}"` : null,
    `Matrix View: ${activePreset.toUpperCase()}`,
    `Items Certified: ${summary.itemCount}`,
  ]
    .filter(Boolean)
    .join("   |   ");

  doc.setFillColor(241, 245, 249);
  doc.rect(margin, margin + 92, pageWidth - margin * 2, 18, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text(filterDesc, margin + 10, margin + 104);

  // Define Columns & Headers based on activePreset
  let headRows: string[][] = [];
  if (activePreset === "all") {
    headRows = [
      [
        "BOQ METADATA & REVENUE (1-10)",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "LABOUR (11-15)",
        "",
        "",
        "",
        "",
        "MATERIAL (16-19)",
        "",
        "",
        "",
        "EQUIPMENT (20-25)",
        "",
        "",
        "",
        "",
        "",
        "FINANCIAL SUMMARY (26-29)",
        "",
        "",
        "",
      ],
      [
        "Cat",
        "Item",
        "Description",
        "Unit",
        "Rate",
        "Qty",
        "Revenue",
        "Dur",
        "Start",
        "End",
        "Trade",
        "No.",
        "Hrs",
        "Wage",
        "Amount",
        "Material Desc",
        "Unit",
        "Qty",
        "Rate",
        "Equipment Desc",
        "Days",
        "No.",
        "Hrs",
        "Rate",
        "Amount",
        "Budget",
        "P/L",
        "%",
        "Status",
      ],
    ];
  } else if (activePreset === "labour") {
    headRows = [
      [
        "BOQ METADATA & REVENUE",
        "",
        "",
        "",
        "",
        "",
        "",
        "LABOUR RESOURCE DECOMPOSITION",
        "",
        "",
        "",
        "",
        "FINANCIAL SUMMARY",
        "",
        "",
      ],
      [
        "Cat",
        "Item",
        "Description",
        "Unit",
        "Rate",
        "Qty",
        "Revenue",
        "Trade",
        "No.",
        "Hours",
        "Wage",
        "Labour Cost",
        "Total Budget",
        "P/L",
        "Margin",
      ],
    ];
  } else if (activePreset === "material") {
    headRows = [
      [
        "BOQ METADATA & REVENUE",
        "",
        "",
        "",
        "",
        "",
        "",
        "MATERIAL RESOURCE DECOMPOSITION",
        "",
        "",
        "",
        "",
        "FINANCIAL SUMMARY",
        "",
        "",
      ],
      [
        "Cat",
        "Item",
        "Description",
        "Unit",
        "Rate",
        "Qty",
        "Revenue",
        "Material Desc",
        "Unit",
        "Qty",
        "Rate",
        "Material Cost",
        "Total Budget",
        "P/L",
        "Margin",
      ],
    ];
  } else if (activePreset === "equipment") {
    headRows = [
      [
        "BOQ METADATA & REVENUE",
        "",
        "",
        "",
        "",
        "",
        "",
        "EQUIPMENT RESOURCE DECOMPOSITION",
        "",
        "",
        "",
        "",
        "",
        "FINANCIAL SUMMARY",
        "",
        "",
      ],
      [
        "Cat",
        "Item",
        "Description",
        "Unit",
        "Rate",
        "Qty",
        "Revenue",
        "Equipment Desc",
        "Days",
        "No.",
        "Hours",
        "Rate",
        "Equip Cost",
        "Total Budget",
        "P/L",
        "Margin",
      ],
    ];
  } else {
    // summary preset
    headRows = [
      [
        "BOQ ITEM DETAILS",
        "",
        "",
        "",
        "",
        "",
        "",
        "PROFITABILITY & VARIANCE SUMMARY",
        "",
        "",
        "",
      ],
      [
        "Cat",
        "Item No.",
        "Description",
        "Unit",
        "Rate (ETB)",
        "Contract Qty",
        "Revenue (ETB)",
        "Total Budget (ETB)",
        "Net P/L (ETB)",
        "Margin (%)",
        "Status",
      ],
    ];
  }

  // Build Body Rows from groups
  const bodyRows: any[] = [];

  if (groups.length === 0) {
    bodyRows.push([
      {
        content: `No BOQ line items match the selected filter criteria (${selectedCategory}${selectedStatus !== "All" ? `, Status: ${selectedStatus}` : ""}${searchQuery ? `, Search: "${searchQuery}"` : ""}).`,
        colSpan: headRows[1].length,
        styles: { halign: "center", fontStyle: "italic", textColor: [100, 116, 139], cellPadding: 20 },
      },
    ]);
  } else {
    groups.forEach((group) => {
      // Category Group Divider Header
      bodyRows.push([
        {
          content: `${group.title}   [Revenue: ${group.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB  |  Budget: ${group.totalBudget.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB  |  P/L: ${group.totalPl.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB (${group.marginPercent}%)]`,
          colSpan: headRows[1].length,
          styles: {
            fillColor: [226, 232, 240],
            textColor: [15, 23, 42],
            fontStyle: "bold",
            halign: "left",
            cellPadding: 4,
          },
        },
      ]);

      group.items.forEach((item) => {
        const rowCount = Math.max(
          1,
          item.labour.length,
          item.material.length,
          item.equipment.length
        );

        for (let r = 0; r < rowCount; r++) {
          const l = item.labour[r] || null;
          const m = item.material[r] || null;
          const e = item.equipment[r] || null;
          const isFirst = r === 0;

          if (activePreset === "all") {
            bodyRows.push([
              isFirst ? item.category || "-" : "",
              isFirst ? item.itemNo : "",
              isFirst ? item.description : "",
              isFirst ? item.unit : "",
              isFirst ? item.rate.toFixed(2) : "",
              isFirst ? item.qty.toFixed(2) : "",
              isFirst ? item.revenue.toFixed(2) : "",
              isFirst ? String(item.duration ?? "-") : "",
              isFirst ? String(item.startDate ?? "-") : "",
              isFirst ? String(item.endDate ?? "-") : "",
              l ? l.trade : "-",
              l && l.no !== null ? l.no.toFixed(1) : "-",
              l && l.hours !== null ? l.hours.toFixed(1) : "-",
              l && l.wage !== null ? l.wage.toFixed(2) : "-",
              l && l.amount !== null ? l.amount.toFixed(2) : "-",
              m ? m.desc : "-",
              m ? m.unit ?? "-" : "-",
              m && m.qty !== null ? m.qty.toFixed(2) : "-",
              m && m.rate !== null ? m.rate.toFixed(2) : "-",
              e ? e.desc : "-",
              e && e.days !== null ? e.days.toFixed(1) : "-",
              e && e.no !== null ? String(e.no) : "-",
              e && e.hours !== null ? e.hours.toFixed(1) : "-",
              e && e.rate !== null ? e.rate.toFixed(2) : "-",
              e && e.amount !== null ? e.amount.toFixed(2) : "-",
              isFirst ? item.totalBudget.toFixed(2) : "",
              isFirst ? item.pl.toFixed(2) : "",
              isFirst ? `${item.marginPercent}%` : "",
              isFirst ? item.status : "",
            ]);
          } else if (activePreset === "labour") {
            bodyRows.push([
              isFirst ? item.category || "-" : "",
              isFirst ? item.itemNo : "",
              isFirst ? item.description : "",
              isFirst ? item.unit : "",
              isFirst ? item.rate.toFixed(2) : "",
              isFirst ? item.qty.toFixed(2) : "",
              isFirst ? item.revenue.toFixed(2) : "",
              l ? l.trade : "-",
              l && l.no !== null ? l.no.toFixed(1) : "-",
              l && l.hours !== null ? l.hours.toFixed(1) : "-",
              l && l.wage !== null ? l.wage.toFixed(2) : "-",
              l && l.amount !== null ? l.amount.toFixed(2) : "-",
              isFirst ? item.totalBudget.toFixed(2) : "",
              isFirst ? item.pl.toFixed(2) : "",
              isFirst ? `${item.marginPercent}%` : "",
            ]);
          } else if (activePreset === "material") {
            bodyRows.push([
              isFirst ? item.category || "-" : "",
              isFirst ? item.itemNo : "",
              isFirst ? item.description : "",
              isFirst ? item.unit : "",
              isFirst ? item.rate.toFixed(2) : "",
              isFirst ? item.qty.toFixed(2) : "",
              isFirst ? item.revenue.toFixed(2) : "",
              m ? m.desc : "-",
              m ? m.unit ?? "-" : "-",
              m && m.qty !== null ? m.qty.toFixed(2) : "-",
              m && m.rate !== null ? m.rate.toFixed(2) : "-",
              m && m.amount !== null ? m.amount.toFixed(2) : "-",
              isFirst ? item.totalBudget.toFixed(2) : "",
              isFirst ? item.pl.toFixed(2) : "",
              isFirst ? `${item.marginPercent}%` : "",
            ]);
          } else if (activePreset === "equipment") {
            bodyRows.push([
              isFirst ? item.category || "-" : "",
              isFirst ? item.itemNo : "",
              isFirst ? item.description : "",
              isFirst ? item.unit : "",
              isFirst ? item.rate.toFixed(2) : "",
              isFirst ? item.qty.toFixed(2) : "",
              isFirst ? item.revenue.toFixed(2) : "",
              e ? e.desc : "-",
              e && e.days !== null ? e.days.toFixed(1) : "-",
              e && e.no !== null ? String(e.no) : "-",
              e && e.hours !== null ? e.hours.toFixed(1) : "-",
              e && e.rate !== null ? e.rate.toFixed(2) : "-",
              e && e.amount !== null ? e.amount.toFixed(2) : "-",
              isFirst ? item.totalBudget.toFixed(2) : "",
              isFirst ? item.pl.toFixed(2) : "",
              isFirst ? `${item.marginPercent}%` : "",
            ]);
          } else {
            // summary
            bodyRows.push([
              item.category || "-",
              item.itemNo,
              item.description,
              item.unit,
              item.rate.toFixed(2),
              item.qty.toFixed(2),
              item.revenue.toFixed(2),
              item.totalBudget.toFixed(2),
              item.pl.toFixed(2),
              `${item.marginPercent}%`,
              item.status,
            ]);
          }
        }
      });
    });

    // Grand Total Row
    if (activePreset === "all") {
      bodyRows.push([
        {
          content: "GRAND TOTAL:",
          colSpan: 6,
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        },
        {
          content: summary.totalRevenue.toFixed(2),
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [74, 222, 128] },
        },
        {
          content: "Resource Rate Analysis Cost Matrix",
          colSpan: 18,
          styles: { halign: "center", fontStyle: "italic", fillColor: [15, 23, 42], textColor: [148, 163, 184] },
        },
        {
          content: summary.totalBudget.toFixed(2),
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        },
        {
          content: summary.totalPl.toFixed(2),
          styles: {
            halign: "right",
            fontStyle: "bold",
            fillColor: [15, 23, 42],
            textColor: summary.totalPl >= 0 ? [74, 222, 128] : [248, 113, 113],
          },
        },
        {
          content: `${summary.marginPercent}%`,
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [74, 222, 128] },
        },
        {
          content: summary.status,
          styles: {
            halign: "center",
            fontStyle: "bold",
            fillColor: summary.status === "PROFIT" ? [22, 163, 74] : [220, 38, 38],
            textColor: [255, 255, 255],
          },
        },
      ]);
    } else if (activePreset === "summary") {
      bodyRows.push([
        {
          content: "GRAND TOTAL:",
          colSpan: 6,
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        },
        {
          content: summary.totalRevenue.toFixed(2),
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [74, 222, 128] },
        },
        {
          content: summary.totalBudget.toFixed(2),
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        },
        {
          content: summary.totalPl.toFixed(2),
          styles: {
            halign: "right",
            fontStyle: "bold",
            fillColor: [15, 23, 42],
            textColor: summary.totalPl >= 0 ? [74, 222, 128] : [248, 113, 113],
          },
        },
        {
          content: `${summary.marginPercent}%`,
          styles: { halign: "right", fontStyle: "bold", fillColor: [15, 23, 42], textColor: [74, 222, 128] },
        },
        {
          content: summary.status,
          styles: {
            halign: "center",
            fontStyle: "bold",
            fillColor: summary.status === "PROFIT" ? [22, 163, 74] : [220, 38, 38],
            textColor: [255, 255, 255],
          },
        },
      ]);
    }
  }

  // Render Table
  autoTable(doc, {
    startY: margin + 115,
    head: headRows,
    body: bodyRows,
    theme: "grid",
    styles: {
      fontSize: activePreset === "all" ? 6.5 : 8,
      cellPadding: 3,
      lineColor: [203, 213, 225],
      lineWidth: 0.5,
      textColor: [30, 41, 59],
      font: "helvetica",
    },
    headStyles: {
      fillColor: [30, 58, 138],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
      valign: "middle",
    },
    columnStyles: {
      // Right align monetary and quantity columns
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
    margin: { left: margin, right: margin, top: margin + 115, bottom: 60 },
    didDrawPage: (data) => {
      // Running Page Footer
      const totalPages = doc.getNumberOfPages();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        "Powered by AGA ERP • Specialized Construction ERP  •  FIDIC / MoWUD Standard Cost Breakdown Schedule  •  Confidential & Proprietary",
        margin,
        pageHeight - 20
      );
      doc.text(`Page ${data.pageNumber} of ${totalPages}`, pageWidth - margin, pageHeight - 20, { align: "right" });
    },
  });

  // Executive Sign-Off Matrix on Last Page
  const lastY = (doc as any).lastAutoTable.finalY + 18;
  const signBoxHeight = 55;

  if (lastY + signBoxHeight < pageHeight - 40) {
    const colWidth = (pageWidth - margin * 2 - 40) / 3;

    // Prepared By
    doc.setFillColor(248, 250, 252);
    doc.rect(margin, lastY, colWidth, signBoxHeight, "F");
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, lastY, colWidth, signBoxHeight, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(30, 58, 138);
    doc.text("PREPARED BY:", margin + 8, lastY + 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text("Cost Engineering & Estimation Section", margin + 8, lastY + 26);
    doc.text("Signature: ______________________  Date: ___________", margin + 8, lastY + 44);

    // Checked By
    const checkedX = margin + colWidth + 20;
    doc.setFillColor(248, 250, 252);
    doc.rect(checkedX, lastY, colWidth, signBoxHeight, "F");
    doc.rect(checkedX, lastY, colWidth, signBoxHeight, "S");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text("CHECKED BY:", checkedX + 8, lastY + 14);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text("Commercial & Contracts Administration Manager", checkedX + 8, lastY + 26);
    doc.text("Signature: ______________________  Date: ___________", checkedX + 8, lastY + 44);

    // Approved By
    const approvedX = checkedX + colWidth + 20;
    doc.setFillColor(248, 250, 252);
    doc.rect(approvedX, lastY, colWidth, signBoxHeight, "F");
    doc.rect(approvedX, lastY, colWidth, signBoxHeight, "S");
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text("APPROVED BY:", approvedX + 8, lastY + 14);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(71, 85, 105);
    doc.text("General Manager / Deputy General Manager", approvedX + 8, lastY + 26);
    doc.text("Seal & Signature: ________________  Date: ___________", approvedX + 8, lastY + 44);
  }

  return doc;
}

export function generateCostBreakdownPdf(options: PdfExportOptions) {
  const doc = buildCostBreakdownPdfDoc(options);
  const projectSlug = (options.projectCode || options.projectName || "Project").replace(/[^a-zA-Z0-9_-]/g, "_");
  const categorySlug = (options.selectedCategory || "All").replace(/[^a-zA-Z0-9_-]/g, "_");
  const dateStr = new Date().toISOString().split("T")[0];
  const filename = `30_Column_${projectSlug}_${categorySlug}_${dateStr}.pdf`;

  doc.save(filename);
}
