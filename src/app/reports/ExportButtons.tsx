"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, Search, Printer } from "lucide-react";
import { useCompanySettings } from "@/components/common/useCompanySettings";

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
  const settings = useCompanySettings();

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchTerm(val);
    if (onSearch) {
      onSearch(val);
    }
  };

  const handleExportCSV = () => {
    if (!data || data.length === 0) {
      alert("No data available to export.");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `"${settings.companyNameEn} - STATUTORY DATA EXTRACT"\n`;
    csvContent += `"Domain: ${domain.toUpperCase()}","Exported: ${new Date().toISOString().split("T")[0]}","TIN: ${settings.tinNumber}","ISO 9001:2015"\n\n`;
    let headers: string[] = [];
    let rows: string[][] = [];

    if (domain === "hr") {
      headers = [
        "Employee Code",
        "Full Name",
        "Department",
        "Position",
        "Status",
        "TIN Number",
        "Basic Salary (ETB)",
        "Leave Taken (Days)",
      ];
      rows = data.map((emp) => {
        const approvedLeaves =
          emp.leaveRequests?.filter((lr: any) => lr.status === "APPROVED") || [];
        const leaveDays = approvedLeaves.reduce((acc: number, lr: any) => {
          return (
            acc +
            (Math.ceil(
              (new Date(lr.endDate).getTime() -
                new Date(lr.startDate).getTime()) /
                (1000 * 3600 * 24)
            ) +
              1)
          );
        }, 0);

        return [
          emp.employeeCode,
          `${emp.firstName} ${emp.lastName}`,
          emp.department,
          emp.position || "N/A",
          emp.status,
          emp.tinNumber || "N/A",
          emp.basicSalary ? Number(emp.basicSalary).toFixed(2) : "0.00",
          leaveDays.toString(),
        ];
      });
    } else if (domain === "finance") {
      headers = [
        "Budget Code",
        "Fiscal Year",
        "Project / Department",
        "Status",
        "Total Allocated (ETB)",
        "Utilized Amount (ETB)",
        "Remaining Headroom (ETB)",
        "Burn Rate (%)",
      ];
      rows = data.map((budget) => {
        const allocated = Number(budget.totalAmount || budget.allocatedAmount || 0);
        const spent = Number(budget.utilizedAmount || 0);
        const variance = allocated - spent;
        const burnRate = allocated > 0 ? ((spent / allocated) * 100).toFixed(1) : "0.0";

        return [
          budget.budgetCode || budget.id.split("-")[0],
          budget.fiscalYear,
          budget.project ? budget.project.name : budget.department || "Corporate",
          budget.status,
          allocated.toFixed(2),
          spent.toFixed(2),
          variance.toFixed(2),
          `${burnRate}%`,
        ];
      });
    } else if (domain === "projects") {
      headers = [
        "Project Code",
        "Project Name",
        "Client / Employer",
        "Status",
        "Phases Count",
        "Latest Physical Progress (%)",
        "Contract Value (ETB)",
      ];
      rows = data.map((project) => {
        const latestProgress =
          project.progressReports && project.progressReports.length > 0
            ? [...project.progressReports].sort(
                (a: any, b: any) =>
                  new Date(b.reportDate).getTime() -
                  new Date(a.reportDate).getTime()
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
              ).toFixed(2)
            : project.budget
            ? Number(project.budget).toFixed(2)
            : "0.00";

        return [
          project.code,
          project.name,
          clientName,
          project.status,
          project.phases?.length?.toString() || "0",
          latestProgress
            ? `${Number(latestProgress.completionLevel).toFixed(1)}%`
            : "0.0%",
          contractVal,
        ];
      });
    } else if (domain === "subcontractors") {
      headers = [
        "Subcontractor Name",
        "Trade Specialization",
        "Project Code",
        "Project Name",
        "TIN Number",
        "Status",
        "Subcontract Ceiling (ETB)",
        "Certified Total (ETB)",
        "Paid Total (ETB)",
        "Pending Claims (ETB)",
        "Quality Score",
      ];
      rows = data.map((sc) => {
        const certTotal = (sc.paymentCertificates || []).reduce(
          (acc: number, c: any) => acc + Number(c.amount),
          0
        );
        const paidTotal = (sc.paymentCertificates || [])
          .filter((c: any) => c.status === "PAID")
          .reduce((acc: number, c: any) => acc + Number(c.amount), 0);
        const pendingTotal = certTotal - paidTotal;

        return [
          sc.name,
          sc.trade,
          sc.project?.code || "N/A",
          sc.project?.name || "N/A",
          sc.tinNumber || "N/A",
          sc.status,
          sc.contractSum ? Number(sc.contractSum).toFixed(2) : "0.00",
          certTotal.toFixed(2),
          paidTotal.toFixed(2),
          pendingTotal.toFixed(2),
          sc.performanceRating ? `${sc.performanceRating}/5` : "N/A",
        ];
      });
    } else if (domain === "procurement") {
      headers = [
        "PO Number",
        "Order Date",
        "Supplier Name",
        "Supplier TIN",
        "Project",
        "Status",
        "Total Amount (ETB)",
        "Line Items Count",
      ];
      rows = data.map((po) => {
        return [
          po.poNumber,
          new Date(po.orderDate).toISOString().split("T")[0],
          po.supplier?.name || "N/A",
          po.supplier?.tinNumber || "N/A",
          po.project?.name || "Central Depot",
          po.status,
          Number(po.totalAmount).toFixed(2),
          (po.lines?.length || 0).toString(),
        ];
      });
    } else if (domain === "materials") {
      headers = [
        "Item Code",
        "Material Name",
        "Category",
        "Store Yard",
        "UOM",
        "Quantity On Hand",
        "Reorder Level",
        "Stock Status",
      ];
      rows = data.map((inv) => {
        const qoh = Number(inv.quantityOnHand);
        const rop = inv.reorderLevel ? Number(inv.reorderLevel) : 0;
        const status = qoh <= 0 ? "OUT_OF_STOCK" : qoh <= rop ? "LOW_STOCK" : "OPTIMAL";

        return [
          inv.material?.code || "N/A",
          inv.material?.name || "N/A",
          inv.material?.category || "N/A",
          inv.store?.name || "Main Store",
          inv.material?.uom || "PCS",
          qoh.toFixed(2),
          rop.toFixed(2),
          status,
        ];
      });
    } else if (domain === "equipment") {
      headers = [
        "Equipment Code",
        "Asset Name",
        "Category",
        "Plate Number",
        "Status",
        "Current Site Deployment",
        "Deployment Status",
      ];
      rows = data.map((eq) => {
        const activeDep = (eq.deployments || []).find(
          (d: any) => d.status === "ACTIVE"
        );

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
        headers = [
          "Log Date",
          "Shift Type",
          "Equipment Code",
          "Machinery Model",
          "Plate Number",
          "Operator Name",
          "Working Station / Site",
          "Activity Description",
          "Opening SMU",
          "Closing SMU",
          "Recorded Hours",
          "Net Working Hours",
          "Idle Hours",
          "Idle Root Cause",
          "Breakdown Hours",
          "Breakdown Root Cause",
          "Fuel Coupon No",
          "Fuel Liters Dispensed",
          "Burn Rate (L/hr)",
          "Trips Count",
          "Hauled Distance (KM)",
          "Status",
          "Verified By",
          "Approved By",
        ];
        rows = data.map((s) => [
          s.logDate ? new Date(s.logDate).toISOString().split("T")[0] : "N/A",
          s.shiftType || "DAY",
          s.equipmentCode || s.equipment?.equipmentCode || "N/A",
          s.vehicleModel || s.equipment?.name || "N/A",
          s.plateNumber || s.equipment?.plateNumber || "N/A",
          s.operatorName || "N/A",
          s.workingStation || "Site Station",
          s.activityDesc || "Earthmoving & Haulage Operations",
          Number(s.openingSmu || 0).toFixed(1),
          Number(s.closingSmu || 0).toFixed(1),
          Number(s.totalHours || 0).toFixed(1),
          Number(s.workingHours || 0).toFixed(1),
          Number(s.idleHours || 0).toFixed(1),
          s.idleReason || "N/A",
          Number(s.breakdownHours || 0).toFixed(1),
          s.breakdownReason || "N/A",
          s.fuelCouponNo || "N/A",
          Number(s.fuelLiters || 0).toFixed(1),
          s.fuelBurnRate ? Number(s.fuelBurnRate).toFixed(2) : "0.00",
          (s.tripsCount || 0).toString(),
          s.hauledDistanceKm ? Number(s.hauledDistanceKm).toFixed(1) : "0.0",
          s.status || "VERIFIED",
          s.verifiedBy || "Site Equipment Inspector",
          s.approvedBy || "Plant & Equipment Director",
        ]);
      } else {
        headers = [
          "Equipment Code",
          "Machinery Name",
          "Plate Number",
          "Category",
          "Customer / Lessee",
          "Customer TIN",
          "License Number",
          "Agreement Date",
          "Location / Site",
          "Duration (Days)",
          "Hourly Rate (ETB)",
          "Daily Rate (ETB)",
          "Total Working Hours (SMU)",
          "Gross Billed (ETB)",
          "15% VAT (ETB)",
          "3% WHT (ETB)",
          "Net Certified (ETB)",
          "Status",
        ];
        rows = data.map((d) => {
          const workingHrs = Number(d.totalWorkingHours || d.workingHours || 160);
          const rate = Number(d.hourlyRate || d.rentalRate || 0);
          const gross = Number(d.grossAmount || (workingHrs * rate));
          const vat = Number(d.vatAmount || (gross * (Number(d.vatPercent || 15) / 100)));
          const wht = Number(d.whtAmount || (gross * (Number(d.whtPercent || 3) / 100)));
          const netCertified = Number(d.netPayable || (gross + vat - wht));

          return [
            d.equipment?.equipmentCode || d.equipmentCode || "N/A",
            d.equipment?.name || d.model || "N/A",
            d.equipment?.plateNumber || d.plateNumber || "N/A",
            d.equipment?.category || d.vehicleType || "N/A",
            d.customerName || d.project?.name || "Internal Project",
            d.customerTin || "N/A",
            d.licenseNumber || "N/A",
            d.agreementDate ? new Date(d.agreementDate).toISOString().split("T")[0] : "N/A",
            d.location || d.project?.name || "Site",
            (d.durationDays || 30).toString(),
            rate.toFixed(2),
            d.dailyRate ? Number(d.dailyRate).toFixed(2) : (rate ? (rate * 8).toFixed(2) : "0.00"),
            workingHrs.toFixed(2),
            gross.toFixed(2),
            vat.toFixed(2),
            wht.toFixed(2),
            netCertified.toFixed(2),
            d.status || "ACTIVE",
          ];
        });
      }
    }

    const escapeCsv = (str: string) => `"${(str || "").replace(/"/g, '""')}"`;

    csvContent += headers.map(escapeCsv).join(",") + "\n";
    rows.forEach((row) => {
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
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <button
        onClick={handleExportCSV}
        className="inline-flex items-center justify-center px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-xs font-semibold text-xs transition-colors"
        title="Export dataset to Excel-compatible CSV"
      >
        <FileSpreadsheet className="w-4 h-4 mr-1.5" />
        Export CSV
      </button>

      <button
        onClick={handlePrint}
        className="inline-flex items-center justify-center px-3.5 py-2 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-gray-200 rounded-lg shadow-xs font-semibold text-xs hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors"
        title="Print official report or save as PDF"
      >
        <Printer className="w-4 h-4 mr-1.5" />
        Print / PDF
      </button>
    </div>
  );
}
