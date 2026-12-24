"use client";

import React from "react";
import { X, Printer, Download } from "lucide-react";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  SerializedOpMgtAgreement,
  SerializedTimeRegisterLine,
  SerializedLessorAdvance,
  SerializedMonthlyPaymentRequest,
} from "./types";

function fmtNum(val: number | null | undefined, digits = 2): string {
  return Number(val || 0).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtShortDate(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

export type PrintablePayload =
  | {
      kind: "DAILY_TIME_BY_PLATE" | "DAILY_TIME_BY_PROJECT" | "DAILY_TIME_CHECKUP" | "DAILY_COLLECTION_SHEET";
      title: string;
      plateNo?: string;
      equipType?: string;
      projectName?: string;
      dateFrom?: string;
      dateFromEth?: string;
      dateTo?: string;
      dateToEth?: string;
      preparedBy?: string;
      checkedBy?: string;
      approvedBy?: string;
      rows: Array<
        SerializedTimeRegisterLine & {
          gcDate: string;
          ethDate: string;
          shift: string;
          refNo: string;
          projectName: string;
        }
      >;
    }
  | {
      kind: "LESSOR_ADVANCE";
      advance: SerializedLessorAdvance;
    }
  | {
      kind: "MONTHLY_PAYMENT_REQUEST";
      payment: SerializedMonthlyPaymentRequest;
    }
  | {
      kind:
        | "PAYMENT_ALL"
        | "HAND_OVER_SHEET"
        | "SUMMARY_FOR_POSTING"
        | "SUMMARY_FOR_APPROVAL"
        | "SUMMARY_BY_PROJECT"
        | "LIST_OF_ISSUED_MATERIALS"
        | "PRINT_OWNERS_ADDRESS";
      title: string;
      dateFrom?: string;
      dateFromEth?: string;
      dateTo?: string;
      dateToEth?: string;
      checkedBy?: string;
      approvedBy?: string;
      authorizedBy?: string;
      payments: SerializedMonthlyPaymentRequest[];
      agreements: SerializedOpMgtAgreement[];
    };

export function MachineryOpsPrintModal({
  payload,
  onClose,
}: {
  payload: PrintablePayload | null;
  onClose: () => void;
}) {
  const company = useCompanySettings();

  if (!payload) return null;

  const companyTitle = company?.companyNameEn || "TNT Construction and Trading";
  const companyTin = company?.tinNumber || "0048192841";
  const isLandscape =
    payload.kind === "DAILY_TIME_BY_PLATE" ||
    payload.kind === "DAILY_TIME_BY_PROJECT" ||
    payload.kind === "DAILY_TIME_CHECKUP" ||
    payload.kind === "DAILY_COLLECTION_SHEET" ||
    payload.kind === "PAYMENT_ALL" ||
    payload.kind === "HAND_OVER_SHEET" ||
    payload.kind === "SUMMARY_FOR_POSTING" ||
    payload.kind === "PRINT_OWNERS_ADDRESS";

  const exportCsv = () => {
    let csv = "";
    if (
      payload.kind === "DAILY_TIME_BY_PLATE" ||
      payload.kind === "DAILY_TIME_BY_PROJECT" ||
      payload.kind === "DAILY_TIME_CHECKUP" ||
      payload.kind === "DAILY_COLLECTION_SHEET"
    ) {
      csv = [
        ["E.C. Date", "G.C. Date", "Project", "Ref No", "Shift", "Equip Type", "Plate No", "1st Start", "1st End", "2nd Start", "2nd End", "Worked Hr", "Idle Hr", "Down Hr", "Engine Diff", "Fuel Ltrs", "Op 1st", "Op 2nd", "Type of Work"].join(","),
        ...payload.rows.map((r) =>
          [
            r.ethDate,
            fmtShortDate(r.gcDate),
            `"${r.projectName}"`,
            r.refNo,
            r.shift,
            `"${r.equipType}"`,
            r.plateNo,
            r.firstHalfStart,
            r.firstHalfEnd,
            r.secondHalfStart,
            r.secondHalfEnd,
            r.workedHrs,
            r.idleHrs,
            r.downHrs,
            r.engineDiff,
            r.fuelLtrs,
            `"${r.operator1stHalf}"`,
            `"${r.operator2ndHalf}"`,
            `"${r.typeOfWork}"`,
          ].join(",")
        ),
      ].join("\n");
    } else if (payload.kind === "PRINT_OWNERS_ADDRESS") {
      csv = [
        ["Ref.No", "Owner (English)", "Owner (Amharic)", "TINNo", "Licence", "Equip Type", "Plate No", "Address", "Phone", "Status"].join(","),
        ...payload.agreements.map((a) =>
          [
            a.agreementNo,
            `"${a.vendorOrCustomerName}"`,
            `"${a.ownerNameAmharic || ""}"`,
            a.vendorOrCustomerTin || "",
            a.licenceType,
            `"${a.category}"`,
            a.plateNumber,
            `"${(a.location || "").replace(/\n/g, " ")}"`,
            a.contactPhone || "",
            a.status,
          ].join(",")
        ),
      ].join("\n");
    } else if ("payments" in payload) {
      csv = [
        ["Req No", "Lessor Name", "TIN", "Licence", "Plate No", "Equip Type", "Project", "Op Hrs", "Idle Hrs", "Work Executed", "Advance Taken", "VAT/TOT", "Invoice From Cust", "WHT 2%", "Issued Mat.", "Misc Cost", "Net Payment", "Invoice To Cust"].join(","),
        ...payload.payments.map((p) =>
          [
            p.requestNo,
            `"${p.lessorName}"`,
            p.tinNo || "",
            p.licenceType,
            p.plateNo,
            `"${p.equipType}"`,
            `"${p.projectName || ""}"`,
            p.opHrs,
            p.idleHrs,
            p.workExecutedTotal,
            p.advanceTaken,
            p.vatOrTotAmount,
            p.invoiceFromCustomer,
            p.withholdingTax,
            p.issuedMaterialsCost,
            p.miscellaneousCosts,
            p.netPayment,
            p.invoiceToCustomer,
          ].join(",")
        ),
      ].join("\n");
    }
    if (!csv) return;
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${payload.kind.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs overflow-y-auto p-4 print:p-0 print:bg-white">
      <style>{`
        @media print {
          @page {
            size: ${isLandscape ? "A4 landscape" : "A4 portrait"};
            margin: 10mm;
          }
          body * { visibility: hidden; }
          #machinery-ops-printable, #machinery-ops-printable * { visibility: visible; }
          #machinery-ops-printable {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}</style>

      {/* Toolbar (hidden during print) */}
      <div className="max-w-6xl mx-auto mb-3 flex items-center justify-between bg-slate-900 text-white px-4 py-2.5 rounded-xl border border-slate-700 print:hidden">
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Machinery Op-Mgt Print Preview
          </span>
          <span className="text-xs text-slate-300">
            ({isLandscape ? "A4 Landscape" : "A4 Portrait"})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {(payload.kind !== "LESSOR_ADVANCE" && payload.kind !== "MONTHLY_PAYMENT_REQUEST") && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export Excel CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" /> Print Document
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Printable Sheet */}
      <div
        id="machinery-ops-printable"
        className={`mx-auto bg-white text-black shadow-2xl border border-gray-300 p-6 sm:p-8 rounded-lg print:rounded-none ${
          isLandscape ? "max-w-6xl" : "max-w-4xl"
        }`}
      >
        {/* 1. DAILY TIME REGISTER PRINTOUTS */}
        {(payload.kind === "DAILY_TIME_BY_PLATE" ||
          payload.kind === "DAILY_TIME_BY_PROJECT" ||
          payload.kind === "DAILY_TIME_CHECKUP" ||
          payload.kind === "DAILY_COLLECTION_SHEET") && (() => {
          const totalWorked = payload.rows.reduce((s, r) => s + Number(r.workedHrs || 0), 0);
          const totalIdle = payload.rows.reduce((s, r) => s + Number(r.idleHrs || 0), 0);
          const totalDown = payload.rows.reduce((s, r) => s + Number(r.downHrs || 0), 0);
          const totalFuel = payload.rows.reduce((s, r) => s + Number(r.fuelLtrs || 0), 0);
          const displayRows =
            payload.kind === "DAILY_COLLECTION_SHEET" && payload.rows.length === 0
              ? Array.from({ length: 14 }, (_, i) => ({
                  rowOrder: i + 1,
                  agreementId: null,
                  equipmentId: null,
                  equipType: "",
                  plateNo: "",
                  firstHalfStart: "12:00T",
                  firstHalfEnd: "06:00K",
                  secondHalfStart: "06:00K",
                  secondHalfEnd: "12:00K",
                  workedHrs: 0,
                  idleHrs: 0,
                  idleReason: "",
                  downHrs: 0,
                  downReason: "",
                  engineInitial: 0,
                  engineFinal: 0,
                  engineDiff: 0,
                  fuelLtrs: 0,
                  hrKmReading: 0,
                  operator1stHalf: "",
                  operator2ndHalf: "",
                  typeOfWork: "",
                  remarks: "",
                  gcDate: payload.dateFrom || "",
                  ethDate: payload.dateFromEth || "",
                  shift: "Day",
                  refNo: "",
                  projectName: payload.projectName || "",
                }))
              : payload.rows;

          return (
            <div className="space-y-4 font-serif text-black">
              <div className="flex items-start justify-between border-b-2 border-blue-900 pb-2">
                <div className="space-y-1 text-xs">
                  {payload.plateNo && (
                    <div className="flex gap-2">
                      <span className="font-bold text-blue-900 italic w-20">Plate No</span>
                      <span className="border border-black px-2 py-0.5 min-w-28 font-sans font-semibold">{payload.plateNo}</span>
                    </div>
                  )}
                  {payload.equipType && (
                    <div className="flex gap-2">
                      <span className="font-bold text-blue-900 italic w-20">Equip Type</span>
                      <span className="border border-black px-2 py-0.5 min-w-28 font-sans">{payload.equipType}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <span className="font-bold text-blue-900 italic w-20">Project</span>
                    <span className="border border-black px-2 py-0.5 min-w-44 font-sans font-medium">
                      {payload.projectName || "All Projects"}
                    </span>
                  </div>
                </div>

                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <CompanyLogo className="w-8 h-8 object-contain" />
                    <div className="text-base font-bold text-blue-950">{companyTitle}</div>
                  </div>
                  <div className="text-sm font-bold text-blue-900 italic underline">{payload.title}</div>
                </div>

                <div className="space-y-1 text-xs">
                  <div className="flex gap-2 justify-end">
                    <span className="font-bold text-blue-900 italic">E.C. Date From</span>
                    <span className="border border-black px-2 py-0.5 min-w-24 text-center font-sans">
                      {payload.dateFromEth || "—"}
                    </span>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <span className="font-bold text-blue-900 italic">E.C. Date To</span>
                    <span className="border border-black px-2 py-0.5 min-w-24 text-center font-sans">
                      {payload.dateToEth || "—"}
                    </span>
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse text-[11px] font-sans">
                <thead>
                  <tr className="bg-slate-100 text-blue-950 italic">
                    <th rowSpan={2} className="border border-black px-1.5 py-1">E.C. Date</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">G.C. Date</th>
                    {payload.kind !== "DAILY_TIME_BY_PLATE" && (
                      <>
                        <th rowSpan={2} className="border border-black px-1.5 py-1">Equip Type</th>
                        <th rowSpan={2} className="border border-black px-1.5 py-1">Plate No</th>
                      </>
                    )}
                    <th colSpan={2} className="border border-black px-1.5 py-0.5">First Half Time</th>
                    <th colSpan={2} className="border border-black px-1.5 py-0.5">Second Half Time</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">Worked Hr</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">Idle Hr</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">Down Hr</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">Engine Hr/Km Diff</th>
                    {(payload.kind === "DAILY_TIME_CHECKUP" || payload.kind === "DAILY_COLLECTION_SHEET") && (
                      <th rowSpan={2} className="border border-black px-1.5 py-1">Fuel Ltrs</th>
                    )}
                    <th colSpan={2} className="border border-black px-1.5 py-0.5">Operator Name</th>
                    <th rowSpan={2} className="border border-black px-1.5 py-1">Type of Work</th>
                  </tr>
                  <tr className="bg-slate-100 text-blue-950 italic">
                    <th className="border border-black px-1.5 py-0.5">Start</th>
                    <th className="border border-black px-1.5 py-0.5">End</th>
                    <th className="border border-black px-1.5 py-0.5">Start</th>
                    <th className="border border-black px-1.5 py-0.5">End</th>
                    <th className="border border-black px-1.5 py-0.5">1st Half</th>
                    <th className="border border-black px-1.5 py-0.5">2nd Half</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="border border-black px-1.5 py-1 text-center">{r.ethDate || "—"}</td>
                      <td className="border border-black px-1.5 py-1 text-center">{fmtShortDate(r.gcDate)}</td>
                      {payload.kind !== "DAILY_TIME_BY_PLATE" && (
                        <>
                          <td className="border border-black px-1.5 py-1">{r.equipType}</td>
                          <td className="border border-black px-1.5 py-1 font-medium">{r.plateNo}</td>
                        </>
                      )}
                      <td className="border border-black px-1.5 py-1 text-center">{r.firstHalfStart}</td>
                      <td className="border border-black px-1.5 py-1 text-center">{r.firstHalfEnd}</td>
                      <td className="border border-black px-1.5 py-1 text-center">{r.secondHalfStart}</td>
                      <td className="border border-black px-1.5 py-1 text-center">{r.secondHalfEnd}</td>
                      <td className="border border-black px-1.5 py-1 text-right font-semibold">
                        {payload.kind === "DAILY_COLLECTION_SHEET" && r.workedHrs === 0 ? "" : fmtNum(r.workedHrs)}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-right">
                        {payload.kind === "DAILY_COLLECTION_SHEET" && r.idleHrs === 0 ? "" : fmtNum(r.idleHrs)}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-right">
                        {payload.kind === "DAILY_COLLECTION_SHEET" && r.downHrs === 0 ? "" : fmtNum(r.downHrs)}
                      </td>
                      <td className="border border-black px-1.5 py-1 text-right">
                        {payload.kind === "DAILY_COLLECTION_SHEET" && r.engineDiff === 0 ? "" : fmtNum(r.engineDiff)}
                      </td>
                      {(payload.kind === "DAILY_TIME_CHECKUP" || payload.kind === "DAILY_COLLECTION_SHEET") && (
                        <td className="border border-black px-1.5 py-1 text-right">
                          {payload.kind === "DAILY_COLLECTION_SHEET" && r.fuelLtrs === 0 ? "" : fmtNum(r.fuelLtrs)}
                        </td>
                      )}
                      <td className="border border-black px-1.5 py-1">{r.operator1stHalf}</td>
                      <td className="border border-black px-1.5 py-1">{r.operator2ndHalf}</td>
                      <td className="border border-black px-1.5 py-1">{r.typeOfWork}</td>
                    </tr>
                  ))}
                  {payload.kind !== "DAILY_COLLECTION_SHEET" && (
                    <tr className="font-bold bg-amber-50/40">
                      <td
                        colSpan={payload.kind === "DAILY_TIME_BY_PLATE" ? 6 : 8}
                        className="px-2 py-1 text-right text-blue-950 italic"
                      >
                        Total
                      </td>
                      <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totalWorked, 1)}</td>
                      <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totalIdle, 1)}</td>
                      <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totalDown, 1)}</td>
                      <td className="border border-black px-1.5 py-1" />
                      {payload.kind === "DAILY_TIME_CHECKUP" && (
                        <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totalFuel, 1)}</td>
                      )}
                      <td colSpan={3} />
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="grid grid-cols-3 gap-8 pt-6 text-xs font-sans">
                {["Prepared by", "Checked by", "Approved by"].map((role, idx) => {
                  const val =
                    idx === 0 ? payload.preparedBy : idx === 1 ? payload.checkedBy : payload.approvedBy;
                  return (
                    <div key={role}>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold italic text-blue-950 w-20">{role}</span>
                        <div className="border border-black flex-1 px-2 py-1 min-h-6">{val || ""}</div>
                      </div>
                      <div className="ml-22 mt-1 border border-black h-12 w-36" />
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-gray-400 pt-2 flex justify-between text-[10px] text-blue-950 italic">
                <span>{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</span>
                <span>Page 1 of 1</span>
              </div>
            </div>
          );
        })()}

        {/* 2. LESSORS' ADVANCE PAYMENT VOUCHER */}
        {payload.kind === "LESSOR_ADVANCE" && (() => {
          const adv = payload.advance;
          return (
            <div className="space-y-5 font-serif text-black">
              <div className="flex items-center justify-between border-b-2 border-blue-900 pb-3">
                <div className="flex items-center gap-3">
                  <CompanyLogo className="w-12 h-12 object-contain" />
                  <div>
                    <div className="text-lg font-bold text-blue-950">{companyTitle}</div>
                    <div className="text-xs text-gray-600 font-sans">TIN: {companyTin} • Equipment Operations Department</div>
                  </div>
                </div>
                <div className="text-right font-sans text-xs space-y-1">
                  <div className="flex items-center justify-end gap-2">
                    <span className="font-bold text-blue-900 italic">Ref.No.</span>
                    <span className="border border-black px-2 py-0.5 min-w-28 text-left">{adv.refNo}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <span className="font-bold text-blue-900 italic">Date</span>
                    <span className="border border-black px-2 py-0.5 min-w-28 text-left">{fmtShortDate(adv.issueDate)}</span>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <h2 className="text-lg font-bold text-blue-950 underline">Lessors&apos; Advance Payment</h2>
              </div>

              <div className="space-y-1 text-sm text-blue-950 italic">
                <div className="font-bold underline">To: Finance Department</div>
                <div className="font-semibold">Please pay the following advance amount as per the following details:</div>
              </div>

              <div className="space-y-1.5 text-sm max-w-2xl">
                {[
                  { label: "Lessor Name", val: adv.lessorName, wide: true },
                  { label: "Equipment Type", val: adv.equipType, wide: false },
                  { label: "Plate No", val: adv.plateNo, wide: false },
                  { label: "Current project of the machine", val: adv.projectName || "—", wide: true },
                  { label: "Advance Amount", val: fmtNum(adv.advanceAmount), wide: false, bold: true },
                ].map((row) => (
                  <div key={row.label} className="grid grid-cols-12 items-center">
                    <div className="col-span-5 font-bold italic text-blue-950">{row.label}</div>
                    <div
                      className={`border border-black px-2 py-0.5 font-sans text-sm ${
                        row.wide ? "col-span-7" : "col-span-3"
                      } ${row.bold ? "font-bold text-right" : ""}`}
                    >
                      {row.val}
                    </div>
                  </div>
                ))}
                <div className="grid grid-cols-12 items-center">
                  <div className="col-span-5 font-bold italic text-blue-950">Advance to be returned</div>
                  <div className="col-span-3 border border-black px-2 py-0.5 font-sans text-sm">
                    {fmtShortDate(adv.returnDate) || "—"}
                  </div>
                  <div className="col-span-1 font-bold italic text-blue-950 pl-1">G.C.</div>
                  <div className="col-span-2 border border-black px-2 py-0.5 font-sans text-sm text-center">
                    {adv.returnDateEth || "—"}
                  </div>
                  <div className="col-span-1 font-bold italic text-blue-950 pl-1">E.C.</div>
                </div>
              </div>

              <div className="space-y-1 pt-2">
                <div className="font-bold italic text-blue-950 text-xs">Remark:</div>
                <div className="border border-black p-3 min-h-24 font-sans text-sm whitespace-pre-wrap">
                  {adv.remark || "—"}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-x-10 gap-y-6 pt-6 text-xs">
                {[
                  { role: "Prepared by", name: adv.preparedBy },
                  { role: "Checked by", name: adv.checkedBy },
                  { role: "Approved by", name: adv.approvedBy },
                  { role: "Received by", name: adv.receivedBy },
                ].map((sig) => (
                  <div key={sig.role} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold italic text-blue-950 w-24 text-right">{sig.role}</span>
                      <span className="border border-black flex-1 px-2 py-0.5 font-sans min-h-6">{sig.name || ""}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <span className="font-bold italic text-blue-950 w-24 text-right pt-1">Signature</span>
                      <span className="border border-black h-12 w-40 inline-block" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* 3. MONTHLY RENTED MACHINERIES PAYMENT REQUEST */}
        {payload.kind === "MONTHLY_PAYMENT_REQUEST" && (() => {
          const p = payload.payment;
          return (
            <div className="space-y-4 font-serif text-black">
              <div className="flex items-center justify-between border-b border-gray-300 pb-2">
                <CompanyLogo className="w-10 h-10 object-contain" />
                <div className="text-center flex-1">
                  <div className="text-xs font-bold text-blue-950">
                    TIN No. <span className="underline text-red-700 font-sans ml-1">{companyTin}</span>
                  </div>
                  <h2 className="text-base font-bold text-blue-950 underline">
                    Monthly Rented Machineries Payment Request
                  </h2>
                </div>
                <div className="text-[11px] font-sans text-right text-gray-600">{p.requestNo}</div>
              </div>

              <div className="flex justify-between text-sm italic text-blue-950 font-bold pt-1">
                <div>
                  From: <span className="underline ml-2">Equipment Operations Department</span>
                </div>
                <div>
                  To: <span className="underline ml-2">Finance Department</span>
                </div>
              </div>

              <div className="text-xs italic text-blue-950 font-bold">
                Please pay the following amount as per the following details:
              </div>

              <div className="grid grid-cols-12 gap-4 text-xs">
                <div className="col-span-7 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-bold italic text-blue-950">Lessor Name</span>
                    <span className="border border-black px-2 py-0.5 flex-1 font-sans font-semibold">{p.lessorName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-bold italic text-blue-950">TINNo</span>
                    <span className="border border-black px-2 py-0.5 w-32 font-sans">{p.tinNo || "—"}</span>
                    <span className="font-bold italic text-blue-950 ml-2">Licence Type</span>
                    <span className="border border-black px-2 py-0.5 w-16 font-sans text-center">{p.licenceType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-bold italic text-blue-950">Plate No.</span>
                    <span className="border border-black px-2 py-0.5 w-32 font-sans font-semibold">{p.plateNo}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-24 font-bold italic text-blue-950">Equip Type</span>
                    <span className="border border-black px-2 py-0.5 w-32 font-sans">{p.equipType}</span>
                  </div>
                </div>
                <div className="col-span-5 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-28 font-bold italic text-blue-950">Contract No.</span>
                    <span className="border border-black px-2 py-0.5 flex-1 font-sans">{p.contractNo || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28 font-bold italic text-blue-950">Manual Ref.No.</span>
                    <span className="border border-black px-2 py-0.5 flex-1 font-sans">{p.manualRefNo || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28 font-bold italic text-blue-950">Contract Date</span>
                    <span className="border border-black px-2 py-0.5 flex-1 font-sans">{p.contractDateEth || "—"}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28 font-bold italic text-blue-950">CPV No.</span>
                    <span className="border border-black px-2 py-0.5 flex-1 font-sans">{p.cpvNo || ""}</span>
                  </div>
                </div>
              </div>

              {/* Date Range Bar */}
              <div className="flex justify-center gap-10 text-xs font-bold italic text-red-800 pt-1">
                <div>
                  Date From:{" "}
                  <span className="underline text-blue-950 font-sans ml-1">{p.dateFromEth} E.C.</span>
                  <div className="ml-16 underline text-blue-950 font-sans">{fmtShortDate(p.dateFrom)} G.C.</div>
                </div>
                <div>
                  Date To:{" "}
                  <span className="underline text-blue-950 font-sans ml-1">{p.dateToEth} E.C.</span>
                  <div className="ml-14 underline text-blue-950 font-sans">{fmtShortDate(p.dateTo)} G.C.</div>
                </div>
              </div>

              {/* Calculation Table matching exact 8th screenshot */}
              <table className="w-full border-collapse text-xs font-sans">
                <thead>
                  <tr className="bg-slate-50 font-serif italic text-blue-950">
                    <th rowSpan={2} className="border-b border-black w-44" />
                    <th colSpan={3} className="border border-black py-0.5">Working Hours</th>
                    <th colSpan={2} className="border border-black py-0.5">Agreed Rate Per</th>
                    <th colSpan={2} className="border border-black py-0.5">Amount For</th>
                    <th rowSpan={2} className="border border-black px-2 py-0.5">Total Amount</th>
                  </tr>
                  <tr className="bg-slate-50 font-serif italic text-blue-950">
                    <th className="border border-black px-1.5 py-0.5">Op Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Idle Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Down Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Op Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Idle Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Op Hrs</th>
                    <th className="border border-black px-1.5 py-0.5">Idle Hrs</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">Work Executed Total</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.opHrs)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.idleHrs)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.downHrs)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.opRate)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.idleRate)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.amountOpHrs)}</td>
                    <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.amountIdleHrs)}</td>
                    <td className="border border-black px-2 py-1 text-right font-semibold">{fmtNum(p.workExecutedTotal)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">Advance Taken</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right">{fmtNum(p.advanceTaken)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif font-bold italic text-blue-950">Total - Advance Amt</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right font-semibold">{fmtNum(p.totalLessAdvance)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">
                      {p.licenceType === "TOT" ? "10% TOT (15% VAT / 10% TOT)" : "15% VAT / 10% TOT"}
                    </td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right">{fmtNum(p.vatOrTotAmount)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif font-bold italic text-red-800">Invoice from customer</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right font-bold text-blue-950">{fmtNum(p.invoiceFromCustomer)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">2% Withholding Tax</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right">{fmtNum(p.withholdingTax)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">Issued Materials Cost</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right">{p.issuedMaterialsCost > 0 ? fmtNum(p.issuedMaterialsCost) : ""}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif italic text-blue-950">Miscellaneous Costs</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right">{p.miscellaneousCosts > 0 ? fmtNum(p.miscellaneousCosts) : ""}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1.5 font-serif font-bold italic text-blue-950">Net Payment</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1.5 text-right font-bold text-red-700">{fmtNum(p.netPayment)}</td>
                  </tr>
                  <tr>
                    <td className="border border-black px-2 py-1 font-serif font-bold italic text-red-800">Invoice to customer</td>
                    <td colSpan={7} className="border border-black" />
                    <td className="border border-black px-2 py-1 text-right font-bold text-blue-950">{fmtNum(p.invoiceToCustomer)}</td>
                  </tr>
                </tbody>
              </table>

              <div className="text-[11px] font-serif italic font-bold text-blue-900 space-y-0.5 pt-2">
                <div>Note: 1. Material Cost and Miscellaneous costs are with VAT and don&apos;t include Fuel.</div>
                <div className="pl-9">2. Invoice From Customer = Net Payment + WHT + Invoice To Customer</div>
              </div>

              <div className="flex items-start gap-2 text-xs">
                <span className="font-bold italic text-blue-950 w-16 pt-1">Remark</span>
                <div className="border border-black flex-1 p-2 min-h-12 font-sans">
                  {p.remark || p.projectName || "—"}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-4 text-xs">
                {[
                  { role: "Checked by", name: p.checkedBy },
                  { role: "Approved by", name: p.approvedBy },
                  { role: "Authorized by", name: p.authorizedBy },
                ].map((sig) => (
                  <div key={sig.role} className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold italic text-blue-950 w-20">{sig.role}</span>
                      <span className="border border-black flex-1 px-2 py-0.5 font-sans min-h-6">{sig.name || ""}</span>
                    </div>
                    <div className="flex items-start gap-1.5">
                      <span className="font-bold italic text-blue-950 w-20 pt-1">Signature</span>
                      <span className="border border-black flex-1 h-10 inline-block" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* 4. ALL 7 MULTI-ROW PAYMENT REPORTS */}
        {("payments" in payload) && (
          <div className="space-y-4 font-sans text-black">
            <div className="flex items-center justify-between border-b-2 border-blue-900 pb-2">
              <div className="flex items-center gap-3">
                <CompanyLogo className="w-10 h-10 object-contain" />
                <div>
                  <div className="text-base font-bold text-blue-950">{companyTitle}</div>
                  <div className="text-xs text-gray-600">TIN: {companyTin} • Equipment Operations Department</div>
                </div>
              </div>
              <div className="text-center">
                <h2 className="text-base font-bold text-blue-950 underline">{payload.title}</h2>
                {payload.dateFromEth && (
                  <div className="text-xs text-gray-700 mt-0.5">
                    Period: {payload.dateFromEth} — {payload.dateToEth} E.C. ({fmtShortDate(payload.dateFrom)} — {fmtShortDate(payload.dateTo)} G.C.)
                  </div>
                )}
              </div>
              <div className="text-xs text-right text-gray-600">Printed: {new Date().toLocaleDateString()}</div>
            </div>

            {payload.kind === "PRINT_OWNERS_ADDRESS" && (
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-blue-950">
                    <th className="border border-black px-2 py-1">Ref.No</th>
                    <th className="border border-black px-2 py-1">Owner Name</th>
                    <th className="border border-black px-2 py-1">የባለቤቱ ስም</th>
                    <th className="border border-black px-2 py-1">TIN No</th>
                    <th className="border border-black px-2 py-1">Licence</th>
                    <th className="border border-black px-2 py-1">Equip Type & Plate</th>
                    <th className="border border-black px-2 py-1">Address / Tel</th>
                    <th className="border border-black px-2 py-1">Project</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.agreements.map((a) => (
                    <tr key={a.id}>
                      <td className="border border-black px-2 py-1">{a.agreementNo}</td>
                      <td className="border border-black px-2 py-1 font-semibold">{a.vendorOrCustomerName}</td>
                      <td className="border border-black px-2 py-1">{a.ownerNameAmharic || "—"}</td>
                      <td className="border border-black px-2 py-1">{a.vendorOrCustomerTin || "—"}</td>
                      <td className="border border-black px-2 py-1 text-center">{a.licenceType}</td>
                      <td className="border border-black px-2 py-1">{a.category} ({a.plateNumber})</td>
                      <td className="border border-black px-2 py-1">{a.location || ""} {a.contactPhone ? `• ${a.contactPhone}` : ""}</td>
                      <td className="border border-black px-2 py-1">{a.projectName || "Unassigned"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {payload.kind === "LIST_OF_ISSUED_MATERIALS" && (() => {
              const allMats = payload.payments.flatMap((p) =>
                p.issuedMaterials.map((m) => ({ ...m, lessorName: p.lessorName, plateNo: p.plateNo, requestNo: p.requestNo }))
              );
              const grandMat = allMats.reduce((s, m) => s + Number(m.totalCost || 0), 0);
              return (
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-blue-950">
                      <th className="border border-black px-2 py-1">SIV / Voucher</th>
                      <th className="border border-black px-2 py-1">Date (E.C.)</th>
                      <th className="border border-black px-2 py-1">Lessor Name</th>
                      <th className="border border-black px-2 py-1">Plate No</th>
                      <th className="border border-black px-2 py-1">Category</th>
                      <th className="border border-black px-2 py-1">Item Description (VAT Incl.)</th>
                      <th className="border border-black px-2 py-1">Qty</th>
                      <th className="border border-black px-2 py-1">Unit Cost</th>
                      <th className="border border-black px-2 py-1">Total Cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allMats.length === 0 ? (
                      <tr><td colSpan={9} className="border border-black p-4 text-center text-gray-500">No issued materials or miscellaneous deductions recorded for this period.</td></tr>
                    ) : allMats.map((m, i) => (
                      <tr key={i}>
                        <td className="border border-black px-2 py-1">{m.sivOrVoucherNo || m.requestNo}</td>
                        <td className="border border-black px-2 py-1">{m.issueDateEth || fmtShortDate(m.issueDate)}</td>
                        <td className="border border-black px-2 py-1 font-semibold">{m.lessorName}</td>
                        <td className="border border-black px-2 py-1">{m.plateNo}</td>
                        <td className="border border-black px-2 py-1">{m.costCategory}</td>
                        <td className="border border-black px-2 py-1">{m.itemDescription}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(m.quantity)} {m.unit}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(m.unitCost)}</td>
                        <td className="border border-black px-2 py-1 text-right font-semibold">{fmtNum(m.totalCost)}</td>
                      </tr>
                    ))}
                    <tr className="bg-amber-50 font-bold">
                      <td colSpan={8} className="border border-black px-2 py-1 text-right">Total Deductible Materials & Miscellaneous Costs</td>
                      <td className="border border-black px-2 py-1 text-right text-red-700">{fmtNum(grandMat)}</td>
                    </tr>
                  </tbody>
                </table>
              );
            })()}

            {payload.kind === "SUMMARY_BY_PROJECT" && (() => {
              const byProject = new Map<string, { projectName: string; count: number; opHrs: number; gross: number; vat: number; wht: number; adv: number; net: number }>();
              payload.payments.forEach((p) => {
                const key = p.projectName || "Unassigned Project";
                const cur = byProject.get(key) || { projectName: key, count: 0, opHrs: 0, gross: 0, vat: 0, wht: 0, adv: 0, net: 0 };
                cur.count += 1;
                cur.opHrs += p.opHrs;
                cur.gross += p.workExecutedTotal;
                cur.vat += p.vatOrTotAmount;
                cur.wht += p.withholdingTax;
                cur.adv += p.advanceTaken;
                cur.net += p.netPayment;
                byProject.set(key, cur);
              });
              const rows = Array.from(byProject.values());
              return (
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-blue-950">
                      <th className="border border-black px-2 py-1 text-left">Project Name</th>
                      <th className="border border-black px-2 py-1">Machines</th>
                      <th className="border border-black px-2 py-1">Op Hrs</th>
                      <th className="border border-black px-2 py-1">Work Executed</th>
                      <th className="border border-black px-2 py-1">Advance Ded.</th>
                      <th className="border border-black px-2 py-1">VAT / TOT</th>
                      <th className="border border-black px-2 py-1">2% WHT</th>
                      <th className="border border-black px-2 py-1">Net Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.projectName}>
                        <td className="border border-black px-2 py-1 font-semibold">{r.projectName}</td>
                        <td className="border border-black px-2 py-1 text-center">{r.count}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(r.opHrs)}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(r.gross)}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(r.adv)}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(r.vat)}</td>
                        <td className="border border-black px-2 py-1 text-right">{fmtNum(r.wht)}</td>
                        <td className="border border-black px-2 py-1 text-right font-bold">{fmtNum(r.net)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
            })()}

            {(payload.kind === "PAYMENT_ALL" ||
              payload.kind === "HAND_OVER_SHEET" ||
              payload.kind === "SUMMARY_FOR_POSTING" ||
              payload.kind === "SUMMARY_FOR_APPROVAL") && (() => {
              const totals = payload.payments.reduce(
                (acc, p) => ({
                  gross: acc.gross + p.workExecutedTotal,
                  adv: acc.adv + p.advanceTaken,
                  vat: acc.vat + p.vatOrTotAmount,
                  invFrom: acc.invFrom + p.invoiceFromCustomer,
                  wht: acc.wht + p.withholdingTax,
                  invTo: acc.invTo + p.invoiceToCustomer,
                  net: acc.net + p.netPayment,
                }),
                { gross: 0, adv: 0, vat: 0, invFrom: 0, wht: 0, invTo: 0, net: 0 }
              );
              return (
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-100 text-blue-950">
                      <th className="border border-black px-1.5 py-1">#</th>
                      <th className="border border-black px-1.5 py-1">Lessor Name</th>
                      <th className="border border-black px-1.5 py-1">TIN</th>
                      <th className="border border-black px-1.5 py-1">Plate / Equip</th>
                      <th className="border border-black px-1.5 py-1">Project</th>
                      {payload.kind === "HAND_OVER_SHEET" ? (
                        <>
                          <th className="border border-black px-1.5 py-1">Req / CPV No</th>
                          <th className="border border-black px-1.5 py-1">Net Payment</th>
                          <th className="border border-black px-1.5 py-1">Received By & Sign</th>
                        </>
                      ) : (
                        <>
                          <th className="border border-black px-1.5 py-1">Work Exec.</th>
                          <th className="border border-black px-1.5 py-1">Advance</th>
                          <th className="border border-black px-1.5 py-1">VAT/TOT</th>
                          <th className="border border-black px-1.5 py-1">Inv. From Cust.</th>
                          <th className="border border-black px-1.5 py-1">2% WHT</th>
                          <th className="border border-black px-1.5 py-1">Mat./Misc</th>
                          <th className="border border-black px-1.5 py-1">Net Payment</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {payload.payments.map((p, idx) => (
                      <tr key={p.id}>
                        <td className="border border-black px-1.5 py-1 text-center">{idx + 1}</td>
                        <td className="border border-black px-1.5 py-1 font-semibold">{p.lessorName}</td>
                        <td className="border border-black px-1.5 py-1">{p.tinNo || "—"}</td>
                        <td className="border border-black px-1.5 py-1">{p.plateNo} ({p.equipType})</td>
                        <td className="border border-black px-1.5 py-1">{p.projectName || "—"}</td>
                        {payload.kind === "HAND_OVER_SHEET" ? (
                          <>
                            <td className="border border-black px-1.5 py-1">{p.cpvNo || p.requestNo}</td>
                            <td className="border border-black px-1.5 py-1 text-right font-bold">{fmtNum(p.netPayment)}</td>
                            <td className="border border-black px-1.5 py-3 w-40" />
                          </>
                        ) : (
                          <>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.workExecutedTotal)}</td>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.advanceTaken)}</td>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.vatOrTotAmount)}</td>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.invoiceFromCustomer)}</td>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.withholdingTax)}</td>
                            <td className="border border-black px-1.5 py-1 text-right">{fmtNum(p.invoiceToCustomer)}</td>
                            <td className="border border-black px-1.5 py-1 text-right font-bold text-red-700">{fmtNum(p.netPayment)}</td>
                          </>
                        )}
                      </tr>
                    ))}
                    <tr className="bg-amber-50 font-bold">
                      <td colSpan={5} className="border border-black px-2 py-1 text-right">Grand Total</td>
                      {payload.kind === "HAND_OVER_SHEET" ? (
                        <>
                          <td className="border border-black px-1.5 py-1" />
                          <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totals.net)}</td>
                          <td className="border border-black px-1.5 py-1" />
                        </>
                      ) : (
                        <>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.gross)}</td>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.adv)}</td>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.vat)}</td>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.invFrom)}</td>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.wht)}</td>
                          <td className="border border-black px-1.5 py-1 text-right">{fmtNum(totals.invTo)}</td>
                          <td className="border border-black px-1.5 py-1 text-right text-red-700">{fmtNum(totals.net)}</td>
                        </>
                      )}
                    </tr>
                  </tbody>
                </table>
              );
            })()}

            <div className="grid grid-cols-3 gap-6 pt-6 text-xs">
              {[
                { role: "Checked by", val: payload.checkedBy },
                { role: "Approved by", val: payload.approvedBy },
                { role: "Authorized by (Posted by)", val: payload.authorizedBy },
              ].map((s) => (
                <div key={s.role}>
                  <div className="font-bold text-blue-950">{s.role}</div>
                  <div className="border border-black px-2 py-1 mt-1 min-h-6">{s.val || ""}</div>
                  <div className="border border-black h-10 mt-1" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
