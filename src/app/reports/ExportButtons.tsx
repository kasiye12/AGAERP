"use client";

import React from "react";
import { Download, FileSpreadsheet, Filter } from "lucide-react";

export function ExportButtons({ domain, data }: { domain: string; data: any[] }) {
  
  const handleExportCSV = () => {
    if (!data || data.length === 0) {
      alert("No data to export");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    let headers: string[] = [];
    let rows: string[][] = [];

    if (domain === "hr") {
      headers = ["Emp Code", "First Name", "Last Name", "Department", "Status", "Basic Salary (ETB)", "Leave Taken (Days)"];
      rows = data.map(emp => {
        const approvedLeaves = emp.leaveRequests?.filter((lr: any) => lr.status === 'APPROVED') || [];
        const leaveDays = approvedLeaves.reduce((acc: number, lr: any) => {
          return acc + (Math.ceil((new Date(lr.endDate).getTime() - new Date(lr.startDate).getTime()) / (1000 * 3600 * 24)) + 1);
        }, 0);

        return [
          emp.employeeCode,
          emp.firstName,
          emp.lastName,
          emp.department,
          emp.status,
          emp.basicSalary,
          leaveDays.toString()
        ];
      });
    } else if (domain === "finance") {
      headers = ["Budget ID", "Project/Department", "Year", "Total Allocated (ETB)", "Total Spent (ETB)", "Variance (ETB)"];
      rows = data.map(budget => {
        const allocated = Number(budget.totalAmount);
        const spent = Number(budget.spentAmount);
        const variance = allocated - spent;
        
        return [
          budget.id,
          budget.project ? budget.project.name : budget.department,
          budget.year.toString(),
          allocated.toString(),
          spent.toString(),
          variance.toString()
        ];
      });
    } else if (domain === "projects") {
      headers = ["Project Code", "Project Name", "Client", "Status", "Phases Count", "Latest Progress %"];
      rows = data.map(project => {
        const latestProgress = project.progressReports && project.progressReports.length > 0 
          ? project.progressReports.sort((a: any, b: any) => new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime())[0]
          : null;
        
        return [
          project.projectCode,
          project.name,
          project.clientName,
          project.status,
          project.phases?.length?.toString() || "0",
          latestProgress ? latestProgress.percentageComplete.toString() : "0"
        ];
      });
    }

    // Escape quotes and wrap in quotes for CSV safety
    const escapeCsv = (str: string) => `"${str?.replace(/"/g, '""') || ''}"`;

    // Construct CSV String
    csvContent += headers.map(escapeCsv).join(",") + "\n";
    rows.forEach(row => {
      csvContent += row.map(escapeCsv).join(",") + "\n";
    });

    // Trigger Download
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `tnt_erp_${domain}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    alert("PDF generation requires a backend rendering engine (e.g. Puppeteer/jsPDF). For now, use Print to PDF (Ctrl+P).");
    window.print();
  };

  return (
    <div className="flex gap-2">
      <button className="flex items-center justify-center px-4 py-2 bg-white dark:bg-slate-900 border border-gray-300 text-gray-700 dark:text-gray-300 rounded-lg shadow-sm font-medium text-sm hover:bg-gray-50 dark:bg-slate-950 transition-colors">
        <Filter className="w-4 h-4 mr-2" /> Filters
      </button>
      <button 
        onClick={handleExportCSV}
        className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg shadow-sm hover:bg-green-700 font-medium text-sm transition-colors"
      >
        <FileSpreadsheet className="w-4 h-4 mr-2" /> Export CSV
      </button>
      <button 
        onClick={handleExportPDF}
        className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg shadow-sm hover:bg-red-700 font-medium text-sm transition-colors"
      >
        <Download className="w-4 h-4 mr-2" /> Export PDF
      </button>
    </div>
  );
}
