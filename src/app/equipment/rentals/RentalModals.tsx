"use client";

import React, { useState, useMemo, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Printer,
  FileText,
  Lock,
  DollarSign,
  Calendar,
  Truck,
  Fuel,
  ShieldCheck,
  Building,
  UserCheck,
  AlertCircle,
  Clock,
  Gauge,
  Percent,
  TrendingDown,
  CheckCircle,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Search,
  Eye,
  Edit3,
  Trash2,
  Loader2,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import {
  createRentalAgreement,
  issueEquipmentPaymentCertificate,
  getShiftLogsForAgreementPeriod,
  updateRentalAgreement,
  deleteRentalAgreement,
  deleteEquipmentPaymentCertificate,
} from "./actions";
import { SearchableSelect, SelectOption } from "@/components/common/SearchableSelect";

export interface ProjectOption {
  id: string;
  code: string;
  name: string;
  location?: string | null;
}

export interface EquipmentOption {
  id: string;
  equipmentCode: string;
  name: string;
  plateNumber?: string | null;
  category: string;
}

export interface SerializedRentalAgreement {
  id: string;
  agreementNo: string;
  agreementDate: string;
  agreementDateEth: string;
  agreementType: string;
  vendorOrCustomerName: string;
  vendorOrCustomerTin?: string | null;
  licenseNumber?: string | null;
  contactPhone?: string | null;
  contactPerson?: string | null;
  bankName?: string | null;
  bankAccount?: string | null;
  location?: string | null;
  projectId?: string | null;
  project?: ProjectOption | null;
  equipmentId?: string | null;
  equipment?: EquipmentOption | null;
  equipmentName: string;
  equipmentCode?: string | null;
  plateNumber?: string | null;
  chassisNo?: string | null;
  category?: string | null;
  fuelMode: string;
  operatorIncluded: boolean;
  operatorName?: string | null;
  agreedHourlyRate: number;
  agreedDailyRate?: number | null;
  minMonthlyHours?: number | null;
  overtimeMultiplier?: number | null;
  advancePaymentAmount: number;
  advanceRecoveryRatePercent: number;
  advanceRecoveredAmount: number;
  mobilizationFee?: number | null;
  demobilizationFee?: number | null;
  vatRate: number;
  whtRate: number;
  status: string;
  startDate: string;
  endDate?: string | null;
  termsAndConditions?: string | null;
  preparedBy: string;
  approvedBy?: string | null;
  createdAt: string;
  paymentCertificates?: SerializedPaymentCertificate[];
}

export interface SerializedPaymentCertificate {
  id: string;
  certificateNo: string;
  certificateDate: string;
  certificateDateEth: string;
  agreementId: string;
  agreement?: SerializedRentalAgreement | null;
  periodStart: string;
  periodEnd: string;
  openingSmu: number;
  closingSmu: number;
  totalHours: number;
  workingHours: number;
  idleHours: number;
  breakdownHours: number;
  agreedHourlyRate: number;
  grossAmount: number;
  advanceBalanceBefore: number;
  advanceRecoveryRatePercent: number;
  advanceRecoveryAmount: number;
  advanceBalanceAfter: number;
  fuelDeductions: number;
  fuelLitersSupplied?: number | null;
  otherDeductions: number;
  deductionRemarks?: string | null;
  netBeforeTax: number;
  vatRate: number;
  vatAmount: number;
  whtRate: number;
  whtAmount: number;
  netPayable: number;
  status: string;
  timekeeperName?: string | null;
  residentEngineerName?: string | null;
  approvedByName?: string | null;
  remarks?: string | null;
  paymentVoucherId?: string | null;
  createdAt: string;
}

// ==========================================
// 1. NEW RENTAL AGREEMENT MODAL (Model ERA-01)
// ==========================================
interface NewRentalAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectOption[];
  availableEquipment: EquipmentOption[];
  onSuccess?: () => void;
}

export function NewRentalAgreementModal({
  isOpen,
  onClose,
  projects,
  availableEquipment,
  onSuccess,
}: NewRentalAgreementModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [agreementType, setAgreementType] = useState<"HIRED_IN" | "HIRED_OUT">("HIRED_IN");
  const [vendorOrCustomerName, setVendorOrCustomerName] = useState("");
  const [vendorOrCustomerTin, setVendorOrCustomerTin] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [bankName, setBankName] = useState("Commercial Bank of Ethiopia");
  const [bankAccount, setBankAccount] = useState("");
  const [location, setLocation] = useState("");

  const [projectId, setProjectId] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [equipmentName, setEquipmentName] = useState("");
  const [equipmentCode, setEquipmentCode] = useState("");
  const [plateNumber, setPlateNumber] = useState("");
  const [category, setCategory] = useState("Excavator");
  const [fuelMode, setFuelMode] = useState<"DRY_LEASE" | "WET_LEASE">("DRY_LEASE");
  const [operatorIncluded, setOperatorIncluded] = useState(true);
  const [operatorName, setOperatorName] = useState("");

  // Rates & Advance Payment
  const [agreedHourlyRate, setAgreedHourlyRate] = useState<number | "">(2800);
  const [agreedDailyRate, setAgreedDailyRate] = useState<number | "">("");
  const [minMonthlyHours, setMinMonthlyHours] = useState<number | "">(150);
  const [advancePaymentAmount, setAdvancePaymentAmount] = useState<number | "">(250000);
  const [advanceRecoveryRatePercent, setAdvanceRecoveryRatePercent] = useState<number | "">(20.0);
  const [mobilizationFee, setMobilizationFee] = useState<number | "">("");

  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [termsAndConditions, setTermsAndConditions] = useState(
    "Standard Ethiopian Commercial Equipment Rental Agreement. Dry lease fuel supplied by hirer; routine greasing and daily operator maintenance by lessor. Advance payment recovered at 20% on each payment certificate until fully amortized."
  );

  const projectOptions: SelectOption[] = useMemo(() => [
    {
      value: "",
      label: "-- No Specific Project / Head Office Fleet --",
      badge: "HQ",
      badgeColor: "slate",
    },
    ...projects.map((p) => ({
      value: p.id,
      label: `[${p.code}] ${p.name}`,
      badge: p.code,
      badgeColor: "emerald" as const,
    })),
  ], [projects]);

  const equipmentOptions: SelectOption[] = useMemo(() => [
    {
      value: "",
      label: "-- Manual Entry / External Rental Asset --",
      badge: "External",
      badgeColor: "slate",
    },
    ...availableEquipment.map((eq) => ({
      value: eq.id,
      label: `${eq.equipmentCode} - ${eq.name} (${eq.plateNumber || "No Plate"})`,
      subLabel: `Category: ${eq.category}`,
      badge: eq.category,
      badgeColor: "blue" as const,
    })),
  ], [availableEquipment]);

  const handleSelectExistingEquipment = (eqId: string) => {
    setEquipmentId(eqId);
    if (!eqId) return;
    const found = availableEquipment.find((e) => e.id === eqId);
    if (found) {
      setEquipmentName(found.name);
      setEquipmentCode(found.equipmentCode);
      setPlateNumber(found.plateNumber || "");
      setCategory(found.category);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!vendorOrCustomerName.trim()) {
      setErrorMsg("Please provide Vendor/Lessor or Customer Name.");
      return;
    }
    if (!equipmentName.trim()) {
      setErrorMsg("Please provide Machinery/Equipment Name.");
      return;
    }
    if (!agreedHourlyRate || Number(agreedHourlyRate) <= 0) {
      setErrorMsg("Agreed Hourly Rate must be greater than zero.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createRentalAgreement({
        agreementType,
        vendorOrCustomerName,
        vendorOrCustomerTin,
        licenseNumber,
        contactPhone,
        contactPerson,
        bankName,
        bankAccount,
        location,
        projectId: projectId || undefined,
        equipmentId: equipmentId || undefined,
        equipmentName,
        equipmentCode,
        plateNumber,
        category,
        fuelMode,
        operatorIncluded,
        operatorName,
        agreedHourlyRate: Number(agreedHourlyRate),
        agreedDailyRate: agreedDailyRate ? Number(agreedDailyRate) : undefined,
        minMonthlyHours: minMonthlyHours ? Number(minMonthlyHours) : undefined,
        advancePaymentAmount: advancePaymentAmount ? Number(advancePaymentAmount) : 0,
        advanceRecoveryRatePercent: advanceRecoveryRatePercent ? Number(advanceRecoveryRatePercent) : 20.0,
        mobilizationFee: mobilizationFee ? Number(mobilizationFee) : undefined,
        startDate,
        endDate: endDate || undefined,
        termsAndConditions,
        preparedBy: "Equipment & Commercial Administration",
      });

      if (!res.success) {
        setErrorMsg(res.error || "Failed to create agreement.");
        return;
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                New Equipment Rental Agreement (የማሽነሪ ኪራይ ውል ስምምነት)
              </h2>
              <p className="text-xs text-slate-400">
                Model ERA-01 • Contractual Rate Lock & Advance Payment Amortization Engine
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Agreement Scope & Type */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-500" /> 1. Agreement Role & Classification
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Agreement Role / Type *
                </label>
                <select
                  value={agreementType}
                  onChange={(e) => setAgreementType(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                >
                  <option value="HIRED_IN">HIRED-IN (Renting from External Lessor / Vendor)</option>
                  <option value="HIRED_OUT">HIRED-OUT (Leasing our Equipment to Client/Subcontractor)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Project Site
                </label>
                <SearchableSelect
                  value={projectId}
                  onChange={setProjectId}
                  options={projectOptions}
                  placeholder="Select or search project site..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Site / Work Location
                </label>
                <input
                  type="text"
                  placeholder="e.g. Awash River Bridge Site, Km 42"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Counterparty Information */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <Building className="w-4 h-4 text-blue-500" /> 2. Lessor / Vendor Counterparty Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Vendor / Lessor Trade Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Afro-Tsion Plant Hire Plc / Alemayehu Machinery"
                  value={vendorOrCustomerName}
                  onChange={(e) => setVendorOrCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Lessor TIN (Tax ID No.)
                </label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="10-digit TIN (e.g. 0048291045)"
                  value={vendorOrCustomerTin}
                  onChange={(e) => setVendorOrCustomerTin(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Business License No.
                </label>
                <input
                  type="text"
                  placeholder="e.g. AA/B/14/029/98"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  placeholder="+251 91 123 4567"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Authorized Contact Person
                </label>
                <input
                  type="text"
                  placeholder="Ato Kebede Tesfaye"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Disbursement Bank
                </label>
                <input
                  type="text"
                  placeholder="Commercial Bank of Ethiopia"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Bank Account Number
                </label>
                <input
                  type="text"
                  placeholder="1000123456789"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Machinery Specifications & Operation Mode */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-500" /> 3. Machinery Specifications & Operating Mode
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {availableEquipment.length > 0 && (
                <div className="md:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link to Company Asset (Optional)
                  </label>
                  <SearchableSelect
                    value={equipmentId}
                    onChange={handleSelectExistingEquipment}
                    options={equipmentOptions}
                    placeholder="Search company machine by code, name, or plate..."
                  />
                </div>
              )}

              <div className={availableEquipment.length > 0 ? "md:col-span-2" : "md:col-span-2"}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Machine Make & Model *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Caterpillar 336D Hydraulic Excavator"
                  value={equipmentName}
                  onChange={(e) => setEquipmentName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Plate / Serial Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. 3-ET-A48291"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Machinery Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Excavator">Excavator</option>
                  <option value="Bulldozer">Bulldozer</option>
                  <option value="Wheel Loader">Wheel Loader</option>
                  <option value="Motor Grader">Motor Grader</option>
                  <option value="Dump Truck">Dump Truck</option>
                  <option value="Vibratory Roller">Vibratory Roller</option>
                  <option value="Mobile Crane">Mobile Crane</option>
                  <option value="Concrete Pump">Concrete Pump</option>
                  <option value="Generator">Generator</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fuel Provision Mode *
                </label>
                <select
                  value={fuelMode}
                  onChange={(e) => setFuelMode(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="DRY_LEASE">DRY LEASE (Fuel supplied by Contractor / Hirer)</option>
                  <option value="WET_LEASE">WET LEASE (Fuel supplied by Lessor / Included)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Operator Assignment
                </label>
                <div className="flex items-center gap-2 mt-2">
                  <input
                    type="checkbox"
                    id="opInc"
                    checked={operatorIncluded}
                    onChange={(e) => setOperatorIncluded(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="opInc" className="text-xs text-slate-700 dark:text-slate-300">
                    Operator provided by Lessor
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Contractual Rate & Advance Payment Terms (CRITICAL) */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4 bg-amber-50/50 dark:bg-amber-950/20 p-4 rounded-xl border border-amber-200 dark:border-amber-900/40">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 mb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" /> 4. Contract Rate Lock & Advance Payment Amortization Terms
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">
              Note: The agreed hourly rate specified here is <strong>legally locked</strong> and will be automatically enforced on all subsequent Equipment Payment Certificates (Model EPC-01). The advance payment will be systematically recovered at the designated rate on each billing run.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 dark:text-white mb-1 flex items-center gap-1">
                  Agreed Hourly Rate (ETB/hr) * <Lock className="w-3 h-3 text-amber-600" />
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    placeholder="2800.00"
                    value={agreedHourlyRate}
                    onChange={(e) => setAgreedHourlyRate(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full pl-3 pr-12 py-2 text-sm font-bold font-mono rounded-lg border-2 border-amber-400 dark:border-amber-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ETB
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Advance Payment (ETB)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="250000.00"
                    value={advancePaymentAmount}
                    onChange={(e) => setAdvancePaymentAmount(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full pl-3 pr-12 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    ETB
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Advance Recovery Rate (%) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="100"
                    required
                    placeholder="20.0"
                    value={advanceRecoveryRatePercent}
                    onChange={(e) => setAdvanceRecoveryRatePercent(e.target.value === "" ? "" : parseFloat(e.target.value))}
                    className="w-full pl-3 pr-8 py-2 text-xs font-mono font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    %
                  </span>
                </div>
                <span className="text-[10px] text-slate-500">Deducted from gross of each EPC</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Min. Monthly Guaranteed Hours
                </label>
                <input
                  type="number"
                  placeholder="150"
                  value={minMonthlyHours}
                  onChange={(e) => setMinMonthlyHours(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mobilization Fee (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={mobilizationFee}
                  onChange={(e) => setMobilizationFee(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Agreement Start Date *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Expected End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Statutory Tax Rates
                </label>
                <div className="flex items-center gap-2 mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <span className="px-2 py-0.5 bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 rounded">
                    VAT: 15%
                  </span>
                  <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 rounded">
                    WHT: 3% (Art. 92)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: Terms and Conditions */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Terms, Conditions & Special Covenants
            </label>
            <textarea
              rows={3}
              value={termsAndConditions}
              onChange={(e) => setTermsAndConditions(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              {isSubmitting ? "Generating Contract..." : "Register Rental Agreement (ERA-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 2. ISSUE PAYMENT CERTIFICATE MODAL (Model EPC-01)
// ==========================================
interface IssuePaymentCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  agreements: SerializedRentalAgreement[];
  preselectedAgreementId?: string;
  onSuccess?: () => void;
}

export function IssuePaymentCertificateModal({
  isOpen,
  onClose,
  agreements,
  preselectedAgreementId,
  onSuccess,
}: IssuePaymentCertificateModalProps) {
  const [selectedAgreementId, setSelectedAgreementId] = useState(
    preselectedAgreementId || (agreements[0]?.id ?? "")
  );

  useEffect(() => {
    if (preselectedAgreementId) {
      setSelectedAgreementId(preselectedAgreementId);
    }
  }, [preselectedAgreementId]);

  const agreementOptions: SelectOption[] = useMemo(() => agreements.map((a) => ({
    value: a.id,
    label: `${a.agreementNo} - ${a.equipmentName} (${a.plateNumber || "No Plate"})`,
    subLabel: `${a.agreementType === "HIRED_IN" ? "Lessor" : "Client"}: ${a.vendorOrCustomerName} • Rate: ${Number(a.agreedHourlyRate).toLocaleString()} ETB/hr`,
    badge: a.agreementNo,
    badgeColor: (a.agreementType === "HIRED_IN" ? "purple" : "blue") as "purple" | "blue",
  })), [agreements]);

  const activeAgreement = useMemo(() => {
    return agreements.find((a) => a.id === selectedAgreementId);
  }, [agreements, selectedAgreementId]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Dates
  const [periodStart, setPeriodStart] = useState(new Date().toISOString().slice(0, 10));
  const [periodEnd, setPeriodEnd] = useState(new Date().toISOString().slice(0, 10));

  // SMU Meter Readings
  const [openingSmu, setOpeningSmu] = useState<number | "">(1250.0);
  const [closingSmu, setClosingSmu] = useState<number | "">(1370.0);
  const [workingHours, setWorkingHours] = useState<number | "">(112.0);
  const [idleHours, setIdleHours] = useState<number | "">(5.0);
  const [breakdownHours, setBreakdownHours] = useState<number | "">(3.0);

  // Operational Deductions
  const [fuelLitersSupplied, setFuelLitersSupplied] = useState<number | "">(350);
  const [fuelDeductions, setFuelDeductions] = useState<number | "">(42000); // 350 L * 120 ETB
  const [otherDeductions, setOtherDeductions] = useState<number | "">(0);
  const [deductionRemarks, setDeductionRemarks] = useState("Site diesel supplied by central depot");

  // Signatories
  const [timekeeperName, setTimekeeperName] = useState("Ato Yonas Bekele (Plant Timekeeper)");
  const [residentEngineerName, setResidentEngineerName] = useState("Eng. Dawit Haile (Resident Eng.)");
  const [approvedByName, setApprovedByName] = useState("Ato Solomon Tadesse (Project Director)");
  const [remarks, setRemarks] = useState("Certified per daily equipment shift logs and GPS telematics audit.");

  // Auto-Pull Shift Logs telemetry state
  const [isPullingLogs, setIsPullingLogs] = useState(false);
  const [pullStatus, setPullStatus] = useState<string | null>(null);

  const handleAutoPullShiftLogs = async () => {
    if (!selectedAgreementId) {
      setErrorMsg("Please select an agreement first.");
      return;
    }
    setIsPullingLogs(true);
    setPullStatus(null);
    setErrorMsg("");
    try {
      const res = await getShiftLogsForAgreementPeriod(selectedAgreementId, periodStart, periodEnd);
      if (res.success && res.data) {
        if (res.data.logCount > 0) {
          setOpeningSmu(res.data.openingSmu);
          setClosingSmu(res.data.closingSmu);
          setWorkingHours(res.data.workingHours);
          setIdleHours(res.data.idleHours);
          setBreakdownHours(res.data.breakdownHours);
          setFuelLitersSupplied(res.data.fuelLiters);
          setFuelDeductions(res.data.fuelDeductionCost);
          if (res.data.fuelCouponNos) {
            setDeductionRemarks(`Site diesel per verified coupons: ${res.data.fuelCouponNos}`);
          }
          const opStr = res.data.operators.length > 0 ? ` by ${res.data.operators.join(", ")}` : "";
          setPullStatus(
            `⚡ Successfully synchronized ${res.data.logCount} daily shift logs (${res.data.workingHours} hrs worked${opStr})!`
          );
        } else {
          setPullStatus(
            `No verified shift logs found between ${periodStart} and ${periodEnd} for this machine. You may enter SMU readings manually.`
          );
        }
      } else {
        setErrorMsg(res.error || "Failed to retrieve shift logs.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error retrieving shift logs.");
    } finally {
      setIsPullingLogs(false);
    }
  };

  // Recalculate hours when SMU changes
  const totalSmuHours = useMemo(() => {
    if (openingSmu === "" || closingSmu === "") return 0;
    return Math.max(0, Number(closingSmu) - Number(openingSmu));
  }, [openingSmu, closingSmu]);

  // Financial Computations (Strictly bound to Agreement)
  const lockedHourlyRate = activeAgreement ? Number(activeAgreement.agreedHourlyRate) : 0;
  const numWorkingHours = workingHours === "" ? 0 : Number(workingHours);
  const grossAmount = Math.round(numWorkingHours * lockedHourlyRate * 100) / 100;

  // Advance Amortization Calculation
  const totalAdvancePaid = activeAgreement ? Number(activeAgreement.advancePaymentAmount) : 0;
  const totalAdvanceRecovered = activeAgreement ? Number(activeAgreement.advanceRecoveredAmount) : 0;
  const advanceBalanceBefore = Math.max(0, totalAdvancePaid - totalAdvanceRecovered);

  const recoveryRatePercent = activeAgreement ? Number(activeAgreement.advanceRecoveryRatePercent) || 20 : 20;
  const theoreticalRecovery = Math.round(grossAmount * (recoveryRatePercent / 100) * 100) / 100;
  const advanceRecoveryAmount = Math.min(theoreticalRecovery, advanceBalanceBefore);
  const advanceBalanceAfter = Math.max(0, advanceBalanceBefore - advanceRecoveryAmount);

  // Deductions Subtotal
  const numFuelDeductions = fuelDeductions === "" ? 0 : Number(fuelDeductions);
  const numOtherDeductions = otherDeductions === "" ? 0 : Number(otherDeductions);
  const totalDeductions = advanceRecoveryAmount + numFuelDeductions + numOtherDeductions;

  // Net Before Tax
  const netBeforeTax = Math.max(0, Math.round((grossAmount - totalDeductions) * 100) / 100);

  // Statutory Ethiopian Taxes (15% VAT and 3% WHT under Proclamation No. 979/2016 Art. 92)
  const vatRate = activeAgreement ? Number(activeAgreement.vatRate) || 15 : 15;
  const vatAmount = Math.round(netBeforeTax * (vatRate / 100) * 100) / 100;

  const whtRate = activeAgreement ? Number(activeAgreement.whtRate) || 3 : 3;
  const whtAmount = Math.round(netBeforeTax * (whtRate / 100) * 100) / 100;

  // Final Net Payable to Lessor
  const netPayable = Math.round((netBeforeTax + vatAmount - whtAmount) * 100) / 100;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!selectedAgreementId) {
      setErrorMsg("Please select an active Equipment Rental Agreement.");
      return;
    }
    if (openingSmu === "" || closingSmu === "") {
      setErrorMsg("Please enter Opening and Closing SMU meter readings.");
      return;
    }
    if (Number(closingSmu) < Number(openingSmu)) {
      setErrorMsg("Closing SMU cannot be lower than Opening SMU.");
      return;
    }
    if (workingHours === "" || Number(workingHours) < 0) {
      setErrorMsg("Please specify valid billable working hours.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await issueEquipmentPaymentCertificate({
        agreementId: selectedAgreementId,
        periodStart,
        periodEnd,
        openingSmu: Number(openingSmu),
        closingSmu: Number(closingSmu),
        workingHours: Number(workingHours),
        idleHours: idleHours === "" ? 0 : Number(idleHours),
        breakdownHours: breakdownHours === "" ? 0 : Number(breakdownHours),
        fuelDeductions: numFuelDeductions,
        fuelLitersSupplied: fuelLitersSupplied === "" ? 0 : Number(fuelLitersSupplied),
        otherDeductions: numOtherDeductions,
        deductionRemarks,
        timekeeperName,
        residentEngineerName,
        approvedByName,
        remarks,
      });

      if (!res.success) {
        setErrorMsg(res.error || "Failed to issue certificate.");
        return;
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                Issue Equipment Payment Certificate (የማሽነሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ)
              </h2>
              <p className="text-xs text-slate-400">
                Model EPC-01 • Contract Rate Lock, Advance Recovery Amortization & Statutory 3% WHT
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Agreement Selection (Binds the Certificate) */}
          <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Select Governing Rental Agreement (ውል ስምምነት) *
              </label>
              <SearchableSelect
                value={selectedAgreementId}
                onChange={setSelectedAgreementId}
                options={agreementOptions}
                placeholder="Search agreement by agreement number, machine name, or vendor/customer..."
                required
              />
            </div>

            {/* Agreement Context Badge Grid */}
            {activeAgreement && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-500 block uppercase">Lessor / Vendor</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                    {activeAgreement.vendorOrCustomerName}
                  </span>
                  <span className="text-[10px] text-slate-400">TIN: {activeAgreement.vendorOrCustomerTin || "N/A"}</span>
                </div>

                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 rounded-lg border border-amber-200 dark:border-amber-900/60">
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1 uppercase font-bold">
                    <Lock className="w-3 h-3 text-amber-600" /> Contract Rate (Locked)
                  </span>
                  <span className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                    {Number(activeAgreement.agreedHourlyRate).toLocaleString()} ETB/hr
                  </span>
                  <span className="text-[10px] text-amber-700 dark:text-amber-400 block">
                    Mode: {activeAgreement.fuelMode}
                  </span>
                </div>

                <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-lg border border-indigo-200 dark:border-indigo-900/60">
                  <span className="text-[10px] text-indigo-700 dark:text-indigo-400 block uppercase font-bold">
                    Advance Payment Pool
                  </span>
                  <span className="text-sm font-extrabold text-indigo-900 dark:text-indigo-200">
                    {totalAdvancePaid.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 block">
                    Amortized: {totalAdvanceRecovered.toLocaleString()} ETB
                  </span>
                </div>

                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg border border-emerald-200 dark:border-emerald-900/60">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block uppercase font-bold">
                    Unrecovered Advance
                  </span>
                  <span className="text-sm font-extrabold text-emerald-900 dark:text-emerald-200">
                    {advanceBalanceBefore.toLocaleString()} ETB
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                    Recovery: {recoveryRatePercent}% per cert
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Billing Period & Hour Meter (SMU) Tracking */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-blue-500" /> 2. Period & Service Meter Unit (SMU) Hours
              </h3>
              <button
                type="button"
                onClick={handleAutoPullShiftLogs}
                disabled={isPullingLogs}
                className="px-3 py-1 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 rounded-lg shadow-2xs transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Automatically aggregate verified shift logs for this machinery within the billing period"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                {isPullingLogs ? "Pulling Shift Logs..." : "⚡ Auto-Pull Verified Shift Logs"}
              </button>
            </div>

            {pullStatus && (
              <div className="mb-3 p-2.5 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/60 rounded-lg text-indigo-900 dark:text-indigo-200 text-xs flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>{pullStatus}</span>
              </div>
            )}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Billing Period Start *
                </label>
                <input
                  type="date"
                  required
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Billing Period End *
                </label>
                <input
                  type="date"
                  required
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Opening SMU (Hours) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={openingSmu}
                  onChange={(e) => setOpeningSmu(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Closing SMU (Hours) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={closingSmu}
                  onChange={(e) => setClosingSmu(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Total SMU Delta
                </label>
                <div className="px-3 py-2 text-xs font-mono font-bold bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-300">
                  {totalSmuHours.toFixed(1)} hrs
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-700 dark:text-blue-400 mb-1">
                  Billable Working Hours *
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono font-bold rounded-lg border-2 border-blue-400 dark:border-blue-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Idle / Standby Hours
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={idleHours}
                  onChange={(e) => setIdleHours(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Breakdown Hours
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={breakdownHours}
                  onChange={(e) => setBreakdownHours(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Deductions (Fuel & Site Penalties) */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <Fuel className="w-4 h-4 text-amber-500" /> 3. Operational Deductions (Fuel & Site Damages)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fuel Supplied by Hirer (Liters)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="350.0"
                  value={fuelLitersSupplied}
                  onChange={(e) => setFuelLitersSupplied(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fuel Cost Deducted (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="42000.00"
                  value={fuelDeductions}
                  onChange={(e) => setFuelDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Other Penalties / Deductions (ETB)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={otherDeductions}
                  onChange={(e) => setOtherDeductions(e.target.value === "" ? "" : parseFloat(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Deduction Remarks / Fuel Coupon References
                </label>
                <input
                  type="text"
                  placeholder="Fuel Coupon #38491, #38492 issued at Awash Site Depot"
                  value={deductionRemarks}
                  onChange={(e) => setDeductionRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Section 4: LIVE Financial Calculation Matrix (Statutory Ethiopian Model) */}
          <div className="border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-blue-200 dark:border-blue-900 pb-3">
              <div className="flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-blue-200">
                  Model EPC-01 Financial Breakdown & Statutory Tax Calculation
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-blue-600 text-white rounded">
                Automatic Reconciliation
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase">Gross Certified Earnings</span>
                <span className="text-base font-extrabold text-slate-900 dark:text-white">
                  {grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">
                  {numWorkingHours} hrs × {lockedHourlyRate.toLocaleString()} ETB
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-amber-600 dark:text-amber-400 block text-[10px] uppercase font-bold flex items-center gap-1">
                  <TrendingDown className="w-3 h-3" /> Advance Amortized ({recoveryRatePercent}%)
                </span>
                <span className="text-base font-extrabold text-amber-600 dark:text-amber-400">
                  - {advanceRecoveryAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Remaining After: {advanceBalanceAfter.toLocaleString()} ETB
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-rose-600 dark:text-rose-400 block text-[10px] uppercase font-bold">
                  Fuel & Penalties Deducted
                </span>
                <span className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  - {(numFuelDeductions + numOtherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Fuel: {numFuelDeductions.toLocaleString()} | Other: {numOtherDeductions.toLocaleString()}
                </span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-indigo-600 dark:text-indigo-400 block text-[10px] uppercase font-bold">
                  Net Base Before Tax
                </span>
                <span className="text-base font-extrabold text-indigo-900 dark:text-indigo-200">
                  {netBeforeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">
                  Gross - All Deductions
                </span>
              </div>
            </div>

            {/* Tax Row & Net Disbursable */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-blue-200 dark:border-blue-900/60">
              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">
                  + 15% VAT (ተ.እ.ታ)
                </span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  + {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">Proclamation No. 285/2002</span>
              </div>

              <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                <span className="text-purple-600 dark:text-purple-400 block text-[10px] uppercase font-bold">
                  - 3% Withholding Tax (ታክስ ተቀናሽ)
                </span>
                <span className="text-sm font-bold text-purple-700 dark:text-purple-300">
                  - {whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-slate-400 block">Proclamation No. 979/2016 Art. 92</span>
              </div>

              <div className="p-3 bg-emerald-600 text-white rounded-lg shadow-sm">
                <span className="text-emerald-100 block text-[10px] uppercase font-bold">
                  Net Disbursable to Lessor (የተጣራ ክፍያ)
                </span>
                <span className="text-lg font-black tracking-tight">
                  {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </span>
                <span className="text-[10px] text-emerald-100 block">
                  Auto-generates Payment Voucher (PV-01)
                </span>
              </div>
            </div>
          </div>

          {/* Section 5: Authorization & Sign-Offs */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-slate-500" /> 5. Verification & Authorizations
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Timekeeper / Equipment Inspector
                </label>
                <input
                  type="text"
                  value={timekeeperName}
                  onChange={(e) => setTimekeeperName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Resident Engineer (Site)
                </label>
                <input
                  type="text"
                  value={residentEngineerName}
                  onChange={(e) => setResidentEngineerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Approving Director / Project Manager
                </label>
                <input
                  type="text"
                  value={approvedByName}
                  onChange={(e) => setApprovedByName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  General Remarks / Telematics Audit
                </label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
            >
              {isSubmitting ? "Certifying..." : "Approve & Issue Certificate (EPC-01)"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// 3. PRINTABLE EQUIPMENT PAYMENT CERTIFICATE (Model EPC-01)
// ==========================================
interface PrintablePaymentCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: SerializedPaymentCertificate | null;
}

export function PrintablePaymentCertificateModal({
  isOpen,
  onClose,
  certificate,
}: PrintablePaymentCertificateModalProps) {
  const settings = useCompanySettings();
  if (!isOpen || !certificate) return null;

  const agreement = certificate.agreement;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white text-slate-900 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-6 print:shadow-none print:m-0 print:w-full print:rounded-none">
        {/* Modal Top Actions (Hidden in print) */}
        <div className="bg-slate-900 text-white px-6 py-3 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <span className="font-bold text-sm">Model EPC-01 Official Certificate Viewer</span>
            <span className="text-xs text-slate-400 font-mono">({certificate.certificateNo})</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" /> Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 space-y-6 text-xs text-slate-800 bg-white">
          {/* Header */}
          <div className="border-b-2 border-slate-900 pb-4 flex items-start justify-between">
            <div className="flex items-center gap-3">
              <CompanyLogo size={52} className="shrink-0 shadow-xs" />
              <div>
                <h1 className="text-lg font-black tracking-tight text-slate-950 uppercase">
                  {settings.companyNameEn}
                </h1>
                <div className="text-xs font-bold text-slate-700 font-serif">
                  {settings.companyNameAm}
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  የማሽነሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ • MODEL EPC-01
                </p>
                <p className="text-[10px] text-slate-500">
                  Plant & Equipment Administration • {settings.address} • TIN: {settings.tinNumber}
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="inline-block px-3 py-1 bg-slate-900 text-white font-mono font-bold text-sm rounded">
                {certificate.certificateNo}
              </div>
              <p className="mt-1 text-[11px] font-medium text-slate-600">
                Date (GC): {new Date(certificate.certificateDate).toLocaleDateString()}
              </p>
              <p className="text-[11px] font-semibold text-slate-800 font-serif">
                ቀን (ዓ.ም): {certificate.certificateDateEth}
              </p>
            </div>
          </div>

          {/* Reference Banner */}
          <div className="bg-slate-100 p-3 rounded-lg grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Governing Agreement</span>
              <span className="font-bold text-slate-900 font-mono">
                {agreement?.agreementNo || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Lessor / Contractor</span>
              <span className="font-bold text-slate-900">
                {agreement?.vendorOrCustomerName || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Lessor TIN</span>
              <span className="font-mono font-semibold text-slate-800">
                {agreement?.vendorOrCustomerTin || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block text-[9px] uppercase font-bold">Project Site</span>
              <span className="font-semibold text-slate-800">
                {agreement?.project ? `${agreement.project.code} - ${agreement.project.name}` : "Central Depot"}
              </span>
            </div>
          </div>

          {/* Equipment & Hour Meter Audit Table */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-300 pb-1 mb-2">
              1. Machinery Deployment & Service Meter Unit (SMU) Log
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 p-2 text-left">Machinery Make/Model</th>
                  <th className="border border-slate-300 p-2 text-left">Plate / Asset #</th>
                  <th className="border border-slate-300 p-2 text-center">Billing Period</th>
                  <th className="border border-slate-300 p-2 text-right">Opening SMU</th>
                  <th className="border border-slate-300 p-2 text-right">Closing SMU</th>
                  <th className="border border-slate-300 p-2 text-right">Delta</th>
                  <th className="border border-slate-300 p-2 text-right">Billable Hours</th>
                  <th className="border border-slate-300 p-2 text-right">Contract Rate</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 p-2 font-medium">
                    {agreement?.equipmentName || "Heavy Machinery"}
                  </td>
                  <td className="border border-slate-300 p-2 font-mono">
                    {agreement?.plateNumber || agreement?.equipmentCode || "N/A"}
                  </td>
                  <td className="border border-slate-300 p-2 text-center">
                    {new Date(certificate.periodStart).toLocaleDateString()} - {new Date(certificate.periodEnd).toLocaleDateString()}
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono">
                    {Number(certificate.openingSmu).toFixed(1)}
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono">
                    {Number(certificate.closingSmu).toFixed(1)}
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono">
                    {Number(certificate.totalHours).toFixed(1)}
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-bold bg-blue-50/50">
                    {Number(certificate.workingHours).toFixed(1)} hrs
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-bold bg-amber-50/50">
                    {Number(certificate.agreedHourlyRate).toLocaleString()} ETB
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="flex gap-4 mt-2 text-[10px] text-slate-500">
              <span>Idle Hours: <strong>{Number(certificate.idleHours).toFixed(1)} hrs</strong></span>
              <span>Breakdown Hours: <strong>{Number(certificate.breakdownHours).toFixed(1)} hrs</strong></span>
              <span>Fuel Mode: <strong>{agreement?.fuelMode || "DRY_LEASE"}</strong></span>
            </div>
          </div>

          {/* Advance Recovery & Financial Breakdown */}
          <div>
            <h3 className="text-xs font-bold text-slate-900 uppercase border-b border-slate-300 pb-1 mb-2">
              2. Advance Payment Amortization & Statutory Tax Computation
            </h3>
            <table className="w-full border-collapse border border-slate-300 text-[11px]">
              <tbody>
                <tr className="bg-slate-50">
                  <td className="border border-slate-300 p-2 font-medium">Gross Certified Earnings ({certificate.workingHours} hrs × {Number(certificate.agreedHourlyRate).toLocaleString()} ETB)</td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-bold">
                    {Number(certificate.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 p-2 text-slate-700">
                    Less: Advance Payment Amortization ({Number(certificate.advanceRecoveryRatePercent)}% per Model ERA-01)
                    <div className="text-[10px] text-slate-500">
                      Balance before: ETB {Number(certificate.advanceBalanceBefore).toLocaleString()} → Remaining after: ETB {Number(certificate.advanceBalanceAfter).toLocaleString()}
                    </div>
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-semibold text-amber-700">
                    - {Number(certificate.advanceRecoveryAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                {Number(certificate.fuelDeductions) > 0 && (
                  <tr>
                    <td className="border border-slate-300 p-2 text-slate-700">
                      Less: Hirer Fuel Supply Deduction ({certificate.fuelLitersSupplied || 0} Liters)
                      <div className="text-[10px] text-slate-500">{certificate.deductionRemarks || "Site diesel"}</div>
                    </td>
                    <td className="border border-slate-300 p-2 text-right font-mono font-semibold text-rose-700">
                      - {Number(certificate.fuelDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                )}
                {Number(certificate.otherDeductions) > 0 && (
                  <tr>
                    <td className="border border-slate-300 p-2 text-slate-700">Less: Site Penalties / Other Deductions</td>
                    <td className="border border-slate-300 p-2 text-right font-mono font-semibold text-rose-700">
                      - {Number(certificate.otherDeductions).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                )}
                <tr className="bg-slate-100 font-bold">
                  <td className="border border-slate-300 p-2">Subtotal Net Base Subject to Tax</td>
                  <td className="border border-slate-300 p-2 text-right font-mono">
                    {Number(certificate.netBeforeTax).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 p-2 text-slate-700">
                    Add: 15% Value Added Tax (VAT / ተ.እ.ታ - Proc. 285/2002)
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-semibold text-slate-900">
                    + {Number(certificate.vatAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 p-2 text-purple-800 font-medium">
                    Less: 3% Withholding Tax (WHT / የገቢ ግብር ተቀናሽ - Proc. No. 979/2016 Art. 92)
                  </td>
                  <td className="border border-slate-300 p-2 text-right font-mono font-bold text-purple-800">
                    - {Number(certificate.whtAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
                <tr className="bg-slate-900 text-white font-black text-sm">
                  <td className="border border-slate-900 p-3 uppercase">Net Payable to Lessor (የተጣራ የሚከፈል)</td>
                  <td className="border border-slate-900 p-3 text-right font-mono text-base">
                    {Number(certificate.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Remarks & Voucher Link */}
          {certificate.paymentVoucherId && (
            <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 text-[10px] flex items-center justify-between">
              <span>Linked to Accounts Payable Payment Voucher ID: <strong>{certificate.paymentVoucherId}</strong></span>
              <span className="font-bold">STATUS: {certificate.status}</span>
            </div>
          )}

          {/* Statutory Signatures */}
          <div className="border-t-2 border-slate-900 pt-6 grid grid-cols-3 gap-6 text-[10px]">
            <div>
              <p className="font-bold text-slate-700 uppercase">Prepared & Certified By:</p>
              <div className="mt-8 border-b border-slate-400"></div>
              <p className="mt-1 font-semibold text-slate-900">{certificate.timekeeperName || "Plant Timekeeper"}</p>
              <p className="text-slate-500">Plant & Equipment Section</p>
            </div>

            <div>
              <p className="font-bold text-slate-700 uppercase">Verified & Checked By:</p>
              <div className="mt-8 border-b border-slate-400"></div>
              <p className="mt-1 font-semibold text-slate-900">{certificate.residentEngineerName || "Resident Engineer"}</p>
              <p className="text-slate-500">Project Site Engineering</p>
            </div>

            <div>
              <p className="font-bold text-slate-700 uppercase">Authorized & Approved By:</p>
              <div className="mt-8 border-b border-slate-400"></div>
              <p className="mt-1 font-semibold text-slate-900">{certificate.approvedByName || "Project Director"}</p>
              <p className="text-slate-500">Executive Management</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// 4. VIEW RENTAL AGREEMENT MODAL
// ==========================================
export function ViewRentalAgreementModal({ agreement }: { agreement: SerializedRentalAgreement }) {
  const [isOpen, setIsOpen] = useState(false);

  const unrecovered = Math.max(
    0,
    Number(agreement.advancePaymentAmount || 0) - Number(agreement.advanceRecoveredAmount || 0)
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="View Agreement Details"
      >
        <Eye className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                      {agreement.agreementNo}
                    </h3>
                    <span
                      className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        agreement.agreementType === "HIRED_IN"
                          ? "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200"
                          : "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200"
                      }`}
                    >
                      {agreement.agreementType === "HIRED_IN" ? "Hired In" : "Hired Out"}
                    </span>
                    <span
                      className={`text-[9.5px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        agreement.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200"
                          : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                      }`}
                    >
                      {agreement.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Date: {agreement.agreementDateEth} ({agreement.agreementDate.slice(0, 10)})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="py-4 space-y-4 text-xs">
              {/* Partner & Machine info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/60">
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Counterparty / Partner</span>
                  <span className="font-bold text-gray-900 dark:text-white text-xs block">
                    {agreement.vendorOrCustomerName}
                  </span>
                  <span className="font-mono text-gray-500 text-[11px] block">
                    TIN: {agreement.vendorOrCustomerTin || "N/A"}
                  </span>
                  {agreement.contactPhone && (
                    <span className="text-gray-500 text-[11px] block">Tel: {agreement.contactPhone}</span>
                  )}
                  {agreement.contactPerson && (
                    <span className="text-gray-500 text-[11px] block">Contact: {agreement.contactPerson}</span>
                  )}
                  {agreement.bankName && (
                    <span className="text-gray-500 text-[11px] block">Bank: {agreement.bankName} - {agreement.bankAccount}</span>
                  )}
                </div>

                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Equipment Machinery</span>
                  <span className="font-bold text-gray-900 dark:text-white text-xs block">
                    {agreement.equipmentName}
                  </span>
                  <span className="font-mono text-gray-500 text-[11px] block">
                    Plate: {agreement.plateNumber || "N/A"} • Code: {agreement.equipmentCode || "N/A"}
                  </span>
                  <span className="text-gray-500 text-[11px] block">Category: {agreement.category || "General"}</span>
                  <span className="text-gray-500 text-[11px] block">
                    Assigned Project: {agreement.project?.name || "General Fleet"} ({agreement.location || "On-site"})
                  </span>
                </div>
              </div>

              {/* Commercial Terms */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Hourly Rate</p>
                  <p className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400 mt-0.5">
                    ETB {Number(agreement.agreedHourlyRate).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Fuel Mode</p>
                  <p className="font-bold text-xs text-gray-800 dark:text-gray-200 mt-1">
                    {agreement.fuelMode === "DRY_LEASE" ? "Dry Lease" : "Wet Lease"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Operator</p>
                  <p className="font-bold text-xs text-gray-800 dark:text-gray-200 mt-1">
                    {agreement.operatorIncluded ? `Incl. (${agreement.operatorName || "Provided"})` : "Bare Rental"}
                  </p>
                </div>
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 text-center">
                  <p className="text-[10px] text-gray-500 font-bold uppercase">Taxes</p>
                  <p className="font-mono font-bold text-xs text-gray-800 dark:text-gray-200 mt-1">
                    VAT {Number(agreement.vatRate)}% • WHT {Number(agreement.whtRate)}%
                  </p>
                </div>
              </div>

              {/* Advance & Recovery */}
              <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40 space-y-2">
                <span className="text-gray-500 block text-[10px] uppercase font-bold">Advance Payment & Recovery</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <span className="text-gray-500 text-[11px]">Total Advance:</span>
                    <span className="ml-1 font-mono font-bold text-gray-800 dark:text-gray-200">
                      ETB {Number(agreement.advancePaymentAmount).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[11px]">Recovered:</span>
                    <span className="ml-1 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      ETB {Number(agreement.advanceRecoveredAmount).toLocaleString()} ({Number(agreement.advanceRecoveryRatePercent)}%/cert)
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[11px]">Outstanding:</span>
                    <span className="ml-1 font-mono font-bold text-amber-600 dark:text-amber-400">
                      ETB {unrecovered.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Duration & Other fees */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40">
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Contract Validity</span>
                  <span className="text-gray-800 dark:text-gray-200 text-xs block mt-0.5">
                    Start: {agreement.startDate.slice(0, 10)}
                  </span>
                  <span className="text-gray-800 dark:text-gray-200 text-xs block">
                    End: {agreement.endDate ? agreement.endDate.slice(0, 10) : "Open-ended / Ongoing"}
                  </span>
                  {agreement.minMonthlyHours && Number(agreement.minMonthlyHours) > 0 && (
                    <span className="text-gray-500 text-[11px] block mt-1">
                      Min Guaranteed: {Number(agreement.minMonthlyHours)} hrs/month
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-gray-500 block text-[10px] uppercase font-bold">Mob / Demob Fees</span>
                  <span className="text-gray-800 dark:text-gray-200 text-xs block mt-0.5">
                    Mobilization: ETB {Number(agreement.mobilizationFee || 0).toLocaleString()}
                  </span>
                  <span className="text-gray-800 dark:text-gray-200 text-xs block">
                    Demobilization: ETB {Number(agreement.demobilizationFee || 0).toLocaleString()}
                  </span>
                  <span className="text-gray-500 text-[11px] block mt-1">
                    Prepared By: {agreement.preparedBy}
                  </span>
                </div>
              </div>

              {agreement.termsAndConditions && (
                <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-100 dark:border-slate-700/40">
                  <span className="text-gray-500 block text-[10px] uppercase font-bold mb-1">Special Terms & Conditions</span>
                  <p className="text-gray-700 dark:text-gray-300 text-xs whitespace-pre-line">
                    {agreement.termsAndConditions}
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================
// 5. EDIT RENTAL AGREEMENT MODAL
// ==========================================
export function EditRentalAgreementModal({
  agreement,
  projects,
}: {
  agreement: SerializedRentalAgreement;
  projects: ProjectOption[];
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const formData = new FormData(e.currentTarget);
    formData.set("id", agreement.id);

    startTransition(async () => {
      const res = await updateRentalAgreement(formData);
      if (res.success) {
        setSuccess(res.message || "Agreement updated successfully.");
        setTimeout(() => {
          setIsOpen(false);
          setSuccess(null);
          router.refresh();
        }, 800);
      } else {
        setError(res.message || "Failed to update agreement.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="Edit Agreement"
      >
        <Edit3 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start pb-4 border-b border-gray-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                    Edit {agreement.agreementNo}
                  </h3>
                  <p className="text-xs text-gray-500">{agreement.equipmentName} ({agreement.vendorOrCustomerName})</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="py-4 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-300 font-medium">
                  {error}
                </div>
              )}
              {success && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-emerald-600 dark:text-emerald-300 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>{success}</span>
                </div>
              )}

              {/* Agreement Type & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Agreement Type
                  </label>
                  <select
                    name="agreementType"
                    defaultValue={agreement.agreementType || "HIRED_IN"}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-semibold"
                  >
                    <option value="HIRED_IN">HIRED_IN (Rented from Vendor / Lessor)</option>
                    <option value="HIRED_OUT">HIRED_OUT (Rented to Client / Subcontractor)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={agreement.status || "ACTIVE"}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-semibold"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DRAFT">DRAFT</option>
                    <option value="SUSPENDED">SUSPENDED</option>
                    <option value="TERMINATED">TERMINATED</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>

              {/* Partner Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Partner / Vendor Name *
                  </label>
                  <input
                    type="text"
                    name="vendorOrCustomerName"
                    defaultValue={agreement.vendorOrCustomerName}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    TIN
                  </label>
                  <input
                    type="text"
                    name="vendorOrCustomerTin"
                    defaultValue={agreement.vendorOrCustomerTin || ""}
                    placeholder="10-digit TIN"
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Phone / Contact
                  </label>
                  <input
                    type="text"
                    name="contactPhone"
                    defaultValue={agreement.contactPhone || ""}
                    placeholder="+251-..."
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Machine Details */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Equipment / Machine Name *
                  </label>
                  <input
                    type="text"
                    name="equipmentName"
                    defaultValue={agreement.equipmentName}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Plate Number
                  </label>
                  <input
                    type="text"
                    name="plateNumber"
                    defaultValue={agreement.plateNumber || ""}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Machine Category
                  </label>
                  <input
                    type="text"
                    name="category"
                    defaultValue={agreement.category || ""}
                    placeholder="Excavator, Loader, etc."
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  />
                </div>
              </div>

              {/* Project & Operational Mode */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Assigned Project
                  </label>
                  <select
                    name="projectId"
                    defaultValue={agreement.projectId || ""}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  >
                    <option value="">Corporate / General Fleet</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Fuel Mode
                  </label>
                  <select
                    name="fuelMode"
                    defaultValue={agreement.fuelMode || "DRY_LEASE"}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-semibold"
                  >
                    <option value="DRY_LEASE">Dry Lease (We supply fuel)</option>
                    <option value="WET_LEASE">Wet Lease (Owner supplies fuel)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Operator Included
                  </label>
                  <select
                    name="operatorIncluded"
                    defaultValue={agreement.operatorIncluded ? "true" : "false"}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden"
                  >
                    <option value="true">Yes, Operator Included</option>
                    <option value="false">No, Bare Machine Rental</option>
                  </select>
                </div>
              </div>

              {/* Rates */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Agreed Hourly Rate (ETB) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="agreedHourlyRate"
                    defaultValue={Number(agreement.agreedHourlyRate)}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono font-bold text-amber-600"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Advance Payment Pool (ETB)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="advancePaymentAmount"
                    defaultValue={Number(agreement.advancePaymentAmount || 0)}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Advance Recovery % / Cert
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    name="advanceRecoveryRatePercent"
                    defaultValue={Number(agreement.advanceRecoveryRatePercent || 20)}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Agreement Start Date *
                  </label>
                  <input
                    type="date"
                    name="startDate"
                    defaultValue={agreement.startDate.slice(0, 10)}
                    required
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                    Agreement End Date
                  </label>
                  <input
                    type="date"
                    name="endDate"
                    defaultValue={agreement.endDate ? agreement.endDate.slice(0, 10) : ""}
                    className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Terms */}
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Terms & Conditions
                </label>
                <textarea
                  name="termsAndConditions"
                  defaultValue={agreement.termsAndConditions || ""}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-amber-500 outline-hidden resize-none"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isPending ? "Saving..." : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================
// 6. DELETE RENTAL AGREEMENT BUTTON
// ==========================================
export function DeleteRentalAgreementButton({
  agreementId,
  agreementNo,
  vendorOrCustomerName,
  equipmentName,
  certificateCount,
}: {
  agreementId: string;
  agreementNo: string;
  vendorOrCustomerName: string;
  equipmentName: string;
  certificateCount: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteRentalAgreement(agreementId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete rental agreement.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="Delete Agreement"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                  Delete {agreementNo}
                </h3>
                <p className="text-xs text-gray-500">{equipmentName}</p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <p className="text-gray-600 dark:text-gray-300">
                Are you sure you want to permanently delete this commercial equipment rental agreement?
              </p>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/60 space-y-1">
                <p className="font-bold text-gray-800 dark:text-gray-200">{equipmentName}</p>
                <p className="text-gray-500 font-mono">Agreement: {agreementNo}</p>
                <p className="text-gray-500">Partner: {vendorOrCustomerName}</p>
              </div>

              {certificateCount > 0 ? (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-700 dark:text-amber-300 font-medium">
                  This agreement has {certificateCount} issued payment certificates and cannot be deleted. Change its status to TERMINATED or COMPLETED instead.
                </div>
              ) : (
                <p className="text-rose-600 dark:text-rose-400 font-medium text-[11px]">
                  This action is permanent and will remove the agreement and its commercial parameters.
                </p>
              )}

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-300 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              {certificateCount === 0 && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
                >
                  {isPending ? "Deleting..." : "Confirm Delete"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ==========================================
// 7. DELETE PAYMENT CERTIFICATE BUTTON
// ==========================================
export function DeletePaymentCertificateButton({
  certificateId,
  certificateNo,
  agreementNo,
  netPayable,
}: {
  certificateId: string;
  certificateNo: string;
  agreementNo: string;
  netPayable: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleDelete = () => {
    setError(null);
    startTransition(async () => {
      const res = await deleteEquipmentPaymentCertificate(certificateId);
      if (res.success) {
        setIsOpen(false);
        router.refresh();
      } else {
        setError(res.message || "Failed to delete payment certificate.");
      }
    });
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 rounded-lg transition"
        title="Delete Certificate"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-left">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 pb-3 border-b border-gray-100 dark:border-slate-800 text-rose-600">
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                  Delete {certificateNo}
                </h3>
                <p className="text-xs text-gray-500">Agreement: {agreementNo}</p>
              </div>
            </div>

            <div className="py-4 space-y-3 text-xs">
              <p className="text-gray-600 dark:text-gray-300">
                Are you sure you want to permanently delete this equipment payment certificate?
              </p>
              <div className="p-3 bg-gray-50 dark:bg-slate-800/60 rounded-xl border border-gray-200 dark:border-slate-700/60 space-y-1">
                <p className="font-bold text-gray-800 dark:text-gray-200">{certificateNo}</p>
                <p className="text-gray-500 font-mono">Agreement: {agreementNo}</p>
                <p className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                  Certified Net: ETB {Number(netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <p className="text-emerald-600 dark:text-emerald-400 font-medium text-[11px] bg-emerald-50 dark:bg-emerald-950/30 p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800">
                Any advance payment deductions recovered on this certificate will be reversed and returned to the unrecovered advance pool.
              </p>

              {error && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-red-600 dark:text-red-300 font-medium">
                  {error}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-4 py-2 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 font-semibold rounded-xl text-xs transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
