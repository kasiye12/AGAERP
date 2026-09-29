"use client";

import React, { useState } from "react";
import { Download, FileSpreadsheet, Search, Printer } from "lucide-react";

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
        "Operator Name",
        "Hourly Rate (ETB)",
        "Daily Rate (ETB)",
        "Total Working Hours (SMU)",
        "Idle Hours",
        "Breakdown Hours",
        "Fuel Supplied (Liters)",
        "Fuel Burn Rate (L/hr)",
        "Total Trips",
        "Total KM",
        "Gross Billed (ETB)",
        "15% VAT (ETB)",
        "2% WHT (ETB)",
        "Net Certified (ETB)",
        "Deployment Status",
      ];
      rows = data.map((d) => {
        const workingHrs = Number(d.totalWorkingHours || 160);
        const rate = Number(d.hourlyRate || d.rentalRate || 0);
        const gross = workingHrs * rate;
        const vat = gross * (Number(d.vatPercent || 15) / 100);
        const wht = gross * (Number(d.whtPercent || 2) / 100);
        const netCertified = gross + vat - wht;

        return [
          d.equipment?.equipmentCode || "N/A",
          d.equipment?.name || "N/A",
          d.equipment?.plateNumber || "N/A",
          d.equipment?.category || "N/A",
          d.customerName || d.project?.name || "Internal",
          d.customerTin || "N/A",
          d.licenseNumber || "N/A",
          d.agreementDate ? new Date(d.agreementDate).toISOString().split("T")[0] : "N/A",
          d.location || d.project?.name || "Site",
          d.operatorName || "Unassigned",
          rate.toFixed(2),
          d.dailyRate ? Number(d.dailyRate).toFixed(2) : "0.00",
          workingHrs.toFixed(2),
          (d.idleHours ? Number(d.idleHours) : 0).toFixed(2),
          (d.breakdownHours ? Number(d.breakdownHours) : 0).toFixed(2),
          (d.fuelSuppliedLiters ? Number(d.fuelSuppliedLiters) : 0).toFixed(2),
          (d.fuelBurnRate ? Number(d.fuelBurnRate) : 0).toFixed(2),
          (d.totalTrips || 0).toString(),
          (d.totalKm ? Number(d.totalKm) : 0).toFixed(2),
          gross.toFixed(2),
          vat.toFixed(2),
          wht.toFixed(2),
          netCertified.toFixed(2),
          d.status || "ACTIVE",
        ];
      });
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
    link.setAttribute("download", `tnt_erp_${domain}_report_${timestamp}.csv`);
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
