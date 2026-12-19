"use client";

import React, { useState, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import ExcelJS from "exceljs";
import {
  FileSpreadsheet,
  Upload,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  Users,
} from "lucide-react";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import { parseExcelOrCsvRows } from "@/lib/excelImportUtils";
import { importEmployeesFromExcel } from "../actions";
import type {
  EmployeeExcelImportRow,
  EmployeeExcelImportResult,
} from "../importTypes";

interface ParsedRowPreview {
  row: EmployeeExcelImportRow;
  valid: boolean;
  issue?: string;
}

function parseEmploymentType(
  raw: string,
  fallback: "PERMANENT" | "TEMPORARY"
): "PERMANENT" | "TEMPORARY" | "APPRENTICE" {
  const s = (raw || "").trim().toUpperCase();
  if (!s) return fallback;
  if (s.includes("CONTRACT") || s.includes("TEMP") || s.includes("FIXED") || s === "CONT") {
    return "TEMPORARY";
  }
  if (s.includes("APPRENTICE") || s.includes("INTERN")) {
    return "APPRENTICE";
  }
  if (s.includes("PERM") || s.includes("FULL")) {
    return "PERMANENT";
  }
  return fallback;
}

function parseBoolFlag(raw: string): boolean {
  const s = (raw || "").trim().toLowerCase();
  return s === "true" || s === "yes" || s === "1" || s === "exempt";
}

export function ImportEmployeesExcelModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [defaultEmploymentType, setDefaultEmploymentType] = useState<"PERMANENT" | "TEMPORARY">("PERMANENT");
  const [duplicateMode, setDuplicateMode] = useState<"SKIP" | "UPDATE">("SKIP");
  const [fileName, setFileName] = useState<string>("");
  const [parsedRows, setParsedRows] = useState<ParsedRowPreview[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<EmployeeExcelImportResult | null>(null);

  const summary = useMemo(() => {
    const valid = parsedRows.filter((p) => p.valid);
    const invalid = parsedRows.filter((p) => !p.valid);
    const perm = valid.filter((p) => p.row.employmentType === "PERMANENT").length;
    const contract = valid.filter((p) => p.row.employmentType === "TEMPORARY").length;
    const apprentice = valid.filter((p) => p.row.employmentType === "APPRENTICE").length;
    return {
      total: parsedRows.length,
      validCount: valid.length,
      invalidCount: invalid.length,
      permCount: perm,
      contractCount: contract,
      apprenticeCount: apprentice,
    };
  }, [parsedRows]);

  const handleDownloadTemplate = async () => {
    const wb = new ExcelJS.Workbook();
    wb.creator = "TNT Construction ERP";
    const ws = wb.addWorksheet("Employees Import Template");

    const columns = [
      { header: "Employee Code", key: "employeeCode", width: 16 },
      { header: "First Name*", key: "firstName", width: 16 },
      { header: "Last Name*", key: "lastName", width: 18 },
      { header: "Amharic Full Name", key: "nameAmharic", width: 22 },
      { header: "Employment Type* (PERMANENT / CONTRACT)", key: "employmentType", width: 32 },
      { header: "Department*", key: "department", width: 28 },
      { header: "Position*", key: "position", width: 24 },
      { header: "Basic Salary (ETB)*", key: "basicSalary", width: 18 },
      { header: "Hire Date (YYYY-MM-DD)", key: "hireDate", width: 20 },
      { header: "Date of Birth (YYYY-MM-DD)", key: "dateOfBirth", width: 22 },
      { header: "Gender (MALE/FEMALE)", key: "gender", width: 18 },
      { header: "Location", key: "location", width: 28 },
      { header: "Project Code", key: "projectCode", width: 15 },
      { header: "Division", key: "division", width: 28 },
      { header: "Grade", key: "grade", width: 14 },
      { header: "Scale", key: "scale", width: 12 },
      { header: "TIN Number", key: "tinNumber", width: 16 },
      { header: "Pension ID", key: "pensionId", width: 16 },
      { header: "Employee Pension %", key: "empPensionRate", width: 18 },
      { header: "Company Pension %", key: "orgPensionRate", width: 18 },
      { header: "Retirement Age", key: "retirementAge", width: 15 },
      { header: "Pension Exempt (YES/NO)", key: "isPensionExempt", width: 20 },
      { header: "Bank Account", key: "bankAccount", width: 24 },
      { header: "Education Level", key: "educationLevel", width: 18 },
      { header: "Field of Study", key: "fieldOfStudy", width: 20 },
      { header: "Emergency Contact", key: "emergencyContact", width: 26 },
    ];
    ws.columns = columns;

    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D4ED8" },
    };

    ws.addRow({
      employeeCode: "EMP-3001",
      firstName: "Bereket",
      lastName: "Tilahun",
      nameAmharic: "በረከት ጥላሁን",
      employmentType: "PERMANENT",
      department: "Civil Engineering & Technical Office",
      position: "Senior Structural Engineer",
      basicSalary: 42000,
      hireDate: "2026-12-01",
      dateOfBirth: "1990-05-14",
      gender: "MALE",
      location: "Addis Ababa Head Office",
      projectCode: "",
      division: "Engineering & Project Delivery Division",
      grade: "GRADE-X",
      scale: "Step 2",
      tinNumber: "0049102938",
      pensionId: "PEN-3001",
      empPensionRate: 7,
      orgPensionRate: 11,
      retirementAge: 60,
      isPensionExempt: "NO",
      bankAccount: "CBE-100029384712",
      educationLevel: "MSc Degree",
      fieldOfStudy: "Structural Engineering",
      emergencyContact: "Selam Tilahun (0911-223344)",
    });

    ws.addRow({
      employeeCode: "EMP-3002",
      firstName: "Hanna",
      lastName: "Girma",
      nameAmharic: "ሃና ግርማ",
      employmentType: "CONTRACT",
      department: "Construction Management & Field Engineering",
      position: "Site Quantity Surveyor",
      basicSalary: 28500,
      hireDate: "2026-12-10",
      dateOfBirth: "1994-09-22",
      gender: "FEMALE",
      location: "Bishoftu Ethiopian Airlines 340 Villa Site",
      projectCode: "0096",
      division: "Engineering & Project Delivery Division",
      grade: "GRADE-VIII",
      scale: "Step 1",
      tinNumber: "0058192044",
      pensionId: "",
      empPensionRate: 7,
      orgPensionRate: 11,
      retirementAge: 60,
      isPensionExempt: "NO",
      bankAccount: "CBE-100059102834",
      educationLevel: "BSc Degree",
      fieldOfStudy: "COTM",
      emergencyContact: "Girma Bekele (0912-887766)",
    });

    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "TNT_Permanent_Contract_Employees_Template.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  };

  const mapRawRecordToPreview = (
    rawMap: Record<string, string>,
    rowNumber: number,
    fallbackEmpType: "PERMANENT" | "TEMPORARY"
  ): ParsedRowPreview => {
    const pick = (...keys: string[]) => {
      for (const k of keys) {
        if (rawMap[k] !== undefined && rawMap[k] !== "") return rawMap[k];
      }
      return "";
    };

    let firstName = pick("first_name", "firstname", "given_name");
    let lastName = pick("last_name", "lastname", "father_name", "surname", "family_name");
    const fullName = pick("full_name", "fullname", "employee_name", "name");
    if ((!firstName || !lastName) && fullName) {
      const parts = fullName.trim().split(/\s+/);
      if (!firstName) firstName = parts[0] || "";
      if (!lastName) lastName = parts.slice(1).join(" ") || parts[0] || "";
    }

    const department = pick("department", "dept", "department_name") || "Site Operations";
    const position = pick("position", "job_title", "role", "title");
    const salaryRaw = pick("basic_salary_etb", "basic_salary", "salary", "monthly_salary").replace(/,/g, "");
    const basicSalary = parseFloat(salaryRaw);

    const empTypeRaw = pick("employment_type_permanent_contract", "employment_type", "contract_type", "type");
    const employmentType = parseEmploymentType(empTypeRaw, fallbackEmpType);

    const empRateRaw = pick("employee_pension", "employee_pension_rate", "emp_pension");
    const orgRateRaw = pick("company_pension", "employer_pension", "employer_pension_rate", "org_pension");
    const retAgeRaw = pick("retirement_age", "retire_age");
    const isExemptRaw = pick("pension_exempt_yes_no", "is_pension_exempt", "pension_exempt");

    const row: EmployeeExcelImportRow = {
      rowNumber,
      employeeCode: pick("employee_code", "emp_code", "code", "id_no") || undefined,
      firstName,
      lastName,
      nameAmharic: pick("amharic_full_name", "name_amharic", "amharic_name") || null,
      gender: pick("gender_male_female", "gender", "sex") || "MALE",
      dateOfBirth: pick("date_of_birth_yyyy_mm_dd", "date_of_birth", "dob", "birth_date") || null,
      hireDate: pick("hire_date_yyyy_mm_dd", "hire_date", "employment_date", "joined_date") || null,
      division: pick("division", "corporate_division") || null,
      department,
      position,
      employmentType,
      basicSalary: Number.isFinite(basicSalary) ? basicSalary : 0,
      location: pick("location", "work_location", "site") || null,
      projectCodeOrName: pick("project_code", "project", "project_name") || null,
      grade: pick("grade", "salary_grade") || null,
      scale: pick("scale", "step") || null,
      tinNumber: pick("tin_number", "tin", "morev_tin") || null,
      pensionId: pick("pension_id", "poepa_id", "poepa_pension_id") || null,
      bankAccount: pick("bank_account", "account_no", "bank_account_no") || null,
      educationLevel: pick("education_level", "education") || null,
      fieldOfStudy: pick("field_of_study", "major") || null,
      emergencyContact: pick("emergency_contact", "contact") || null,
      isPensionExempt: isExemptRaw ? parseBoolFlag(isExemptRaw) : false,
      employeePensionRate: empRateRaw !== "" ? parseFloat(empRateRaw) : 7,
      employerPensionRate: orgRateRaw !== "" ? parseFloat(orgRateRaw) : 11,
      retirementAge: retAgeRaw !== "" ? parseInt(retAgeRaw, 10) : 60,
    };

    if (!firstName || !lastName) {
      return { row, valid: false, issue: "Missing First/Last Name" };
    }
    if (!position) {
      return { row, valid: false, issue: "Missing Position / Job Title" };
    }
    if (!Number.isFinite(basicSalary) || basicSalary < 0) {
      return { row, valid: false, issue: "Invalid Basic Salary" };
    }

    return { row, valid: true };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setResult(null);
    setFileName(file.name);

    try {
      const rawRows = await parseExcelOrCsvRows(file);
      const previews = rawRows.map(({ rowNumber, data }) =>
        mapRawRecordToPreview(data, rowNumber, defaultEmploymentType)
      );
      setParsedRows(previews);
    } catch (err: any) {
      console.error("Failed parsing Excel:", err);
      setParseError(
        err?.message || "Could not read file. Ensure it is a valid .xlsx or .csv workbook."
      );
      setParsedRows([]);
    }
  };

  const handleImport = () => {
    const validRows = parsedRows.filter((p) => p.valid).map((p) => p.row);
    if (!validRows.length) return;

    startTransition(async () => {
      const res = await importEmployeesFromExcel({
        rows: validRows,
        duplicateMode,
      });
      setResult(res);
      if (res.importedCount + res.updatedCount > 0) {
        router.refresh();
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsOpen(true);
          setResult(null);
          setParseError(null);
        }}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
      >
        <FileSpreadsheet className="w-4 h-4" />
        <span>Import Excel (Permanent / Contract)</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 space-y-5 my-8 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 rounded-xl">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white">
                    Bulk Import Permanent &amp; Contract Employees via Excel
                  </h3>
                  <p className="text-xs text-gray-500">
                    Upload `.xlsx` or `.csv` rosters for Permanent (`PERMANENT`) and Contract (`TEMPORARY`) employees with live validation.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Template & Settings Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-gray-50 dark:bg-slate-800/50 p-4 rounded-xl border border-gray-200 dark:border-slate-800">
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                  Default Type (if column omitted)
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  value={defaultEmploymentType}
                  onChange={(v) => setDefaultEmploymentType((v as "PERMANENT" | "TEMPORARY") || "PERMANENT")}
                  options={[
                    { value: "PERMANENT", label: "PERMANENT (Permanent Staff)" },
                    { value: "TEMPORARY", label: "CONTRACT / TEMPORARY (Contract Staff)" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-gray-500 mb-1">
                  Existing Employee Code Rule
                </label>
                <SearchableSelect
                  size="sm"
                  clearable={false}
                  value={duplicateMode}
                  onChange={(v) => setDuplicateMode((v as "SKIP" | "UPDATE") || "SKIP")}
                  options={[
                    { value: "SKIP", label: "Skip Existing Codes" },
                    { value: "UPDATE", label: "Update Matching Employees" },
                  ]}
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Sample .xlsx Template
                </button>
              </div>
            </div>

            {/* File Dropzone */}
            <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-2xl p-6 text-center hover:border-emerald-500 transition-colors cursor-pointer bg-white dark:bg-slate-950/30">
              <Upload className="w-7 h-7 text-emerald-600" />
              <div className="text-xs font-bold text-gray-800 dark:text-gray-200">
                {fileName ? `Loaded: ${fileName}` : "Click to choose Excel (.xlsx) or CSV (.csv) file"}
              </div>
              <div className="text-[11px] text-gray-500">
                Accepts Permanent (`PERMANENT`), Contract (`CONTRACT` / `TEMPORARY`), and Apprentice rows in one sheet
              </div>
              <input
                type="file"
                accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {parseError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{parseError}</span>
              </div>
            )}

            {result && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                  result.success
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
                    : "bg-rose-50 border-rose-200 text-rose-800"
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {result.message}
                </div>
                {result.errors.length > 0 && (
                  <ul className="list-disc pl-5 text-[11px] space-y-0.5 pt-1">
                    {result.errors.slice(0, 8).map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Preview Table */}
            {parsedRows.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold">
                      Parsed: {summary.total}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold">
                      Permanent: {summary.permCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 font-bold">
                      Contract: {summary.contractCount}
                    </span>
                    {summary.invalidCount > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold">
                        Errors: {summary.invalidCount}
                      </span>
                    )}
                  </div>
                </div>

                <div className="max-h-64 overflow-auto border border-gray-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-gray-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-gray-500 sticky top-0">
                      <tr>
                        <th className="py-2 px-3">Row</th>
                        <th className="py-2 px-3">Code</th>
                        <th className="py-2 px-3">Employee Name</th>
                        <th className="py-2 px-3">Type</th>
                        <th className="py-2 px-3">Department / Position</th>
                        <th className="py-2 px-3 text-right">Basic Salary</th>
                        <th className="py-2 px-3 text-center">Pension %</th>
                        <th className="py-2 px-3">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {parsedRows.slice(0, 60).map(({ row, valid, issue }) => (
                        <tr key={row.rowNumber} className={!valid ? "bg-rose-50/50" : ""}>
                          <td className="py-1.5 px-3 font-mono">{row.rowNumber}</td>
                          <td className="py-1.5 px-3 font-mono">{row.employeeCode || "Auto"}</td>
                          <td className="py-1.5 px-3 font-semibold">
                            {row.firstName} {row.lastName}
                          </td>
                          <td className="py-1.5 px-3">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                row.employmentType === "PERMANENT"
                                  ? "bg-blue-100 text-blue-800"
                                  : row.employmentType === "TEMPORARY"
                                  ? "bg-purple-100 text-purple-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {row.employmentType === "TEMPORARY" ? "CONTRACT" : row.employmentType}
                            </span>
                          </td>
                          <td className="py-1.5 px-3">
                            {row.department} • {row.position}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono">
                            {row.basicSalary.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-1.5 px-3 text-center font-mono">
                            {row.isPensionExempt
                              ? "Exempt"
                              : `${row.employeePensionRate ?? 7}%/${row.employerPensionRate ?? 11}%`}
                          </td>
                          <td className="py-1.5 px-3">
                            {valid ? (
                              <span className="text-emerald-600 font-bold">Ready</span>
                            ) : (
                              <span className="text-rose-600 font-bold">{issue}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={isPending || summary.validCount === 0}
                onClick={handleImport}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
              >
                <Users className="w-4 h-4" />
                {isPending
                  ? "Importing Employees..."
                  : `Import ${summary.validCount} Valid Employee(s)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
