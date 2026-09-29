"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { ReportFilterBar } from "./ReportFilterBar";
import { ExportButtons } from "./ExportButtons";
import {
  Users,
  DollarSign,
  Briefcase,
  Layers,
  ShoppingCart,
  Package,
  Truck,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { formatDeterministicDate } from "@/lib/dateUtils";

export function ReportInteractiveTable({
  domain,
  data,
}: {
  domain: string;
  data: any[];
}) {
  const [query, setQuery] = useState("");

  const filteredData = useMemo(() => {
    if (!query.trim()) return data;
    const lower = query.toLowerCase();

    return data.filter((item) => {
      if (domain === "hr") {
        return (
          item.employeeCode?.toLowerCase().includes(lower) ||
          item.firstName?.toLowerCase().includes(lower) ||
          item.lastName?.toLowerCase().includes(lower) ||
          item.department?.toLowerCase().includes(lower) ||
          item.position?.toLowerCase().includes(lower) ||
          item.tinNumber?.toLowerCase().includes(lower)
        );
      } else if (domain === "finance") {
        return (
          item.budgetCode?.toLowerCase().includes(lower) ||
          item.fiscalYear?.toLowerCase().includes(lower) ||
          item.department?.toLowerCase().includes(lower) ||
          item.project?.name?.toLowerCase().includes(lower)
        );
      } else if (domain === "projects") {
        return (
          item.code?.toLowerCase().includes(lower) ||
          item.name?.toLowerCase().includes(lower) ||
          item.status?.toLowerCase().includes(lower) ||
          item.contracts?.[0]?.clientName?.toLowerCase().includes(lower)
        );
      } else if (domain === "subcontractors") {
        return (
          item.name?.toLowerCase().includes(lower) ||
          item.trade?.toLowerCase().includes(lower) ||
          item.tinNumber?.toLowerCase().includes(lower) ||
          item.project?.name?.toLowerCase().includes(lower)
        );
      } else if (domain === "procurement") {
        return (
          item.poNumber?.toLowerCase().includes(lower) ||
          item.supplier?.name?.toLowerCase().includes(lower) ||
          item.supplier?.tinNumber?.toLowerCase().includes(lower) ||
          item.project?.name?.toLowerCase().includes(lower)
        );
      } else if (domain === "materials") {
        return (
          item.material?.code?.toLowerCase().includes(lower) ||
          item.material?.name?.toLowerCase().includes(lower) ||
          item.material?.category?.toLowerCase().includes(lower) ||
          item.store?.name?.toLowerCase().includes(lower)
        );
      } else if (domain === "equipment") {
        return (
          item.equipmentCode?.toLowerCase().includes(lower) ||
          item.name?.toLowerCase().includes(lower) ||
          item.category?.toLowerCase().includes(lower) ||
          item.plateNumber?.toLowerCase().includes(lower)
        );
      } else if (domain === "rent-activity") {
        return (
          item.equipment?.equipmentCode?.toLowerCase().includes(lower) ||
          item.equipment?.name?.toLowerCase().includes(lower) ||
          item.equipment?.plateNumber?.toLowerCase().includes(lower) ||
          item.customerName?.toLowerCase().includes(lower) ||
          item.customerTin?.toLowerCase().includes(lower) ||
          item.licenseNumber?.toLowerCase().includes(lower) ||
          item.operatorName?.toLowerCase().includes(lower) ||
          item.location?.toLowerCase().includes(lower) ||
          item.project?.name?.toLowerCase().includes(lower)
        );
      }
      return true;
    });
  }, [data, query, domain]);

  return (
    <div className="space-y-4">
      {/* Top Filter & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/70 dark:bg-slate-900/60 p-3 rounded-xl border border-gray-200 dark:border-slate-800">
        <ReportFilterBar
          onFilter={setQuery}
          placeholder={`Search ${domain.toUpperCase()} records...`}
        />

        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Showing <strong className="text-gray-900 dark:text-white font-mono">{filteredData.length}</strong> of {data.length}
          </span>
          <ExportButtons domain={domain} data={filteredData} />
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
          {/* HR REPORT */}
          {domain === "hr" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Emp Code</th>
                  <th className="py-3 px-3.5 text-left">Full Name</th>
                  <th className="py-3 px-3.5 text-left">Department</th>
                  <th className="py-3 px-3.5 text-left">Position</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-left">TIN</th>
                  <th className="py-3 px-3.5 text-right">Basic Salary</th>
                  <th className="py-3 px-3.5 text-center">Leave Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching employee records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((emp) => {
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

                    return (
                      <tr
                        key={emp.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                          <Link
                            href={`/hr/employee/${emp.id}`}
                            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                          >
                            {emp.employeeCode}
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 font-medium text-gray-900 dark:text-white">
                          {emp.firstName} {emp.lastName}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                          {emp.department}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-500">
                          {emp.position || "Staff"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              emp.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {emp.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-gray-500">
                          {emp.tinNumber || "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {Number(emp.basicSalary).toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-mono text-gray-600 dark:text-gray-400">
                          {leaveDays}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* FINANCE REPORT */}
          {domain === "finance" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Budget Code</th>
                  <th className="py-3 px-3.5 text-left">Scope / Project</th>
                  <th className="py-3 px-3.5 text-center">FY</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-right">Allocated Ceiling</th>
                  <th className="py-3 px-3.5 text-right">Utilized Burn</th>
                  <th className="py-3 px-3.5 text-right">Remaining Headroom</th>
                  <th className="py-3 px-3.5 text-center">Burn %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching budget records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((budget) => {
                    const allocated = Number(
                      budget.totalAmount || budget.allocatedAmount || 0
                    );
                    const spent = Number(budget.utilizedAmount || 0);
                    const variance = allocated - spent;
                    const burnRate =
                      allocated > 0 ? (spent / allocated) * 100 : 0;

                    return (
                      <tr
                        key={budget.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                          <Link
                            href="/finance/budget"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {budget.budgetCode || budget.id.split("-")[0]}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 font-medium text-gray-900 dark:text-white">
                          {budget.project ? budget.project.name : budget.department || "Corporate HQ"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-mono text-gray-500">
                          {budget.fiscalYear}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                            {budget.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {allocated.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-red-600 dark:text-red-400">
                          {spent.toLocaleString()} ETB
                        </td>
                        <td
                          className={`py-2.5 px-3.5 text-right font-mono font-bold ${
                            variance < 0 ? "text-red-600" : "text-emerald-600"
                          }`}
                        >
                          {variance.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                              burnRate >= 90
                                ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                : burnRate >= 75
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            }`}
                          >
                            {burnRate.toFixed(1)}%
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* PROJECTS REPORT */}
          {domain === "projects" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Project Code</th>
                  <th className="py-3 px-3.5 text-left">Project Name</th>
                  <th className="py-3 px-3.5 text-left">Employer / Client</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-center">WBS Phases</th>
                  <th className="py-3 px-3.5 text-right">Physical Progress</th>
                  <th className="py-3 px-3.5 text-right">Contract Value</th>
                  <th className="py-3 px-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching projects found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((project) => {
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
                        : "Government of Ethiopia";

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

                    const pct = latestProgress
                      ? Number(latestProgress.completionLevel)
                      : 0;

                    return (
                      <tr
                        key={project.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                          <Link
                            href={`/projects/${project.id}`}
                            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                          >
                            {project.code}
                            <ExternalLink className="w-3 h-3 opacity-60" />
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 font-bold text-gray-900 dark:text-white">
                          {project.name}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                          {clientName}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              project.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                            }`}
                          >
                            {project.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-mono text-gray-600">
                          {project.phases?.length || 0}
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-16 bg-gray-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-blue-600 h-full rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="font-mono font-bold text-gray-900 dark:text-white">
                              {pct.toFixed(1)}%
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {contractVal.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <Link
                            href={`/projects/${project.id}/progress`}
                            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Progress Hub
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* SUBCONTRACTORS REPORT */}
          {domain === "subcontractors" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Trade Partner</th>
                  <th className="py-3 px-3.5 text-left">Specialization</th>
                  <th className="py-3 px-3.5 text-left">Assigned Project</th>
                  <th className="py-3 px-3.5 text-left">TIN</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-right">Contract Ceiling</th>
                  <th className="py-3 px-3.5 text-right">Certified IPCs</th>
                  <th className="py-3 px-3.5 text-right">Paid Disbursed</th>
                  <th className="py-3 px-3.5 text-center">Quality</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-400">
                      No matching subcontractor records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((sc) => {
                    const certTotal = (sc.paymentCertificates || []).reduce(
                      (acc: number, c: any) => acc + Number(c.amount),
                      0
                    );
                    const paidTotal = (sc.paymentCertificates || [])
                      .filter((c: any) => c.status === "PAID")
                      .reduce((acc: number, c: any) => acc + Number(c.amount), 0);

                    return (
                      <tr
                        key={sc.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-bold text-gray-900 dark:text-white">
                          <Link
                            href={`/projects/${sc.projectId}/subcontractors`}
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {sc.name}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                          {sc.trade}
                        </td>
                        <td className="py-2.5 px-3.5 font-medium text-gray-700 dark:text-gray-300">
                          {sc.project?.name || "Awash Bridge Construction"}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-gray-500">
                          {sc.tinNumber ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              {sc.tinNumber}
                            </span>
                          ) : (
                            <span className="text-amber-500">No TIN</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              sc.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                            }`}
                          >
                            {sc.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {sc.contractSum
                            ? `${Number(sc.contractSum).toLocaleString()} ETB`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {certTotal.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {paidTotal.toLocaleString()} ETB
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span className="font-bold text-amber-600 dark:text-amber-400">
                            ★ {sc.performanceRating || 4}/5
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* PROCUREMENT REPORT */}
          {domain === "procurement" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">PO Number</th>
                  <th className="py-3 px-3.5 text-left">Order Date</th>
                  <th className="py-3 px-3.5 text-left">Supplier / Vendor</th>
                  <th className="py-3 px-3.5 text-left">Destination Project</th>
                  <th className="py-3 px-3.5 text-center">Status</th>
                  <th className="py-3 px-3.5 text-center">Lines</th>
                  <th className="py-3 px-3.5 text-right">Committed Total</th>
                  <th className="py-3 px-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching purchase orders found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((po) => (
                    <tr
                      key={po.id}
                      className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                        <Link
                          href={`/procurement/orders/${po.id}`}
                          className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          {po.poNumber}
                          <ExternalLink className="w-3 h-3 opacity-60" />
                        </Link>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-gray-500">
                        {formatDeterministicDate(po.orderDate)}
                      </td>
                      <td className="py-2.5 px-3.5 font-medium text-gray-900 dark:text-white">
                        {po.supplier?.name || "Direct Supplier"}
                      </td>
                      <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                        {po.project?.name || "Central Stores Depot"}
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            po.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                              : po.status === "RECEIVED"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-center font-mono text-gray-500">
                        {po.lines?.length || 0}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {Number(po.totalAmount).toLocaleString()} ETB
                      </td>
                      <td className="py-2.5 px-3.5 text-center">
                        <Link
                          href={`/procurement/orders/${po.id}`}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                        >
                          View PO
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </>
          )}

          {/* MATERIALS REPORT */}
          {domain === "materials" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Item Code</th>
                  <th className="py-3 px-3.5 text-left">Material Description</th>
                  <th className="py-3 px-3.5 text-left">Category</th>
                  <th className="py-3 px-3.5 text-left">Warehouse Store</th>
                  <th className="py-3 px-3.5 text-center">UOM</th>
                  <th className="py-3 px-3.5 text-right">Quantity On Hand</th>
                  <th className="py-3 px-3.5 text-right">Reorder Level</th>
                  <th className="py-3 px-3.5 text-center">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching materials inventory records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((inv) => {
                    const qoh = Number(inv.quantityOnHand);
                    const rop = inv.reorderLevel ? Number(inv.reorderLevel) : 0;
                    const isLow = qoh <= rop;

                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                          <Link
                            href="/materials/inventory"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {inv.material?.code || "MAT-001"}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-gray-900 dark:text-white">
                          {inv.material?.name || "Material Item"}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                          {inv.material?.category || "Construction"}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-500">
                          {inv.store?.name || "Main Central Yard"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center font-mono text-gray-500 uppercase">
                          {inv.material?.uom || "PCS"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                          {qoh.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono text-gray-400">
                          {rop.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              qoh <= 0
                                ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                : isLow
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            }`}
                          >
                            {qoh <= 0 ? "Depleted" : isLow ? "Low Stock" : "Optimal"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* EQUIPMENT REPORT */}
          {domain === "equipment" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Asset Code</th>
                  <th className="py-3 px-3.5 text-left">Machinery Name</th>
                  <th className="py-3 px-3.5 text-left">Category</th>
                  <th className="py-3 px-3.5 text-left">Plate / Reg</th>
                  <th className="py-3 px-3.5 text-center">Operational Status</th>
                  <th className="py-3 px-3.5 text-left">Current Site Deployment</th>
                  <th className="py-3 px-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-400">
                      No matching equipment records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((eq) => {
                    const activeDep = (eq.deployments || []).find(
                      (d: any) => d.status === "ACTIVE"
                    );

                    return (
                      <tr
                        key={eq.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-2.5 px-3.5 font-mono font-bold text-gray-900 dark:text-white">
                          <Link
                            href="/equipment/deployment"
                            className="text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            {eq.equipmentCode}
                          </Link>
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-gray-900 dark:text-white">
                          {eq.name}
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-600 dark:text-gray-300">
                          {eq.category}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-gray-500">
                          {eq.plateNumber || "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              eq.status === "DEPLOYED"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                : eq.status === "AVAILABLE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                            }`}
                          >
                            {eq.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3.5 text-gray-800 dark:text-gray-200 font-medium">
                          {activeDep?.project?.name || "Central Maintenance Depot"}
                        </td>
                        <td className="py-2.5 px-3.5 text-center">
                          <Link
                            href="/equipment/deployment"
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}

          {/* VEHICLE & EQUIPMENT RENT & ACTIVITY REPORT */}
          {domain === "rent-activity" && (
            <>
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-600 dark:text-gray-300 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5 text-left">Machinery / Asset</th>
                  <th className="py-3 px-3.5 text-left">Lessee & Contract</th>
                  <th className="py-3 px-3.5 text-left">Work Location & Operator</th>
                  <th className="py-3 px-3.5 text-right">Agreed Rate</th>
                  <th className="py-3 px-3.5 text-center">Operating SMU (Hrs)</th>
                  <th className="py-3 px-3.5 text-center">Fuel & Distance</th>
                  <th className="py-3 px-3.5 text-right">Net Certified (ETB)</th>
                  <th className="py-3 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                {filteredData.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-gray-400">
                      No matching equipment rent or activity records found.
                    </td>
                  </tr>
                ) : (
                  filteredData.map((d: any) => {
                    const workingHrs = Number(d.totalWorkingHours || 160);
                    const idleHrs = Number(d.idleHours || 0);
                    const breakdownHrs = Number(d.breakdownHours || 0);
                    const rate = Number(d.hourlyRate || d.rentalRate || 0);
                    const gross = workingHrs * rate;
                    const vat = gross * (Number(d.vatPercent || 15) / 100);
                    const wht = gross * (Number(d.whtPercent || 2) / 100);
                    const netCertified = gross + vat - wht;
                    const fuelLiters = Number(d.fuelSuppliedLiters || 0);
                    const burnRate = Number(d.fuelBurnRate || 0);
                    const trips = d.totalTrips || 0;
                    const km = Number(d.totalKm || 0);

                    return (
                      <tr
                        key={d.id}
                        className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50 transition-colors"
                      >
                        <td className="py-3 px-3.5">
                          <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                            <span>{d.equipment?.name || "Equipment"}</span>
                          </div>
                          <div className="text-[10px] text-gray-500 font-mono flex items-center gap-2 mt-0.5">
                            <span className="text-blue-600 dark:text-blue-400 font-bold">
                              {d.equipment?.equipmentCode}
                            </span>
                            {d.equipment?.plateNumber && (
                              <span className="bg-gray-100 dark:bg-slate-800 px-1 py-0.2 rounded border border-gray-200 dark:border-slate-700">
                                {d.equipment.plateNumber}
                              </span>
                            )}
                            <span className="text-gray-400">{d.equipment?.category}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3.5">
                          {d.customerName ? (
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {d.customerName}
                              </div>
                              <div className="text-[10px] text-gray-500 flex flex-wrap gap-x-2 mt-0.5">
                                {d.customerTin && (
                                  <span>
                                    TIN:{" "}
                                    <strong className="font-mono text-gray-700 dark:text-gray-300">
                                      {d.customerTin}
                                    </strong>
                                  </span>
                                )}
                                {d.licenseNumber && (
                                  <span>
                                    Lic:{" "}
                                    <strong className="font-mono text-gray-700 dark:text-gray-300">
                                      {d.licenseNumber}
                                    </strong>
                                  </span>
                                )}
                              </div>
                              {d.agreementDate && (
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  Signed: {formatDeterministicDate(d.agreementDate)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-gray-500">
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300">
                                Internal Project Lease
                              </span>
                              <div className="text-[11px] text-gray-700 dark:text-gray-300 font-medium mt-0.5">
                                {d.project?.name || "Central Staging"}
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5">
                          <div className="text-gray-800 dark:text-gray-200 font-medium">
                            {d.location || d.project?.name || "Operational Site"}
                          </div>
                          {d.operatorName && (
                            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 mt-0.5">
                              <Users className="w-3 h-3" />
                              <span>Op: {d.operatorName}</span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono">
                          {rate > 0 ? (
                            <>
                              <div className="font-bold text-gray-900 dark:text-white">
                                {rate.toLocaleString()} ETB/hr
                              </div>
                              {d.dailyRate && Number(d.dailyRate) > 0 && (
                                <div className="text-[10px] text-gray-400">
                                  {Number(d.dailyRate).toLocaleString()} ETB/day
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-400 italic">Inter-Project</span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <div className="inline-flex flex-col items-center">
                            <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-xs">
                              {workingHrs} hrs
                            </span>
                            {(idleHrs > 0 || breakdownHrs > 0) && (
                              <span className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                                {idleHrs > 0 && (
                                  <span className="text-amber-600 dark:text-amber-400">
                                    Idle: {idleHrs}h
                                  </span>
                                )}
                                {breakdownHrs > 0 && (
                                  <span className="text-red-600 dark:text-red-400">
                                    BD: {breakdownHrs}h
                                  </span>
                                )}
                              </span>
                            )}
                            {d.openingSmu !== null && d.closingSmu !== null && (
                              <span className="text-[9px] text-gray-400 font-mono mt-0.5">
                                SMU: {Number(d.openingSmu)} → {Number(d.closingSmu)}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <div className="font-mono text-xs text-gray-800 dark:text-gray-200">
                            {fuelLiters > 0 ? (
                              <span className="font-semibold text-blue-600 dark:text-blue-400">
                                {fuelLiters.toLocaleString()} L
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                            {burnRate > 0 && (
                              <div className="text-[10px] text-gray-500">
                                {burnRate} L/hr
                              </div>
                            )}
                            {(trips > 0 || km > 0) && (
                              <div className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold mt-0.5">
                                {trips > 0 && `${trips} trips `}
                                {km > 0 && `(${km.toLocaleString()} km)`}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3.5 text-right font-mono">
                          {rate > 0 ? (
                            <>
                              <div className="font-bold text-emerald-700 dark:text-emerald-400 text-xs">
                                {netCertified.toLocaleString(undefined, {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })} ETB
                              </div>
                              <div className="text-[9px] text-gray-400">
                                Gross: {gross.toLocaleString(undefined, { maximumFractionDigits: 0 })} | VAT: +{vat.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                              </div>
                            </>
                          ) : (
                            <span className="text-gray-400 italic">Inter-Project</span>
                          )}
                        </td>
                        <td className="py-3 px-3.5 text-center">
                          <Link
                            href="/equipment/deployment"
                            className="px-2 py-1 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[10px] font-bold hover:bg-blue-100 transition-colors inline-flex items-center gap-1"
                            title="Open in Equipment & Fleet Deployment to generate Model ERA-01 or Model EPC-01"
                          >
                            <span>ERA/EPC</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </>
          )}
        </table>
      </div>
    </div>
  );
}
