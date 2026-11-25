"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, Search, Printer, CheckCircle } from "lucide-react";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  buildStyledExcelXml,
  downloadStyledExcelFile,
  ExcelColumnDef,
} from "@/lib/styledExcelExport";

export function ExportButtons({
  domain,
  data,
  onSearch,
}: {
  domain: string;
  data: any[];
  onSearch?: (query: string) => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const settings = useCompanySettings();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (onSearch) {
      onSearch(val);
    }
  };

  // Extract structured column definitions, titles, document numbers, and rows
  const getDomainConfig = () => {
    let title = "STATUTORY ENTERPRISE DATA EXTRACT";
    let documentNo = `OF/AGA/${domain.toUpperCase().slice(0, 3)}/001`;
    let subtitle = `Official Export • Domain: ${domain.toUpperCase()}`;
    let columns: ExcelColumnDef[] = [];
    let rows: any[][] = [];
    let totals: { labelColumnSpan?: number; values?: any[] } | undefined = undefined;

    if (domain === "hr") {
      title = "OFFICIAL HUMAN RESOURCES & STAFF ROSTER (የሠራተኞች መረጃ መዝገብ)";
      documentNo = "OF/AGA/HRD/001";
      subtitle = "HR Master Roster • Statutory Compensation & Leave Record";
      columns = [
        { header: "Employee Code", subHeader: "የመለያ ቁጥር", align: "center", width: "110px" },
        { header: "Full Name", subHeader: "ሙሉ ስም", align: "left", width: "180px" },
        { header: "Department", subHeader: "የሥራ ክፍል", align: "left", width: "140px" },
        { header: "Position", subHeader: "የሥራ መደብ", align: "left", width: "150px" },
        { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        { header: "TIN Number", subHeader: "የግብር ከፋይ ቁጥር", align: "center", width: "110px" },
        { header: "Basic Salary (ETB)", subHeader: "መሠረታዊ ደመወዝ", align: "right", format: "currency", width: "130px" },
        { header: "Leave Taken (Days)", subHeader: "የተወሰደ ፈቃድ", align: "center", format: "number", width: "110px" },
      ];

      let totalSalary = 0;
      let totalLeave = 0;

      rows = data.map((emp) => {
        const approvedLeaves =
          emp.leaveRequests?.filter((lr: any) => lr.status === "APPROVED") || [];
        const leaveDays = approvedLeaves.reduce((acc: number, lr: any) => {
          return (
            acc +
            (Math.ceil(
              (new Date(lr.endDate).getTime() - new Date(lr.startDate).getTime()) /
                (1000 * 3600 * 24)
            ) + 1)
          );
        }, 0);

        const sal = emp.basicSalary ? Number(emp.basicSalary) : 0;
        totalSalary += sal;
        totalLeave += leaveDays;

        return [
          emp.employeeCode,
          `${emp.firstName} ${emp.lastName}`,
          emp.department,
          emp.position || "N/A",
          emp.status,
          emp.tinNumber || "N/A",
          sal,
          leaveDays,
        ];
      });

      totals = {
        labelColumnSpan: 6,
        values: [totalSalary, totalLeave],
      };
    } else if (domain === "finance") {
      title = "FINANCE BUDGET & EXPENDITURE HEADROOM REPORT (የበጀትና ወጪ ክትትል ሪፖርት)";
      documentNo = "OF/AGA/FIN/002";
      subtitle = "Corporate Financial Variance & Operational Utilization";
      columns = [
        { header: "Budget Code", subHeader: "የበጀት ኮድ", align: "center", width: "110px" },
        { header: "Fiscal Year", subHeader: "በጀት ዓመት", align: "center", width: "90px" },
        { header: "Project / Department", subHeader: "ፕሮጀክት / ክፍል", align: "left", width: "180px" },
        { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        { header: "Total Allocated (ETB)", subHeader: "የተመደበ በጀት", align: "right", format: "currency", width: "140px" },
        { header: "Utilized Amount (ETB)", subHeader: "ጥቅም ላይ የዋለ", align: "right", format: "currency", width: "140px" },
        { header: "Remaining Headroom (ETB)", subHeader: "ቀሪ በጀት", align: "right", format: "currency", width: "140px" },
        { header: "Burn Rate (%)", subHeader: "የአፈጻጸም ምጣኔ", align: "center", width: "100px" },
      ];

      let totAlloc = 0;
      let totSpent = 0;
      let totRem = 0;

      rows = data.map((budget) => {
        const allocated = Number(budget.totalAmount || budget.allocatedAmount || 0);
        const spent = Number(budget.utilizedAmount || 0);
        const variance = allocated - spent;
        const burnRate = allocated > 0 ? ((spent / allocated) * 100).toFixed(1) : "0.0";

        totAlloc += allocated;
        totSpent += spent;
        totRem += variance;

        return [
          budget.budgetCode || budget.id.split("-")[0],
          budget.fiscalYear,
          budget.project ? budget.project.name : budget.department || "Corporate",
          budget.status,
          allocated,
          spent,
          variance,
          `${burnRate}%`,
        ];
      });

      totals = {
        labelColumnSpan: 4,
        values: [totAlloc, totSpent, totRem, totAlloc > 0 ? `${((totSpent / totAlloc) * 100).toFixed(1)}%` : "0.0%"],
      };
    } else if (domain === "projects") {
      title = "PROJECT PORTFOLIO & CONTRACTUAL STATUS REGISTER (የፕሮጀክቶች አጠቃላይ መዝገብ)";
      documentNo = "OF/AGA/PMD/001";
      subtitle = "Project Progress, Employer Contracts & Budget Allocations";
      columns = [
        { header: "Project Code", subHeader: "የፕሮጀክት ኮድ", align: "center", width: "110px" },
        { header: "Project Name", subHeader: "የፕሮጀክት ስም", align: "left", width: "220px" },
        { header: "Client / Employer", subHeader: "አሰሪ / ባለቤት", align: "left", width: "180px" },
        { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        { header: "Phases Count", subHeader: "ምዕራፎች", align: "center", format: "number", width: "90px" },
        { header: "Latest Progress (%)", subHeader: "የአፈጻጸም ደረጃ", align: "center", width: "120px" },
        { header: "Contract Value (ETB)", subHeader: "የውል ዋጋ", align: "right", format: "currency", width: "150px" },
      ];

      let totContract = 0;

      rows = data.map((project) => {
        const latestProgress =
          project.progressReports && project.progressReports.length > 0
            ? [...project.progressReports].sort(
                (a: any, b: any) =>
                  new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime()
              )[0]
            : null;

        const clientName =
          project.contracts && project.contracts.length > 0
            ? project.contracts[0].clientName
            : "Government / Employer";

        const contractVal =
          project.contracts && project.contracts.length > 0
            ? Number(
                project.contracts[0].revisedValue ||
                  project.contracts[0].contractValue ||
                  0
              )
            : project.budget
            ? Number(project.budget)
            : 0;

        totContract += contractVal;

        return [
          project.code,
          project.name,
          clientName,
          project.status,
          project.phases?.length || 0,
          latestProgress ? `${Number(latestProgress.completionLevel).toFixed(1)}%` : "0.0%",
          contractVal,
        ];
      });

      totals = {
        labelColumnSpan: 6,
        values: [totContract],
      };
    } else if (domain === "subcontractors") {
      title = "SUBCONTRACTOR CONTRACTS & PAYMENT SUMMARY (የንዑስ ተቋራጮች የክፍያ ማጠቃለያ)";
      documentNo = "OF/AGA/CON/060";
      subtitle = "Subcontractor Commitments, Certified Payments & Claims";
      columns = [
        { header: "Subcontractor Name", subHeader: "የተቋራጭ ስም", align: "left", width: "180px" },
        { header: "Trade Specialization", subHeader: "የሥራ ዘርፍ", align: "left", width: "140px" },
        { header: "Project Code", subHeader: "ፕሮጀክት", align: "center", width: "100px" },
        { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        { header: "Contract Ceiling (ETB)", subHeader: "የውል ጣሪያ", align: "right", format: "currency", width: "140px" },
        { header: "Certified Total (ETB)", subHeader: "የተረጋገጠ ክፍያ", align: "right", format: "currency", width: "140px" },
        { header: "Paid Total (ETB)", subHeader: "የተከፈለ መጠን", align: "right", format: "currency", width: "140px" },
        { header: "Pending Claims (ETB)", subHeader: "ቀሪ ክፍያ", align: "right", format: "currency", width: "140px" },
      ];

      let totCeil = 0;
      let totCert = 0;
      let totPaid = 0;
      let totPending = 0;

      rows = data.map((sc) => {
        const certTotal = (sc.paymentCertificates || []).reduce(
          (acc: number, c: any) => acc + Number(c.amount),
          0
        );
        const paidTotal = (sc.paymentCertificates || [])
          .filter((c: any) => c.status === "PAID")
          .reduce((acc: number, c: any) => acc + Number(c.amount), 0);
        const pendingTotal = certTotal - paidTotal;
        const cSum = sc.contractSum ? Number(sc.contractSum) : 0;

        totCeil += cSum;
        totCert += certTotal;
        totPaid += paidTotal;
        totPending += pendingTotal;

        return [
          sc.name,
          sc.trade,
          sc.project?.code || "N/A",
          sc.status,
          cSum,
          certTotal,
          paidTotal,
          pendingTotal,
        ];
      });

      totals = {
        labelColumnSpan: 4,
        values: [totCeil, totCert, totPaid, totPending],
      };
    } else if (domain === "procurement") {
      title = "PURCHASE ORDERS & PROCUREMENT REGISTER (የግዢ ትዕዛዞች መዝገብ)";
      documentNo = "OF/AGA/PRD/001";
      subtitle = "Vendor Purchase Orders & Material Delivery Requisitions";
      columns = [
        { header: "PO Number", subHeader: "የትዕዛዝ ቁጥር", align: "center", width: "120px" },
        { header: "Order Date", subHeader: "ቀን", align: "center", width: "100px" },
        { header: "Supplier Name", subHeader: "አቅራቢ ድርጅት", align: "left", width: "180px" },
        { header: "Supplier TIN", subHeader: "የአቅራቢ ግብር ከፋይ", align: "center", width: "110px" },
        { header: "Destination Project", subHeader: "ተቀባይ ፕሮጀክት", align: "left", width: "160px" },
        { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        { header: "Total Amount (ETB)", subHeader: "ጠቅላላ ዋጋ", align: "right", format: "currency", width: "140px" },
        { header: "Line Items", subHeader: "የዕቃ ብዛት", align: "center", format: "number", width: "90px" },
      ];

      let totPoAmt = 0;
      let totItems = 0;

      rows = data.map((po) => {
        const amt = Number(po.totalAmount) || 0;
        const count = po.lines?.length || 0;
        totPoAmt += amt;
        totItems += count;

        return [
          po.poNumber,
          new Date(po.orderDate).toISOString().split("T")[0],
          po.supplier?.name || "N/A",
          po.supplier?.tinNumber || "N/A",
          po.project?.name || "Central Depot",
          po.status,
          amt,
          count,
        ];
      });

      totals = {
        labelColumnSpan: 6,
        values: [totPoAmt, totItems],
      };
    } else if (domain === "materials") {
      title = "INVENTORY STOCK POSITION & REORDER LEVEL REPORT (የዕቃዎች ክምችትና ዳግም ማዘዣ ሪፖርት)";
      documentNo = "OF/AGA/MAT/001";
      subtitle = "Store Yard Materials Balance & Stock Safety Audit";
      columns = [
        { header: "Item Code", subHeader: "የዕቃ መለያ", align: "center", width: "110px" },
        { header: "Material Name", subHeader: "የዕቃው ስም", align: "left", width: "200px" },
        { header: "Category", subHeader: "ዘርፍ", align: "left", width: "130px" },
        { header: "Store Yard", subHeader: "መጋዘን", align: "left", width: "140px" },
        { header: "UOM", subHeader: "መለኪያ", align: "center", width: "70px" },
        { header: "Quantity On Hand", subHeader: "ያለ ክምችት", align: "right", format: "currency", width: "130px" },
        { header: "Reorder Level", subHeader: "የማዘዣ ጣሪያ", align: "right", format: "currency", width: "130px" },
        { header: "Stock Status", subHeader: "ሁኔታ", align: "center", width: "110px" },
      ];

      let totQoh = 0;

      rows = data.map((inv) => {
        const qoh = Number(inv.quantityOnHand) || 0;
        const rop = inv.reorderLevel ? Number(inv.reorderLevel) : 0;
        const status = qoh <= 0 ? "OUT_OF_STOCK" : qoh <= rop ? "LOW_STOCK" : "OPTIMAL";
        totQoh += qoh;

        return [
          inv.material?.code || "N/A",
          inv.material?.name || "N/A",
          inv.material?.category || "N/A",
          inv.store?.name || "Main Store",
          inv.material?.uom || "PCS",
          qoh,
          rop,
          status,
        ];
      });

      totals = {
        labelColumnSpan: 5,
        values: [totQoh, "", ""],
      };
    } else if (domain === "equipment") {
      title = "EQUIPMENT FLEET & DEPLOYMENT TELEMETRY REGISTER (የከባድ መሣሪያዎች አሰማራር መዝገብ)";
      documentNo = "OF/AGA/EAMD/001";
      subtitle = "Heavy Machinery Master Registry & Active Site Deployments";
      columns = [
        { header: "Equipment Code", subHeader: "የመሣሪያ መለያ", align: "center", width: "120px" },
        { header: "Asset Name", subHeader: "የመሣሪያው ስም", align: "left", width: "180px" },
        { header: "Category", subHeader: "ዓይነት", align: "left", width: "130px" },
        { header: "Plate Number", subHeader: "ሰሌዳ ቁጥር", align: "center", width: "110px" },
        { header: "Operational Status", subHeader: "ሁኔታ", align: "center", width: "110px" },
        { header: "Current Site Deployment", subHeader: "የተሰማራበት ሳይት", align: "left", width: "180px" },
        { header: "Deployment Status", subHeader: "የአሰማራር ደረጃ", align: "center", width: "140px" },
      ];

      rows = data.map((eq) => {
        const activeDep = (eq.deployments || []).find((d: any) => d.status === "ACTIVE");
        return [
          eq.equipmentCode,
          eq.name,
          eq.category,
          eq.plateNumber || "N/A",
          eq.status,
          activeDep?.project?.name || "Base Equipment Yard",
          activeDep ? "DEPLOYED_ON_SITE" : "AVAILABLE_IN_DEPOT",
        ];
      });
    } else if (domain === "rent-activity") {
      const isShiftLogDataset = data.some((item) => item.shiftType || item.logDate || item.openingSmu !== undefined);
      if (isShiftLogDataset) {
        title = "EQUIPMENT SHIFT LOGS & FUEL TELEMETRY (የፈረቃ ሥራና ነዳጅ ፍጆታ መዝገብ)";
        documentNo = "OF/AGA/EAMD/028";
        subtitle = "Daily Machinery Hours, SMU Mileage & Fuel Efficiency Record";
        columns = [
          { header: "Log Date", subHeader: "ቀን", align: "center", width: "95px" },
          { header: "Shift", subHeader: "ፈረቃ", align: "center", width: "70px" },
          { header: "Equipment Code", subHeader: "መለያ", align: "center", width: "110px" },
          { header: "Machinery Model", subHeader: "ሞዴል", align: "left", width: "150px" },
          { header: "Plate No", subHeader: "ሰሌዳ", align: "center", width: "100px" },
          { header: "Operator", subHeader: "ኦፕሬተር", align: "left", width: "130px" },
          { header: "Working Station", subHeader: "ሳይት", align: "left", width: "140px" },
          { header: "Net Hours", subHeader: "የሥራ ሰዓት", align: "right", format: "currency", width: "85px" },
          { header: "Idle Hours", subHeader: "የቆመ ሰዓት", align: "right", format: "currency", width: "85px" },
          { header: "Breakdown Hours", subHeader: "ብልሽት", align: "right", format: "currency", width: "85px" },
          { header: "Fuel Dispensed (L)", subHeader: "ነዳጅ (ሊትር)", align: "right", format: "currency", width: "110px" },
          { header: "Burn Rate (L/hr)", subHeader: "ፍጆታ ምጣኔ", align: "right", format: "currency", width: "95px" },
          { header: "Status", subHeader: "ሁኔታ", align: "center", width: "90px" },
        ];

        let totWorking = 0;
        let totIdle = 0;
        let totDown = 0;
        let totFuel = 0;

        rows = data.map((s) => {
          const wH = Number(s.workingHours || 0);
          const iH = Number(s.idleHours || 0);
          const bH = Number(s.breakdownHours || 0);
          const fL = Number(s.fuelLiters || 0);
          totWorking += wH;
          totIdle += iH;
          totDown += bH;
          totFuel += fL;

          return [
            s.logDate ? new Date(s.logDate).toISOString().split("T")[0] : "N/A",
            s.shiftType || "DAY",
            s.equipmentCode || s.equipment?.equipmentCode || "N/A",
            s.vehicleModel || s.equipment?.name || "N/A",
            s.plateNumber || s.equipment?.plateNumber || "N/A",
            s.operatorName || "N/A",
            s.workingStation || "Site Station",
            wH,
            iH,
            bH,
            fL,
            s.fuelBurnRate ? Number(s.fuelBurnRate) : 0,
            s.status || "VERIFIED",
          ];
        });

        totals = {
          labelColumnSpan: 7,
          values: [totWorking, totIdle, totDown, totFuel, "", ""],
        };
      } else {
        title = "COMMERCIAL EQUIPMENT RENTAL BILLING DOSSIER (የኪራይ ገቢና ታክስ ማጠቃለያ)";
        documentNo = "OF/AGA/EAMD/009";
        subtitle = "Equipment Rental Agreements, SMU Hours & Net Certified Revenue";
        columns = [
          { header: "Equipment Code", subHeader: "መለያ", align: "center", width: "110px" },
          { header: "Machinery Name", subHeader: "የመሣሪያው ስም", align: "left", width: "160px" },
          { header: "Plate Number", subHeader: "ሰሌዳ", align: "center", width: "100px" },
          { header: "Customer / Lessee", subHeader: "ተከራይ ደንበኛ", align: "left", width: "170px" },
          { header: "Location / Site", subHeader: "ሳይት", align: "left", width: "140px" },
          { header: "Working SMU Hours", subHeader: "የሥራ ሰዓት", align: "right", format: "currency", width: "110px" },
          { header: "Hourly Rate (ETB)", subHeader: "የሰዓት ዋጋ", align: "right", format: "currency", width: "110px" },
          { header: "Gross Billed (ETB)", subHeader: "ጠቅላላ ሂሳብ", align: "right", format: "currency", width: "130px" },
          { header: "15% VAT (ETB)", subHeader: "ቫት 15%", align: "right", format: "currency", width: "110px" },
          { header: "Net Certified (ETB)", subHeader: "የተጣራ ገቢ", align: "right", format: "currency", width: "130px" },
        ];

        let totHours = 0;
        let totGross = 0;
        let totVat = 0;
        let totNet = 0;

        rows = data.map((d) => {
          const workingHrs = Number(d.totalWorkingHours || d.workingHours || 160);
          const rate = Number(d.hourlyRate || d.rentalRate || 0);
          const gross = Number(d.grossAmount || (workingHrs * rate));
          const vat = Number(d.vatAmount || (gross * (Number(d.vatPercent || 15) / 100)));
          const wht = Number(d.whtAmount || (gross * (Number(d.whtPercent || 3) / 100)));
          const netCertified = Number(d.netPayable || (gross + vat - wht));

          totHours += workingHrs;
          totGross += gross;
          totVat += vat;
          totNet += netCertified;

          return [
            d.equipment?.equipmentCode || d.equipmentCode || "N/A",
            d.equipment?.name || d.model || "N/A",
            d.equipment?.plateNumber || d.plateNumber || "N/A",
            d.customerName || d.project?.name || "Internal Project",
            d.location || d.project?.name || "Site",
            workingHrs,
            rate,
            gross,
            vat,
            netCertified,
          ];
        });

        totals = {
          labelColumnSpan: 5,
          values: [totHours, "", totGross, totVat, totNet],
        };
      }
    } else {
      // Generic fallback
      const headers = Object.keys(data[0] || {}).filter((k) => typeof data[0][k] !== "object");
      columns = headers.map((h) => ({ header: h, align: "left" }));
      rows = data.map((row) => headers.map((h) => row[h]));
    }

    return { title, documentNo, subtitle, columns, rows, totals };
  };

  // 1. Export Designed Excel (.xls) with full corporate layout and print setup
  const handleExportStyledExcel = () => {
    if (!data || data.length === 0) {
      alert("No data available to export.");
      return;
    }

    try {
      setIsExportingExcel(true);
      const config = getDomainConfig();
      const timestamp = new Date().toISOString().split("T")[0];

      const signOffs = [
        { title: "Prepared By", amharicTitle: "አዘጋጅ", name: "System Operator", date: timestamp },
        { title: "Reviewed By", amharicTitle: "ተቆጣጣሪ", name: "Department Supervisor", date: timestamp },
        { title: "Approved By", amharicTitle: "አጽዳቂ", name: "Division Director", date: timestamp },
      ];

      const xml = buildStyledExcelXml({
        filename: `aga_erp_${domain}_report_${timestamp}.xls`,
        sheetName: domain.toUpperCase(),
        companySettings: settings,
        documentNo: config.documentNo,
        title: config.title,
        subtitle: config.subtitle,
        filterSummary: `All records (${data.length} total) • Export Date: ${timestamp}`,
        columns: config.columns,
        rows: config.rows,
        totals: config.totals,
        signOffs,
        printOrientation: "Landscape",
      });

      downloadStyledExcelFile(xml, `aga_erp_${domain}_designed_report_${timestamp}.xls`);
    } catch (err) {
      console.error("Excel export error:", err);
      alert("Failed to export designed Excel file.");
    } finally {
      setIsExportingExcel(false);
    }
  };

  // 2. Export Raw CSV
  const handleExportCSV = () => {
    if (!data || data.length === 0) {
      alert("No data available to export.");
      return;
    }

    const config = getDomainConfig();
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `"${settings.companyNameEn} - STATUTORY DATA EXTRACT"\n`;
    csvContent += `"Domain: ${domain.toUpperCase()}","Document №: ${config.documentNo}","Exported: ${new Date().toISOString().split("T")[0]}","TIN: ${settings.tinNumber}","ISO 9001:2015"\n\n`;

    const escapeCsv = (str: any) => `"${(str !== null && str !== undefined ? String(str) : "").replace(/"/g, '""')}"`;

    csvContent += config.columns.map((c) => escapeCsv(c.header)).join(",") + "\n";
    config.rows.forEach((row) => {
      csvContent += row.map(escapeCsv).join(",") + "\n";
    });

    const timestamp = new Date().toISOString().split("T")[0];
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `aga_erp_${domain}_report_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {/* Primary: Designed Excel Export */}
      <button
        type="button"
        onClick={handleExportStyledExcel}
        disabled={isExportingExcel}
        className="inline-flex items-center justify-center px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg shadow-xs font-semibold text-xs transition-colors cursor-pointer"
        title="Export official designed Excel spreadsheet with corporate letterhead, formatting, borders, and print layout"
      >
        <FileSpreadsheet className="w-4 h-4 mr-1.5" />
        <span>{isExportingExcel ? "Generating Excel..." : "Export Designed Excel"}</span>
      </button>

      {/* Secondary: Raw CSV */}
      <button
        type="button"
        onClick={handleExportCSV}
        className="inline-flex items-center justify-center px-3 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-lg shadow-xs font-semibold text-xs transition-colors cursor-pointer"
        title="Export raw data to CSV"
      >
        <Download className="w-3.5 h-3.5 mr-1.5" />
        CSV
      </button>

      {/* Tertiary: Print / PDF */}
      <button
        type="button"
        onClick={handlePrint}
        className="inline-flex items-center justify-center px-3.5 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-lg shadow-xs font-semibold text-xs hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
        title="Print official report or save as PDF"
      >
        <Printer className="w-4 h-4 mr-1.5" />
        Print / PDF
      </button>
    </div>
  );
}
