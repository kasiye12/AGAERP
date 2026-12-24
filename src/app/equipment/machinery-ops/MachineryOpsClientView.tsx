"use client";

import React, { useState, useMemo, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  FileText,
  DollarSign,
  Calculator,
  Printer,
  Plus,
  Trash2,
  Save,
  Lock,
  CheckSquare,
  Ban,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Search,
  Layers,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Download,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  IDLE_REASON_CODES,
  DOWN_REASON_CODES,
  EQUIPMENT_TYPE_OPTIONS,
  WORK_TYPE_OPTIONS,
  LICENCE_TYPES,
  computeRegisterLineHours,
  calculateMonthlyRentedPayment,
  round2,
} from "@/lib/machineryOpsCalculations";
import {
  upsertRentedMachineryAgreement,
  deleteRentedMachineryAgreement,
  upsertMachineryTimeRegister,
  deleteMachineryTimeRegister,
  upsertLessorAdvancePayment,
  deleteLessorAdvancePayment,
  pullUtilizationAndAdvancesForPeriod,
  upsertMonthlyPaymentRequest,
  postMonthlyPaymentToFinance,
  deleteMonthlyPaymentRequest,
} from "./actions";
import {
  SerializedOpMgtAgreement,
  SerializedTimeRegister,
  SerializedTimeRegisterLine,
  SerializedLessorAdvance,
  SerializedMonthlyPaymentRequest,
  SerializedIssuedMaterial,
  DumpSlabItem,
  SimpleProjectOption,
  SimpleEmployeeOption,
} from "./types";
import { MachineryOpsPrintModal, PrintablePayload } from "./MachineryOpsPrintables";
import {
  DailyTimeReportSelectorModal,
  PaymentReportSelectorModal,
  IssuedMaterialsEditorModal,
} from "./MachineryOpsModals";

function toIsoDate(d?: string | null): string {
  if (!d) return new Date().toISOString().slice(0, 10);
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? new Date().toISOString().slice(0, 10) : dt.toISOString().slice(0, 10);
}

function toEthShort(isoDate: string): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  const f = formatEthiopianDate(d, "short");
  const m = f.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? `${m[1].padStart(2, "0")}/${m[2].padStart(2, "0")}/${m[3]}` : f;
}

function emptyRegisterLine(rowOrder: number, timeFormat: "ETH_12" | "HR_24"): SerializedTimeRegisterLine {
  const isEth = timeFormat === "ETH_12";
  return {
    rowOrder,
    agreementId: null,
    equipmentId: null,
    equipType: "Dump Truck",
    plateNo: "",
    firstHalfStart: isEth ? "12:00T" : "06:00",
    firstHalfEnd: isEth ? "06:00K" : "12:00",
    secondHalfStart: isEth ? "06:00K" : "12:00",
    secondHalfEnd: isEth ? "12:00K" : "18:00",
    workedHrs: 12.0,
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
    typeOfWork: "Miscellaneous",
    remarks: "",
  };
}

export default function MachineryOpsClientView({
  agreements,
  registers,
  advances,
  payments,
  projects,
  employees,
}: {
  agreements: SerializedOpMgtAgreement[];
  registers: SerializedTimeRegister[];
  advances: SerializedLessorAdvance[];
  payments: SerializedMonthlyPaymentRequest[];
  projects: SimpleProjectOption[];
  employees: SimpleEmployeeOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    "time_register" | "agreements" | "advances" | "monthly_payments"
  >("time_register");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [printPayload, setPrintPayload] = useState<PrintablePayload | null>(null);
  const [isDailyReportModalOpen, setIsDailyReportModalOpen] = useState(false);
  const [isPaymentReportModalOpen, setIsPaymentReportModalOpen] = useState(false);

  const notify = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  // Shared SearchableSelect Options
  const projectOptions = useMemo(
    () => projects.map((p) => ({ value: p.id, label: p.name, subLabel: p.code })),
    [projects]
  );

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        value: e.fullName,
        label: e.fullName,
        subLabel: e.position || e.employeeCode,
      })),
    [employees]
  );

  const equipTypeOptions = useMemo(
    () =>
      Array.from(
        new Set([...EQUIPMENT_TYPE_OPTIONS, ...agreements.map((a) => a.category).filter(Boolean)])
      ).map((t) => ({ value: t, label: t })),
    [agreements]
  );

  const workTypeOptions = useMemo(
    () => WORK_TYPE_OPTIONS.map((w) => ({ value: w, label: w })),
    []
  );

  const plateAgreementMap = useMemo(() => {
    const m = new Map<string, SerializedOpMgtAgreement>();
    agreements.forEach((a) => {
      if (a.plateNumber && !a.isVoid) {
        m.set(a.plateNumber.toUpperCase(), a);
      }
    });
    return m;
  }, [agreements]);

  const plateSearchOptions = useMemo(
    () =>
      agreements
        .filter((a) => !a.isVoid)
        .map((a) => ({
          value: a.plateNumber,
          label: a.plateNumber,
          subLabel: `${a.category} • ${a.vendorOrCustomerName}`,
          data: a,
        })),
    [agreements]
  );

  // =========================================================================
  // TAB 1 STATE: EQUIPMENT DAILY TIME UTILIZATION REGISTER
  // =========================================================================
  const [regId, setRegId] = useState<string | undefined>(registers[0]?.id);
  const [regRefNo, setRegRefNo] = useState(registers[0]?.refNo || "");
  const [regProjectId, setRegProjectId] = useState(registers[0]?.projectId || projects[0]?.id || "");
  const [regGcDate, setRegGcDate] = useState(toIsoDate(registers[0]?.gcDate));
  const [regShift, setRegShift] = useState<"Day" | "Night">((registers[0]?.shift as "Day" | "Night") || "Day");
  const [regTimeFormat, setRegTimeFormat] = useState<"ETH_12" | "HR_24">(
    (registers[0]?.timeFormat as "ETH_12" | "HR_24") || "ETH_12"
  );
  const [regVoid, setRegVoid] = useState(registers[0]?.isVoid || false);
  const [regLocked, setRegLocked] = useState(registers[0]?.isLocked || false);
  const [regChecked, setRegChecked] = useState(registers[0]?.isChecked || false);
  const [regAllFilter, setRegAllFilter] = useState(true);
  const [regPreparedBy, setRegPreparedBy] = useState(registers[0]?.preparedBy || "");
  const [regCheckedBy, setRegCheckedBy] = useState(registers[0]?.checkedBy || "");
  const [regApprovedBy, setRegApprovedBy] = useState(registers[0]?.approvedBy || "");
  const [regLines, setRegLines] = useState<SerializedTimeRegisterLine[]>(
    registers[0]?.lines?.length ? registers[0].lines : [emptyRegisterLine(1, "ETH_12")]
  );

  const loadRegisterIntoForm = (r: SerializedTimeRegister) => {
    setRegId(r.id);
    setRegRefNo(r.refNo);
    setRegProjectId(r.projectId || "");
    setRegGcDate(toIsoDate(r.gcDate));
    setRegShift((r.shift as "Day" | "Night") || "Day");
    setRegTimeFormat((r.timeFormat as "ETH_12" | "HR_24") || "ETH_12");
    setRegVoid(r.isVoid);
    setRegLocked(r.isLocked);
    setRegChecked(r.isChecked);
    setRegPreparedBy(r.preparedBy || "");
    setRegCheckedBy(r.checkedBy || "");
    setRegApprovedBy(r.approvedBy || "");
    setRegLines(r.lines.length ? r.lines : [emptyRegisterLine(1, (r.timeFormat as "ETH_12" | "HR_24") || "ETH_12")]);
  };

  const resetNewRegister = () => {
    setRegId(undefined);
    setRegRefNo("");
    setRegGcDate(new Date().toISOString().slice(0, 10));
    setRegShift("Day");
    setRegVoid(false);
    setRegLocked(false);
    setRegChecked(false);
    setRegLines([emptyRegisterLine(1, regTimeFormat)]);
  };

  const updateRegLine = (idx: number, patch: Partial<SerializedTimeRegisterLine>) => {
    setRegLines((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const next = { ...row, ...patch };
        if (patch.plateNo) {
          const ag = plateAgreementMap.get(patch.plateNo.toUpperCase());
          if (ag) {
            next.equipType = ag.category || next.equipType;
            next.agreementId = ag.id;
            next.equipmentId = ag.equipmentId;
            if (!next.operator1stHalf && ag.operatorName) next.operator1stHalf = ag.operatorName;
          }
        }
        if (
          patch.firstHalfStart !== undefined ||
          patch.firstHalfEnd !== undefined ||
          patch.secondHalfStart !== undefined ||
          patch.secondHalfEnd !== undefined ||
          patch.engineInitial !== undefined ||
          patch.engineFinal !== undefined
        ) {
          const calc = computeRegisterLineHours({
            firstHalfStart: next.firstHalfStart,
            firstHalfEnd: next.firstHalfEnd,
            secondHalfStart: next.secondHalfStart,
            secondHalfEnd: next.secondHalfEnd,
            engineInitial: next.engineInitial,
            engineFinal: next.engineFinal,
          });
          next.workedHrs = calc.workedHrs;
          next.engineDiff = calc.engineDiff;
        }
        return next;
      })
    );
  };

  const handleSaveRegister = () => {
    startTransition(async () => {
      const res = await upsertMachineryTimeRegister({
        id: regId,
        refNo: regRefNo,
        projectId: regProjectId || null,
        gcDate: regGcDate,
        ethDate: toEthShort(regGcDate),
        shift: regShift,
        timeFormat: regTimeFormat,
        isVoid: regVoid,
        isLocked: regLocked,
        isChecked: regChecked,
        preparedBy: regPreparedBy,
        checkedBy: regCheckedBy,
        approvedBy: regApprovedBy,
        lines: regLines.filter((l) => l.plateNo.trim() || l.equipType.trim()),
      });
      if (res.success) {
        if (res.registerId) setRegId(res.registerId);
        notify("ok", "Equipment Daily Time Utilization Register saved successfully.");
        router.refresh();
      } else {
        notify("err", res.message || "Failed to save register.");
      }
    });
  };

  const filteredRegisters = useMemo(() => {
    return regAllFilter
      ? registers
      : registers.filter((r) => !regProjectId || r.projectId === regProjectId);
  }, [registers, regAllFilter, regProjectId]);

  const currentRegIdx = filteredRegisters.findIndex((r) => r.id === regId);

  // =========================================================================
  // TAB 2 STATE: RENTED MACHINERIES AGREEMENT DATA ENTRY
  // =========================================================================
  const [agId, setAgId] = useState<string | undefined>(agreements[0]?.id);
  const [agRefNo, setAgRefNo] = useState(agreements[0]?.agreementNo || "");
  const [agManualRef, setAgManualRef] = useState(agreements[0]?.manualRefNo || "");
  const [agDate, setAgDate] = useState(toIsoDate(agreements[0]?.agreementDate));
  const [agOwner, setAgOwner] = useState(agreements[0]?.vendorOrCustomerName || "");
  const [agOwnerAmh, setAgOwnerAmh] = useState(agreements[0]?.ownerNameAmharic || "");
  const [agTin, setAgTin] = useState(agreements[0]?.vendorOrCustomerTin || "");
  const [agLicence, setAgLicence] = useState<"VAT" | "TOT" | "None">(
    (agreements[0]?.licenceType as "VAT" | "TOT" | "None") || "VAT"
  );
  const [agAddress, setAgAddress] = useState(agreements[0]?.location || "");
  const [agEquipType, setAgEquipType] = useState(agreements[0]?.category || "Excavator");
  const [agMfgYear, setAgMfgYear] = useState(String(agreements[0]?.mfgYear || ""));
  const [agMakeModel, setAgMakeModel] = useState(agreements[0]?.makeModel || "");
  const [agPlateNo, setAgPlateNo] = useState(agreements[0]?.plateNumber || "");
  const [agKmHrReading, setAgKmHrReading] = useState(String(agreements[0]?.kmHrReading || 0));
  const [agCapacity, setAgCapacity] = useState(agreements[0]?.capacityM3Hp || "");
  const [agFuelFilled, setAgFuelFilled] = useState(String(agreements[0]?.fuelFilledLiters || 0));
  const [agDuration, setAgDuration] = useState(agreements[0]?.contractDuration || "Unlimited");
  const [agStatus, setAgStatus] = useState(agreements[0]?.status || "ACTIVE");
  const [agProjectId, setAgProjectId] = useState(agreements[0]?.projectId || "");
  const [agMinHrDay, setAgMinHrDay] = useState(String(agreements[0]?.minHourPerDay || 0));
  const [agRemark, setAgRemark] = useState(agreements[0]?.termsAndConditions || "");
  const [agOpRate, setAgOpRate] = useState(String(agreements[0]?.agreedHourlyRate || 0));
  const [agIdleRate, setAgIdleRate] = useState(String(agreements[0]?.idleHourlyRate || 0));
  const [agDayRate, setAgDayRate] = useState(String(agreements[0]?.agreedDailyRate || 0));
  const [agNightRate, setAgNightRate] = useState(String(agreements[0]?.nightDailyRate || 0));
  const [agGasOilRate, setAgGasOilRate] = useState(String(agreements[0]?.gasOilRate || 0));
  const [agGasOilSubsidy, setAgGasOilSubsidy] = useState(String(agreements[0]?.gasOilSubsidyUnitAmt || 0));
  const [agPreparedBy, setAgPreparedBy] = useState(agreements[0]?.preparedBy || "");
  const [agVoid, setAgVoid] = useState(agreements[0]?.isVoid || false);
  const [agLocked, setAgLocked] = useState(agreements[0]?.isLocked || false);
  const [agChecked, setAgChecked] = useState(agreements[0]?.isChecked || false);
  const [agDumpSlabs, setAgDumpSlabs] = useState<DumpSlabItem[]>(
    agreements[0]?.dumpTruckSlabs?.length
      ? agreements[0].dumpTruckSlabs
      : [{ serNo: 1, fromKm: 0, toKm: 0, ratePerM3Km: 0 }]
  );

  const loadAgreementIntoForm = (a: SerializedOpMgtAgreement) => {
    setAgId(a.id);
    setAgRefNo(a.agreementNo);
    setAgManualRef(a.manualRefNo || "");
    setAgDate(toIsoDate(a.agreementDate));
    setAgOwner(a.vendorOrCustomerName);
    setAgOwnerAmh(a.ownerNameAmharic || "");
    setAgTin(a.vendorOrCustomerTin || "");
    setAgLicence((a.licenceType as "VAT" | "TOT" | "None") || "VAT");
    setAgAddress(a.location || "");
    setAgEquipType(a.category || "Excavator");
    setAgMfgYear(a.mfgYear ? String(a.mfgYear) : "");
    setAgMakeModel(a.makeModel || "");
    setAgPlateNo(a.plateNumber);
    setAgKmHrReading(String(a.kmHrReading || 0));
    setAgCapacity(a.capacityM3Hp || "");
    setAgFuelFilled(String(a.fuelFilledLiters || 0));
    setAgDuration(a.contractDuration || "Unlimited");
    setAgStatus(a.status || "ACTIVE");
    setAgProjectId(a.projectId || "");
    setAgMinHrDay(String(a.minHourPerDay || 0));
    setAgRemark(a.termsAndConditions || "");
    setAgOpRate(String(a.agreedHourlyRate || 0));
    setAgIdleRate(String(a.idleHourlyRate || 0));
    setAgDayRate(String(a.agreedDailyRate || 0));
    setAgNightRate(String(a.nightDailyRate || 0));
    setAgGasOilRate(String(a.gasOilRate || 0));
    setAgGasOilSubsidy(String(a.gasOilSubsidyUnitAmt || 0));
    setAgPreparedBy(a.preparedBy || "");
    setAgVoid(a.isVoid);
    setAgLocked(a.isLocked);
    setAgChecked(a.isChecked);
    setAgDumpSlabs(
      a.dumpTruckSlabs.length ? a.dumpTruckSlabs : [{ serNo: 1, fromKm: 0, toKm: 0, ratePerM3Km: 0 }]
    );
  };

  const resetNewAgreement = () => {
    setAgId(undefined);
    setAgRefNo("");
    setAgManualRef("");
    setAgDate(new Date().toISOString().slice(0, 10));
    setAgOwner("");
    setAgOwnerAmh("");
    setAgTin("");
    setAgLicence("VAT");
    setAgAddress("");
    setAgEquipType("Excavator");
    setAgMfgYear("");
    setAgMakeModel("");
    setAgPlateNo("");
    setAgKmHrReading("0");
    setAgCapacity("");
    setAgFuelFilled("0");
    setAgDuration("Unlimited");
    setAgStatus("ACTIVE");
    setAgProjectId("");
    setAgMinHrDay("0");
    setAgRemark("");
    setAgOpRate("0");
    setAgIdleRate("0");
    setAgDayRate("0");
    setAgNightRate("0");
    setAgGasOilRate("0");
    setAgGasOilSubsidy("0");
    setAgVoid(false);
    setAgLocked(false);
    setAgChecked(false);
    setAgDumpSlabs([{ serNo: 1, fromKm: 0, toKm: 0, ratePerM3Km: 0 }]);
  };

  const handleSaveAgreement = () => {
    startTransition(async () => {
      const res = await upsertRentedMachineryAgreement({
        id: agId,
        agreementNo: agRefNo,
        manualRefNo: agManualRef,
        agreementDate: agDate,
        vendorOrCustomerName: agOwner,
        ownerNameAmharic: agOwnerAmh,
        vendorOrCustomerTin: agTin,
        licenceType: agLicence,
        location: agAddress,
        category: agEquipType,
        mfgYear: agMfgYear ? parseInt(agMfgYear, 10) : null,
        makeModel: agMakeModel,
        plateNumber: agPlateNo,
        kmHrReading: Number(agKmHrReading || 0),
        capacityM3Hp: agCapacity,
        fuelFilledLiters: Number(agFuelFilled || 0),
        contractDuration: agDuration,
        status: agStatus,
        projectId: agProjectId || undefined,
        minHourPerDay: Number(agMinHrDay || 0),
        termsAndConditions: agRemark,
        agreedHourlyRate: Number(agOpRate || 0),
        idleHourlyRate: Number(agIdleRate || 0),
        agreedDailyRate: Number(agDayRate || 0),
        nightDailyRate: Number(agNightRate || 0),
        gasOilRate: Number(agGasOilRate || 0),
        gasOilSubsidyUnitAmt: Number(agGasOilSubsidy || 0),
        preparedBy: agPreparedBy,
        isVoid: agVoid,
        isLocked: agLocked,
        isChecked: agChecked,
        dumpTruckSlabs: agDumpSlabs.filter((s) => Number(s.toKm) > 0 || Number(s.ratePerM3Km) > 0),
      });
      if (res.success) {
        if (res.agreementId) setAgId(res.agreementId);
        notify("ok", "Rented Machineries Agreement saved successfully.");
        router.refresh();
      } else {
        notify("err", res.message || "Failed to save agreement.");
      }
    });
  };

  const ownerSearchOptions = useMemo(
    () =>
      agreements.map((a) => ({
        value: a.id,
        label: a.vendorOrCustomerName,
        subLabel: `${a.plateNumber || "No Plate"} • Ref ${a.agreementNo}`,
        data: a,
      })),
    [agreements]
  );

  // =========================================================================
  // TAB 3 STATE: LESSORS' ADVANCE PAYMENT
  // =========================================================================
  const [advId, setAdvId] = useState<string | undefined>(advances[0]?.id);
  const [advRefNo, setAdvRefNo] = useState(advances[0]?.refNo || "");
  const [advIssueDate, setAdvIssueDate] = useState(toIsoDate(advances[0]?.issueDate));
  const [advLessor, setAdvLessor] = useState(advances[0]?.lessorName || "");
  const [advEquipType, setAdvEquipType] = useState(advances[0]?.equipType || "");
  const [advPlateNo, setAdvPlateNo] = useState(advances[0]?.plateNo || "");
  const [advProjectId, setAdvProjectId] = useState(advances[0]?.projectId || "");
  const [advProjectName, setAdvProjectName] = useState(advances[0]?.projectName || "");
  const [advAmount, setAdvAmount] = useState(String(advances[0]?.advanceAmount || ""));
  const [advReturnDate, setAdvReturnDate] = useState(toIsoDate(advances[0]?.returnDate));
  const [advVoid, setAdvVoid] = useState(advances[0]?.isVoid || false);
  const [advLocked, setAdvLocked] = useState(advances[0]?.isLocked || false);
  const [advChecked, setAdvChecked] = useState(advances[0]?.isChecked || false);
  const [advRemark, setAdvRemark] = useState(advances[0]?.remark || "");
  const [advPreparedBy, setAdvPreparedBy] = useState(advances[0]?.preparedBy || "");
  const [advCheckedBy, setAdvCheckedBy] = useState(advances[0]?.checkedBy || "");
  const [advApprovedBy, setAdvApprovedBy] = useState(advances[0]?.approvedBy || "");
  const [advReceivedBy, setAdvReceivedBy] = useState(advances[0]?.receivedBy || "");

  const loadAdvanceIntoForm = (a: SerializedLessorAdvance) => {
    setAdvId(a.id);
    setAdvRefNo(a.refNo);
    setAdvIssueDate(toIsoDate(a.issueDate));
    setAdvLessor(a.lessorName);
    setAdvEquipType(a.equipType);
    setAdvPlateNo(a.plateNo);
    setAdvProjectId(a.projectId || "");
    setAdvProjectName(a.projectName || "");
    setAdvAmount(String(a.advanceAmount));
    setAdvReturnDate(toIsoDate(a.returnDate));
    setAdvVoid(a.isVoid);
    setAdvLocked(a.isLocked);
    setAdvChecked(a.isChecked);
    setAdvRemark(a.remark || "");
    setAdvPreparedBy(a.preparedBy || "");
    setAdvCheckedBy(a.checkedBy || "");
    setAdvApprovedBy(a.approvedBy || "");
    setAdvReceivedBy(a.receivedBy || "");
  };

  const resetNewAdvance = () => {
    setAdvId(undefined);
    setAdvRefNo("");
    setAdvIssueDate(new Date().toISOString().slice(0, 10));
    setAdvLessor("");
    setAdvEquipType("");
    setAdvPlateNo("");
    setAdvProjectId("");
    setAdvProjectName("");
    setAdvAmount("");
    setAdvReturnDate(new Date().toISOString().slice(0, 10));
    setAdvVoid(false);
    setAdvLocked(false);
    setAdvChecked(false);
    setAdvRemark("");
  };

  const handleSaveAdvance = () => {
    startTransition(async () => {
      const res = await upsertLessorAdvancePayment({
        id: advId,
        refNo: advRefNo,
        issueDate: advIssueDate,
        lessorName: advLessor,
        equipType: advEquipType,
        plateNo: advPlateNo,
        projectId: advProjectId || null,
        projectName: advProjectName,
        advanceAmount: Number(advAmount || 0),
        returnDate: advReturnDate,
        isVoid: advVoid,
        isLocked: advLocked,
        isChecked: advChecked,
        remark: advRemark,
        preparedBy: advPreparedBy,
        checkedBy: advCheckedBy,
        approvedBy: advApprovedBy,
        receivedBy: advReceivedBy,
      });
      if (res.success) {
        if (res.advanceId) setAdvId(res.advanceId);
        notify("ok", "Lessors' Advance Payment saved successfully.");
        router.refresh();
      } else {
        notify("err", res.message || "Failed to save advance payment.");
      }
    });
  };

  // =========================================================================
  // TAB 4 STATE: MONTHLY RENTED MACHINERIES PAYMENT REQUEST
  // =========================================================================
  const [payId, setPayId] = useState<string | undefined>(payments[0]?.id);
  const [payReqNo, setPayReqNo] = useState(payments[0]?.requestNo || "");
  const [payContractNo, setPayContractNo] = useState(payments[0]?.contractNo || "");
  const [payManualRef, setPayManualRef] = useState(payments[0]?.manualRefNo || "");
  const [payContractDateEth, setPayContractDateEth] = useState(payments[0]?.contractDateEth || "");
  const [payCpvNo, setPayCpvNo] = useState(payments[0]?.cpvNo || "");
  const [payAgreementId, setPayAgreementId] = useState(payments[0]?.agreementId || "");
  const [payProjectId, setPayProjectId] = useState(payments[0]?.projectId || "");
  const [payLessorName, setPayLessorName] = useState(payments[0]?.lessorName || "");
  const [payTinNo, setPayTinNo] = useState(payments[0]?.tinNo || "");
  const [payLicenceType, setPayLicenceType] = useState<"VAT" | "TOT" | "None">(
    (payments[0]?.licenceType as "VAT" | "TOT" | "None") || "VAT"
  );
  const [payPlateNo, setPayPlateNo] = useState(payments[0]?.plateNo || "");
  const [payEquipType, setPayEquipType] = useState(payments[0]?.equipType || "");
  const [payDateFrom, setPayDateFrom] = useState(toIsoDate(payments[0]?.dateFrom));
  const [payDateTo, setPayDateTo] = useState(toIsoDate(payments[0]?.dateTo));
  const [payOpHrs, setPayOpHrs] = useState(String(payments[0]?.opHrs || 0));
  const [payIdleHrs, setPayIdleHrs] = useState(String(payments[0]?.idleHrs || 0));
  const [payDownHrs, setPayDownHrs] = useState(String(payments[0]?.downHrs || 0));
  const [payOpRate, setPayOpRate] = useState(String(payments[0]?.opRate || 0));
  const [payIdleRate, setPayIdleRate] = useState(String(payments[0]?.idleRate || 0));
  const [payAdvanceTaken, setPayAdvanceTaken] = useState(String(payments[0]?.advanceTaken || 0));
  const [payApplyWht, setPayApplyWht] = useState(payments[0]?.applyWht ?? true);
  const [payIssuedMatCost, setPayIssuedMatCost] = useState(String(payments[0]?.issuedMaterialsCost || 0));
  const [payMiscCosts, setPayMiscCosts] = useState(String(payments[0]?.miscellaneousCosts || 0));
  const [payMaterials, setPayMaterials] = useState<SerializedIssuedMaterial[]>(
    payments[0]?.issuedMaterials || []
  );
  const [payRemark, setPayRemark] = useState(payments[0]?.remark || "");
  const [payCheckedBy, setPayCheckedBy] = useState(payments[0]?.checkedBy || "");
  const [payApprovedBy, setPayApprovedBy] = useState(payments[0]?.approvedBy || "");
  const [payAuthorizedBy, setPayAuthorizedBy] = useState(payments[0]?.authorizedBy || "");
  const [payStatus, setPayStatus] = useState(payments[0]?.status || "DRAFT");
  const [payVoid, setPayVoid] = useState(payments[0]?.isVoid || false);
  const [payLocked, setPayLocked] = useState(payments[0]?.isLocked || false);
  const [isMaterialsModalOpen, setIsMaterialsModalOpen] = useState(false);

  const livePaymentCalc = useMemo(
    () =>
      calculateMonthlyRentedPayment({
        opHrs: Number(payOpHrs || 0),
        idleHrs: Number(payIdleHrs || 0),
        downHrs: Number(payDownHrs || 0),
        opRate: Number(payOpRate || 0),
        idleRate: Number(payIdleRate || 0),
        advanceTaken: Number(payAdvanceTaken || 0),
        licenceType: payLicenceType,
        applyWht: payApplyWht,
        whtRatePercent: 2,
        issuedMaterialsCost: Number(payIssuedMatCost || 0),
        miscellaneousCosts: Number(payMiscCosts || 0),
      }),
    [
      payOpHrs,
      payIdleHrs,
      payDownHrs,
      payOpRate,
      payIdleRate,
      payAdvanceTaken,
      payLicenceType,
      payApplyWht,
      payIssuedMatCost,
      payMiscCosts,
    ]
  );

  const loadPaymentIntoForm = (p: SerializedMonthlyPaymentRequest) => {
    setPayId(p.id);
    setPayReqNo(p.requestNo);
    setPayContractNo(p.contractNo || "");
    setPayManualRef(p.manualRefNo || "");
    setPayContractDateEth(p.contractDateEth || "");
    setPayCpvNo(p.cpvNo || "");
    setPayAgreementId(p.agreementId || "");
    setPayProjectId(p.projectId || "");
    setPayLessorName(p.lessorName);
    setPayTinNo(p.tinNo || "");
    setPayLicenceType((p.licenceType as "VAT" | "TOT" | "None") || "VAT");
    setPayPlateNo(p.plateNo);
    setPayEquipType(p.equipType);
    setPayDateFrom(toIsoDate(p.dateFrom));
    setPayDateTo(toIsoDate(p.dateTo));
    setPayOpHrs(String(p.opHrs));
    setPayIdleHrs(String(p.idleHrs));
    setPayDownHrs(String(p.downHrs));
    setPayOpRate(String(p.opRate));
    setPayIdleRate(String(p.idleRate));
    setPayAdvanceTaken(String(p.advanceTaken));
    setPayApplyWht(p.applyWht);
    setPayIssuedMatCost(String(p.issuedMaterialsCost));
    setPayMiscCosts(String(p.miscellaneousCosts));
    setPayMaterials(p.issuedMaterials || []);
    setPayRemark(p.remark || "");
    setPayCheckedBy(p.checkedBy || "");
    setPayApprovedBy(p.approvedBy || "");
    setPayAuthorizedBy(p.authorizedBy || "");
    setPayStatus(p.status);
    setPayVoid(p.isVoid);
    setPayLocked(p.isLocked);
  };

  const resetNewPayment = () => {
    const firstDay = new Date();
    firstDay.setDate(1);
    setPayId(undefined);
    setPayReqNo("");
    setPayContractNo("");
    setPayManualRef("");
    setPayContractDateEth("");
    setPayCpvNo("");
    setPayAgreementId("");
    setPayProjectId("");
    setPayLessorName("");
    setPayTinNo("");
    setPayLicenceType("VAT");
    setPayPlateNo("");
    setPayEquipType("");
    setPayDateFrom(firstDay.toISOString().slice(0, 10));
    setPayDateTo(new Date().toISOString().slice(0, 10));
    setPayOpHrs("0");
    setPayIdleHrs("0");
    setPayDownHrs("0");
    setPayOpRate("0");
    setPayIdleRate("0");
    setPayAdvanceTaken("0");
    setPayApplyWht(true);
    setPayIssuedMatCost("0");
    setPayMiscCosts("0");
    setPayMaterials([]);
    setPayRemark("");
    setPayStatus("DRAFT");
    setPayVoid(false);
    setPayLocked(false);
  };

  const handlePullTimeAndAdvances = () => {
    if (!payPlateNo) {
      notify("err", "Select a Plate No first before pulling Daily Time Utilization logs.");
      return;
    }
    startTransition(async () => {
      const res = await pullUtilizationAndAdvancesForPeriod({
        plateNo: payPlateNo,
        dateFrom: payDateFrom,
        dateTo: payDateTo,
      });
      if (res.success && res.data) {
        setPayOpHrs(String(res.data.opHrs));
        setPayIdleHrs(String(res.data.idleHrs));
        setPayDownHrs(String(res.data.downHrs));
        if (res.data.advanceTaken > 0) {
          setPayAdvanceTaken(String(res.data.advanceTaken));
        }
        notify(
          "ok",
          `Pulled ${res.data.opHrs} Op Hrs, ${res.data.idleHrs} Idle Hrs, ${res.data.downHrs} Down Hrs from ${res.data.registerCount} register(s) and ${res.data.advanceTaken.toLocaleString()} ETB advances.`
        );
      } else {
        notify("err", res.message || "Failed to pull time records.");
      }
    });
  };

  const handleSavePayment = () => {
    startTransition(async () => {
      const res = await upsertMonthlyPaymentRequest({
        id: payId,
        requestNo: payReqNo,
        contractNo: payContractNo,
        manualRefNo: payManualRef,
        contractDateEth: payContractDateEth,
        cpvNo: payCpvNo,
        agreementId: payAgreementId || null,
        projectId: payProjectId || null,
        lessorName: payLessorName,
        tinNo: payTinNo,
        licenceType: payLicenceType,
        plateNo: payPlateNo,
        equipType: payEquipType,
        dateFrom: payDateFrom,
        dateTo: payDateTo,
        opHrs: Number(payOpHrs || 0),
        idleHrs: Number(payIdleHrs || 0),
        downHrs: Number(payDownHrs || 0),
        opRate: Number(payOpRate || 0),
        idleRate: Number(payIdleRate || 0),
        advanceTaken: Number(payAdvanceTaken || 0),
        applyWht: payApplyWht,
        whtRatePercent: 2,
        issuedMaterialsCost: Number(payIssuedMatCost || 0),
        miscellaneousCosts: Number(payMiscCosts || 0),
        remark: payRemark,
        checkedBy: payCheckedBy,
        approvedBy: payApprovedBy,
        authorizedBy: payAuthorizedBy,
        status: payStatus,
        isVoid: payVoid,
        isLocked: payLocked,
        issuedMaterials: payMaterials.map((m) => ({
          ...m,
          costCategory: m.costCategory === "MISCELLANEOUS" ? "MISCELLANEOUS" : "MATERIAL",
        })),
      });
      if (res.success) {
        if (res.paymentId) setPayId(res.paymentId);
        notify("ok", "Monthly Rented Machineries Payment Request saved.");
        router.refresh();
      } else {
        notify("err", res.message || "Failed to save Payment Request.");
      }
    });
  };

  // Summary KPIs
  const kpis = useMemo(() => {
    const activeAgreements = agreements.filter((a) => !a.isVoid && a.status === "ACTIVE").length;
    const totalRegisters = registers.filter((r) => !r.isVoid).length;
    const totalAdvances = advances.filter((a) => !a.isVoid).reduce((s, a) => s + a.advanceAmount, 0);
    const totalNetPayments = payments.filter((p) => !p.isVoid).reduce((s, p) => s + p.netPayment, 0);
    return { activeAgreements, totalRegisters, totalAdvances, totalNetPayments };
  }, [agreements, registers, advances, payments]);

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-800 p-5 text-white shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="w-3.5 h-3.5" /> TNT Machinery Op-Mgt Suite • Ethiopian &amp; G.C. Dual Calendar
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Rented Machineries, Daily Time Utilization &amp; Payment Command
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              የኪራይ ማሽነሪዎች ስምምነት፣ ዕለታዊ የስራ ሰዓት መመዝገቢያ (T/K/M/L)፣ የአከራዮች ቅድሚያ ክፍያ እና ወርሃዊ የክፍያ መጠየቂያ
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsDailyReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold border border-white/15"
            >
              <Printer className="w-4 h-4 text-sky-300" /> Daily Time Reports
            </button>
            <button
              type="button"
              onClick={() => setIsPaymentReportModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold shadow"
            >
              <FileText className="w-4 h-4" /> Payment Reports (8 Modes)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Active Rent Agreements</div>
            <div className="text-xl font-bold text-white mt-0.5">{kpis.activeAgreements} <span className="text-xs font-normal text-slate-400">/ {agreements.length}</span></div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Daily Time Registers</div>
            <div className="text-xl font-bold text-sky-300 mt-0.5">{kpis.totalRegisters}</div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Lessors&apos; Advances</div>
            <div className="text-xl font-bold text-amber-300 mt-0.5">{kpis.totalAdvances.toLocaleString()} ETB</div>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-3">
            <div className="text-[11px] uppercase text-slate-400 font-semibold">Monthly Net Payments</div>
            <div className="text-xl font-bold text-emerald-300 mt-0.5">{kpis.totalNetPayments.toLocaleString()} ETB</div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
            feedback.type === "ok"
              ? "bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-300 text-red-800 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {feedback.type === "ok" ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {[
          { key: "time_register" as const, label: "1. Daily Time Utilization Register", icon: Clock },
          { key: "agreements" as const, label: "2. Rented Machineries Agreements", icon: FileText },
          { key: "advances" as const, label: "3. Lessors' Advance Payment", icon: DollarSign },
          { key: "monthly_payments" as const, label: "4. Monthly Rented Payment & Reports", icon: Calculator },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                active
                  ? "bg-indigo-600 text-white shadow-md"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: EQUIPMENT DAILY TIME UTILIZATION REGISTER                    */}
      {/* =================================================================== */}
      {activeTab === "time_register" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRegTimeFormat((prev) => (prev === "ETH_12" ? "HR_24" : "ETH_12"))}
                className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold"
              >
                {regTimeFormat === "ETH_12" ? "12-Hr Ethiopian (T/K/M/L)" : "24-Hr Standard Format"}
              </button>
              <button
                type="button"
                onClick={resetNewRegister}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> New Register Sheet
              </button>
              {regId && (
                <button
                  type="button"
                  onClick={() => {
                    if (!confirm("Delete this Time Register sheet?")) return;
                    startTransition(async () => {
                      const res = await deleteMachineryTimeRegister(regId);
                      if (res.success) {
                        notify("ok", "Time Register deleted.");
                        resetNewRegister();
                        router.refresh();
                      } else notify("err", res.message || "Delete failed.");
                    });
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPrintPayload({
                    kind: "DAILY_TIME_BY_PROJECT",
                    title: "Daily Equipment's Time Register by Project",
                    projectName: projects.find((p) => p.id === regProjectId)?.name || "All Projects",
                    dateFrom: regGcDate,
                    dateFromEth: toEthShort(regGcDate),
                    dateTo: regGcDate,
                    dateToEth: toEthShort(regGcDate),
                    preparedBy: regPreparedBy,
                    checkedBy: regCheckedBy,
                    approvedBy: regApprovedBy,
                    rows: regLines.map((l) => ({
                      ...l,
                      gcDate: regGcDate,
                      ethDate: toEthShort(regGcDate),
                      shift: regShift,
                      refNo: regRefNo || "DRAFT",
                      projectName: projects.find((p) => p.id === regProjectId)?.name || "",
                    })),
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5 text-indigo-600" /> By Project
              </button>
              <button
                type="button"
                onClick={() =>
                  setPrintPayload({
                    kind: "DAILY_TIME_CHECKUP",
                    title: "Display Daily Time Register For Check-up",
                    projectName: projects.find((p) => p.id === regProjectId)?.name || "All Projects",
                    dateFrom: regGcDate,
                    dateFromEth: toEthShort(regGcDate),
                    dateTo: regGcDate,
                    dateToEth: toEthShort(regGcDate),
                    preparedBy: regPreparedBy,
                    checkedBy: regCheckedBy,
                    approvedBy: regApprovedBy,
                    rows: regLines.map((l) => ({
                      ...l,
                      gcDate: regGcDate,
                      ethDate: toEthShort(regGcDate),
                      shift: regShift,
                      refNo: regRefNo || "DRAFT",
                      projectName: projects.find((p) => p.id === regProjectId)?.name || "",
                    })),
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600" /> Check-up Print
              </button>
              <button
                type="button"
                onClick={() =>
                  setPrintPayload({
                    kind: "DAILY_COLLECTION_SHEET",
                    title: "Daily Equip Data Collection Sheet",
                    projectName: projects.find((p) => p.id === regProjectId)?.name || "",
                    dateFrom: regGcDate,
                    dateFromEth: toEthShort(regGcDate),
                    dateTo: regGcDate,
                    dateToEth: toEthShort(regGcDate),
                    preparedBy: regPreparedBy,
                    checkedBy: regCheckedBy,
                    approvedBy: regApprovedBy,
                    rows: [],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-semibold"
              >
                <Printer className="w-3.5 h-3.5 text-amber-600" /> Blank Collection Sheet
              </button>
            </div>
          </div>

          {/* Header Controls */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-end">
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Project</label>
              <SearchableSelect
                options={projectOptions}
                value={regProjectId}
                onChange={setRegProjectId}
                placeholder="Select Project..."
                size="sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">GC Date</label>
              <input
                type="date"
                value={regGcDate}
                onChange={(e) => setRegGcDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-red-700 dark:text-red-400 mb-1">Eth Date</label>
              <input
                type="text"
                readOnly
                value={toEthShort(regGcDate)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono"
              />
            </div>
            <div className="md:col-span-1">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Shift</label>
              <select
                value={regShift}
                onChange={(e) => setRegShift(e.target.value as "Day" | "Night")}
                className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="Day">Day</option>
                <option value="Night">Night</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-center gap-3 pb-1.5">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={regVoid} onChange={(e) => setRegVoid(e.target.checked)} />
                <span className="font-semibold text-red-600">Void</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={regLocked} onChange={(e) => setRegLocked(e.target.checked)} />
                <span className="font-semibold">Locked</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={regChecked} onChange={(e) => setRegChecked(e.target.checked)} />
                <span className="font-semibold text-emerald-600">Checked</span>
              </label>
            </div>
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Find Ref No</label>
              <SearchableSelect
                options={registers.map((r) => ({
                  value: r.id,
                  label: r.refNo,
                  subLabel: `${r.ethDate} • ${r.projectName || "All"}`,
                }))}
                value={regId || ""}
                onChange={(v) => {
                  const found = registers.find((r) => r.id === v);
                  if (found) loadRegisterIntoForm(found);
                }}
                placeholder={regRefNo || "Auto / Find Ref..."}
                size="sm"
                allowCustom={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs items-center">
            <div className="md:col-span-3 flex items-center gap-2">
              <span className="font-semibold text-slate-500">Ref.No:</span>
              <input
                value={regRefNo}
                onChange={(e) => setRegRefNo(e.target.value)}
                placeholder="Auto e.g. Bis00327"
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 w-36 font-mono font-semibold"
              />
            </div>
            <div className="md:col-span-9 flex justify-between items-center">
              <button
                type="button"
                onClick={() => setRegAllFilter((v) => !v)}
                className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                  regAllFilter ? "bg-indigo-50 border-indigo-400 text-indigo-700" : "bg-slate-100 border-slate-300 text-slate-700"
                }`}
              >
                {regAllFilter ? "All Registers Shown" : "Filtered by Selected Project"}
              </button>
              <button
                type="button"
                onClick={() => setRegLines((prev) => [...prev, emptyRegisterLine(prev.length + 1, regTimeFormat)])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Equipment Row
              </button>
            </div>
          </div>

          {/* Utilization Spreadsheet Grid matching screenshot 1 */}
          <div className="overflow-x-auto border border-slate-300 dark:border-slate-700 rounded-xl">
            <table className="w-full text-[11px] border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                <tr>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-1 min-w-32">Equip Type</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-1 min-w-32">Plate No</th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-center">1st Half Hr</th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-center">2nd Half Hr</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Worked Hrs</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Idle Hrs</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Idle Reason</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Down Hrs</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Down Reason</th>
                  <th colSpan={3} className="border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-center">Engine Hr/Km</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Fuel Ltrs</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1">Hr/Km Reading</th>
                  <th colSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-center">Operator Name</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-2 py-1 min-w-32">Type of Work</th>
                  <th rowSpan={2} className="border border-slate-300 dark:border-slate-700 px-1.5 py-1" />
                </tr>
                <tr>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">Start</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">End</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">Start</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">End</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">Initial</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">Final</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5">Diff</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 min-w-28">1st Half</th>
                  <th className="border border-slate-300 dark:border-slate-700 px-1.5 py-0.5 min-w-28">2nd Half</th>
                </tr>
              </thead>
              <tbody>
                {regLines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <SearchableSelect
                        options={equipTypeOptions}
                        value={line.equipType}
                        onChange={(v) => updateRegLine(idx, { equipType: v })}
                        placeholder="Equip..."
                        size="sm"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <SearchableSelect
                        options={plateSearchOptions}
                        value={line.plateNo}
                        onChange={(v) => updateRegLine(idx, { plateNo: v })}
                        placeholder="Plate No..."
                        size="sm"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.firstHalfStart}
                        onChange={(e) => updateRegLine(idx, { firstHalfStart: e.target.value })}
                        placeholder="12:00T"
                        className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.firstHalfEnd}
                        onChange={(e) => updateRegLine(idx, { firstHalfEnd: e.target.value })}
                        placeholder="06:00K"
                        className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.secondHalfStart}
                        onChange={(e) => updateRegLine(idx, { secondHalfStart: e.target.value })}
                        placeholder="06:00K"
                        className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.secondHalfEnd}
                        onChange={(e) => updateRegLine(idx, { secondHalfEnd: e.target.value })}
                        placeholder="05:00M"
                        className="w-16 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.workedHrs}
                        onChange={(e) => updateRegLine(idx, { workedHrs: Number(e.target.value) })}
                        className="w-14 px-1 py-1 text-right font-bold rounded border border-slate-300 dark:border-slate-700 bg-emerald-50/50 dark:bg-emerald-950/30"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.idleHrs}
                        onChange={(e) => updateRegLine(idx, { idleHrs: Number(e.target.value) })}
                        className="w-12 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <select
                        value={line.idleReason}
                        onChange={(e) => updateRegLine(idx, { idleReason: e.target.value })}
                        className="w-14 px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        <option value="">—</option>
                        {IDLE_REASON_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.downHrs}
                        onChange={(e) => updateRegLine(idx, { downHrs: Number(e.target.value) })}
                        className="w-12 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <select
                        value={line.downReason}
                        onChange={(e) => updateRegLine(idx, { downReason: e.target.value })}
                        className="w-14 px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        <option value="">—</option>
                        {DOWN_REASON_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.code}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.engineInitial}
                        onChange={(e) => updateRegLine(idx, { engineInitial: Number(e.target.value) })}
                        className="w-16 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.engineFinal}
                        onChange={(e) => updateRegLine(idx, { engineFinal: Number(e.target.value) })}
                        className="w-16 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 text-right font-mono font-semibold">
                      {line.engineDiff.toFixed(1)}
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.fuelLtrs}
                        onChange={(e) => updateRegLine(idx, { fuelLtrs: Number(e.target.value) })}
                        className="w-14 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        type="number"
                        step="0.01"
                        value={line.hrKmReading}
                        onChange={(e) => updateRegLine(idx, { hrKmReading: Number(e.target.value) })}
                        className="w-16 px-1 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.operator1stHalf}
                        onChange={(e) => updateRegLine(idx, { operator1stHalf: e.target.value })}
                        placeholder="Op 1..."
                        className="w-24 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input
                        value={line.operator2ndHalf}
                        onChange={(e) => updateRegLine(idx, { operator2ndHalf: e.target.value })}
                        placeholder="Op 2..."
                        className="w-24 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <SearchableSelect
                        options={workTypeOptions}
                        value={line.typeOfWork}
                        onChange={(v) => updateRegLine(idx, { typeOfWork: v })}
                        placeholder="Work..."
                        size="sm"
                      />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                      <button
                        type="button"
                        onClick={() => setRegLines((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Idle / Shifts / Down Legend Box matching screenshot 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px]">
            <div className="lg:col-span-5">
              <div className="font-bold text-red-700 dark:text-red-400 underline mb-1">Idle Time Reasons:</div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-slate-700 dark:text-slate-300">
                {IDLE_REASON_CODES.map((c) => (
                  <div key={c.code}>
                    <strong>{c.code}</strong> - {c.label}
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 border border-slate-300 dark:border-slate-600 rounded-lg p-2 bg-white dark:bg-slate-900">
              <div className="font-bold text-red-700 dark:text-red-400 underline text-center mb-1">Shifts (Ethiopian Clock):</div>
              <div className="grid grid-cols-2 gap-2 text-slate-700 dark:text-slate-300">
                <div>
                  <div className="font-bold">Day - 12:00T - 12:00K</div>
                  <div>1st Half: 12:00T - 6:00K</div>
                  <div>2nd Half: 6:00K - 12:00K</div>
                </div>
                <div>
                  <div className="font-bold">Night - 12:00K - 12:00T</div>
                  <div>1st Half: 11:59K - 5:59M</div>
                  <div>2nd Half: 6:00L - 12:00T</div>
                </div>
              </div>
            </div>
            <div className="lg:col-span-3">
              <div className="font-bold text-red-700 dark:text-red-400 underline mb-1">Down Time Reasons:</div>
              <div className="space-y-0.5 text-slate-700 dark:text-slate-300">
                {DOWN_REASON_CODES.map((c) => (
                  <div key={c.code}>
                    <strong>{c.code}</strong> - {c.label}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Signatories + Navigation + Save */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Prepared by</label>
              <SearchableSelect options={employeeOptions} value={regPreparedBy} onChange={setRegPreparedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Checked by</label>
              <SearchableSelect options={employeeOptions} value={regCheckedBy} onChange={setRegCheckedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Approved by</label>
              <SearchableSelect options={employeeOptions} value={regApprovedBy} onChange={setRegApprovedBy} placeholder="Staff..." size="sm" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                disabled={currentRegIdx <= 0}
                onClick={() => currentRegIdx > 0 && loadRegisterIntoForm(filteredRegisters[currentRegIdx - 1])}
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span>
                Record <strong>{currentRegIdx >= 0 ? currentRegIdx + 1 : 0}</strong> of{" "}
                <strong>{filteredRegisters.length}</strong>
              </span>
              <button
                type="button"
                disabled={currentRegIdx < 0 || currentRegIdx >= filteredRegisters.length - 1}
                onClick={() =>
                  currentRegIdx >= 0 &&
                  currentRegIdx < filteredRegisters.length - 1 &&
                  loadRegisterIntoForm(filteredRegisters[currentRegIdx + 1])
                }
                className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <button
              type="button"
              disabled={isPending}
              onClick={handleSaveRegister}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {isPending ? "Saving..." : "Save Time Utilization Register"}
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: RENTED MACHINERIES AGREEMENT DATA ENTRY                      */}
      {/* =================================================================== */}
      {activeTab === "agreements" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 max-w-2xl">
              <div>
                <label className="block font-bold text-red-700 dark:text-red-400 mb-1">Search Owner</label>
                <SearchableSelect
                  options={ownerSearchOptions}
                  value={agId || ""}
                  onChange={(v) => {
                    const found = agreements.find((a) => a.id === v);
                    if (found) loadAgreementIntoForm(found);
                  }}
                  placeholder="Search Owner / Lessor..."
                  size="sm"
                  allowCustom={false}
                />
              </div>
              <div>
                <label className="block font-bold text-red-700 dark:text-red-400 mb-1">Search Plate No</label>
                <SearchableSelect
                  options={plateSearchOptions}
                  value={agPlateNo}
                  onChange={(v) => {
                    const found = agreements.find((a) => a.plateNumber === v);
                    if (found) loadAgreementIntoForm(found);
                  }}
                  placeholder="Search Plate No..."
                  size="sm"
                  allowCustom={false}
                />
              </div>
            </div>
            <button
              type="button"
              onClick={resetNewAgreement}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              <Plus className="w-4 h-4" /> New Agreement
            </button>
          </div>

          {/* Core Identity & Control Flags */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-4 space-y-2">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Owner *</label>
                <input
                  value={agOwner}
                  onChange={(e) => setAgOwner(e.target.value)}
                  placeholder="e.g. Ayele Getachew Kebede"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">የባለቤቱ ስም (Amharic)</label>
                <input
                  value={agOwnerAmh}
                  onChange={(e) => setAgOwnerAmh(e.target.value)}
                  placeholder="የባለቤቱ ስም በአማርኛ"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Licence Type</label>
                <select
                  value={agLicence}
                  onChange={(e) => setAgLicence(e.target.value as "VAT" | "TOT" | "None")}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  {LICENCE_TYPES.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt === "VAT" ? "VAT (15%)" : lt === "TOT" ? "TOT (10%)" : "None (0%)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-5 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">TINNo</label>
                  <input
                    value={agTin}
                    onChange={(e) => setAgTin(e.target.value)}
                    placeholder="0000000000"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
                <div className="flex items-end gap-3 pb-1.5">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={agVoid} onChange={(e) => setAgVoid(e.target.checked)} />
                    <span className="font-semibold text-red-600">Void</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={agLocked} onChange={(e) => setAgLocked(e.target.checked)} />
                    <span className="font-semibold">Locked</span>
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input type="checkbox" checked={agChecked} onChange={(e) => setAgChecked(e.target.checked)} />
                    <span className="font-semibold text-emerald-600">Checked</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Address / Tel</label>
                <textarea
                  rows={3}
                  value={agAddress}
                  onChange={(e) => setAgAddress(e.target.value)}
                  placeholder="k/ketema bole qebele 04, phone 0911..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="md:col-span-3 space-y-2">
              <div>
                <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Ref.No</label>
                <input
                  value={agRefNo}
                  onChange={(e) => setAgRefNo(e.target.value)}
                  placeholder="Auto e.g. 00101"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Date (GC)</label>
                  <input
                    type="date"
                    value={agDate}
                    onChange={(e) => setAgDate(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-red-700 dark:text-red-400 mb-1">Eth Date</label>
                  <input
                    type="text"
                    readOnly
                    value={toEthShort(agDate)}
                    className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-red-700 dark:text-red-400 mb-1">Manual Ref.No.</label>
                <input
                  value={agManualRef}
                  onChange={(e) => setAgManualRef(e.target.value)}
                  placeholder="Manual ref / contract date..."
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>
          </div>

          {/* Machine Specs Row */}
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Equip Type *</label>
              <SearchableSelect options={equipTypeOptions} value={agEquipType} onChange={setAgEquipType} size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Plate No *</label>
              <input
                value={agPlateNo}
                onChange={(e) => setAgPlateNo(e.target.value)}
                placeholder="e.g. 3-45615 / DZ-0934"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Make/Model</label>
              <input
                value={agMakeModel}
                onChange={(e) => setAgMakeModel(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Mfg Year</label>
              <input
                type="number"
                value={agMfgYear}
                onChange={(e) => setAgMfgYear(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Km/Hr Reading</label>
              <input
                type="number"
                step="0.01"
                value={agKmHrReading}
                onChange={(e) => setAgKmHrReading(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Capacity M3(Hp)</label>
              <input
                value={agCapacity}
                onChange={(e) => setAgCapacity(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Fuel Filled (Ltrs)</label>
              <input
                type="number"
                step="0.01"
                value={agFuelFilled}
                onChange={(e) => setAgFuelFilled(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Contract Duration</label>
              <input
                value={agDuration}
                onChange={(e) => setAgDuration(e.target.value)}
                placeholder="Unlimited"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Contract Status</label>
              <select
                value={agStatus}
                onChange={(e) => setAgStatus(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              >
                <option value="ACTIVE">Active</option>
                <option value="DRAFT">Draft</option>
                <option value="SUSPENDED">Suspended</option>
                <option value="COMPLETED">Completed</option>
                <option value="TERMINATED">Terminated</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Rented For Project</label>
              <SearchableSelect options={projectOptions} value={agProjectId} onChange={setAgProjectId} placeholder="Select Project..." size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Minimum Hour/day</label>
              <input
                type="number"
                step="0.5"
                value={agMinHrDay}
                onChange={(e) => setAgMinHrDay(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Remark</label>
            <input
              value={agRemark}
              onChange={(e) => setAgRemark(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>

          {/* Agreed Rate Section matching screenshot 2 */}
          <div className="rounded-xl border border-slate-300 dark:border-slate-700 p-4 bg-slate-50/60 dark:bg-slate-800/40 space-y-4">
            <div className="font-bold text-red-700 dark:text-red-400">Agreed Rate</div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-3">
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
                  <div className="font-semibold italic text-indigo-700 dark:text-indigo-300">For Machinery</div>
                  <div className="flex items-center gap-2">
                    <span className="w-28">Operational Rate</span>
                    <input
                      type="number"
                      step="0.01"
                      value={agOpRate}
                      onChange={(e) => setAgOpRate(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold"
                    />
                    <span className="w-12 text-slate-500">birr/hr</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28">Idle Rate</span>
                    <input
                      type="number"
                      step="0.01"
                      value={agIdleRate}
                      onChange={(e) => setAgIdleRate(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold"
                    />
                    <span className="w-12 text-slate-500">birr/hr</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
                  <div className="font-semibold italic text-indigo-700 dark:text-indigo-300">For Vehicle</div>
                  <div className="flex items-center gap-2">
                    <span className="w-28">Day Rate</span>
                    <input
                      type="number"
                      step="0.01"
                      value={agDayRate}
                      onChange={(e) => setAgDayRate(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold"
                    />
                    <span className="w-12 text-slate-500">birr/day</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-28">Night Rate</span>
                    <input
                      type="number"
                      step="0.01"
                      value={agNightRate}
                      onChange={(e) => setAgNightRate(e.target.value)}
                      className="flex-1 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold"
                    />
                    <span className="w-12 text-slate-500">birr/day</span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold italic text-indigo-700 dark:text-indigo-300">For Dump Trucks (Distance Slabs)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAgDumpSlabs((prev) => [
                        ...prev,
                        { serNo: prev.length + 1, fromKm: 0, toKm: 0, ratePerM3Km: 0 },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 font-semibold"
                  >
                    <Plus className="w-3 h-3" /> Add Slab
                  </button>
                </div>
                <table className="w-full border-collapse text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800">
                    <tr>
                      <th className="border border-slate-300 dark:border-slate-700 p-1.5">Ser No</th>
                      <th className="border border-slate-300 dark:border-slate-700 p-1.5">From Km</th>
                      <th className="border border-slate-300 dark:border-slate-700 p-1.5">To Km</th>
                      <th className="border border-slate-300 dark:border-slate-700 p-1.5">Rate (birr/m3/Km)</th>
                      <th className="border border-slate-300 dark:border-slate-700 p-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {agDumpSlabs.map((slab, i) => (
                      <tr key={i}>
                        <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">{i + 1}</td>
                        <td className="border border-slate-200 dark:border-slate-700 p-1">
                          <input
                            type="number"
                            step="0.1"
                            value={slab.fromKm}
                            onChange={(e) =>
                              setAgDumpSlabs((prev) =>
                                prev.map((s, idx) => (idx === i ? { ...s, fromKm: Number(e.target.value) } : s))
                              )
                            }
                            className="w-full px-2 py-1 text-right rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-1">
                          <input
                            type="number"
                            step="0.1"
                            value={slab.toKm}
                            onChange={(e) =>
                              setAgDumpSlabs((prev) =>
                                prev.map((s, idx) => (idx === i ? { ...s, toKm: Number(e.target.value) } : s))
                              )
                            }
                            className="w-full px-2 py-1 text-right rounded border border-slate-200 dark:border-slate-700 bg-transparent"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-1">
                          <input
                            type="number"
                            step="0.01"
                            value={slab.ratePerM3Km}
                            onChange={(e) =>
                              setAgDumpSlabs((prev) =>
                                prev.map((s, idx) => (idx === i ? { ...s, ratePerM3Km: Number(e.target.value) } : s))
                              )
                            }
                            className="w-full px-2 py-1 text-right rounded border border-slate-200 dark:border-slate-700 bg-transparent font-semibold"
                          />
                        </td>
                        <td className="border border-slate-200 dark:border-slate-700 p-1 text-center">
                          <button
                            type="button"
                            onClick={() => setAgDumpSlabs((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-red-500"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 items-center">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Gas Oil Rate</span>
                <input
                  type="number"
                  step="0.01"
                  value={agGasOilRate}
                  onChange={(e) => setAgGasOilRate(e.target.value)}
                  className="w-28 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right"
                />
                <span className="text-slate-500">birr/Ltr</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">Gas Oil Subsidy Unit Amount</span>
                <input
                  type="number"
                  step="0.01"
                  value={agGasOilSubsidy}
                  onChange={(e) => setAgGasOilSubsidy(e.target.value)}
                  className="w-28 px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right"
                />
                <span className="text-slate-500">birr/Ltr</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-semibold shrink-0">Prepared by</span>
                <div className="flex-1">
                  <SearchableSelect options={employeeOptions} value={agPreparedBy} onChange={setAgPreparedBy} size="sm" />
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2 text-slate-500">
              {(() => {
                const idx = agreements.findIndex((a) => a.id === agId);
                return (
                  <>
                    <button
                      type="button"
                      disabled={idx <= 0}
                      onClick={() => idx > 0 && loadAgreementIntoForm(agreements[idx - 1])}
                      className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span>
                      Record <strong>{idx >= 0 ? idx + 1 : 0}</strong> of <strong>{agreements.length}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={idx < 0 || idx >= agreements.length - 1}
                      onClick={() => idx >= 0 && idx < agreements.length - 1 && loadAgreementIntoForm(agreements[idx + 1])}
                      className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                );
              })()}
            </div>
            <div className="flex items-center gap-2">
              {agId && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    if (!confirm("Delete this rental agreement?")) return;
                    startTransition(async () => {
                      const res = await deleteRentedMachineryAgreement(agId);
                      if (res.success) {
                        notify("ok", "Agreement deleted.");
                        resetNewAgreement();
                        router.refresh();
                      } else notify("err", res.message || "Delete failed.");
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 font-bold"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={handleSaveAgreement}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> {isPending ? "Saving..." : "Save Rented Machinery Agreement"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: LESSORS' ADVANCE PAYMENT                                     */}
      {/* =================================================================== */}
      {activeTab === "advances" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Lessors&apos; Advance Payment Voucher
              </h3>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetNewAdvance}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> New Advance
                </button>
                {advLessor && (
                  <button
                    type="button"
                    onClick={() =>
                      setPrintPayload({
                        kind: "LESSOR_ADVANCE",
                        advance: {
                          id: advId || "preview",
                          refNo: advRefNo || "00001",
                          issueDate: advIssueDate,
                          issueDateEth: toEthShort(advIssueDate),
                          agreementId: null,
                          lessorName: advLessor,
                          equipType: advEquipType,
                          plateNo: advPlateNo,
                          projectId: advProjectId || null,
                          projectName: advProjectName || projects.find((p) => p.id === advProjectId)?.name || "",
                          advanceAmount: Number(advAmount || 0),
                          returnDate: advReturnDate,
                          returnDateEth: toEthShort(advReturnDate),
                          isVoid: advVoid,
                          isLocked: advLocked,
                          isChecked: advChecked,
                          remark: advRemark,
                          preparedBy: advPreparedBy,
                          checkedBy: advCheckedBy,
                          approvedBy: advApprovedBy,
                          receivedBy: advReceivedBy,
                          createdAt: new Date().toISOString(),
                        },
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Preview ...
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Plate No (Auto-links Agreement) *</label>
                <SearchableSelect
                  options={plateSearchOptions}
                  value={advPlateNo}
                  onChange={(v, opt) => {
                    setAdvPlateNo(v);
                    const ag = (opt?.data as SerializedOpMgtAgreement | undefined) || plateAgreementMap.get(v.toUpperCase());
                    if (ag) {
                      setAdvLessor(ag.vendorOrCustomerName);
                      setAdvEquipType(ag.category);
                      if (ag.projectId) setAdvProjectId(ag.projectId);
                      if (ag.projectName) setAdvProjectName(ag.projectName);
                    }
                  }}
                  placeholder="Select or type Plate No..."
                  size="sm"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Lessor Name *</label>
                <input
                  value={advLessor}
                  onChange={(e) => setAdvLessor(e.target.value)}
                  placeholder="e.g. ZAID G/MESKEL G/MAREYAM"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Equipment Type</label>
                <SearchableSelect options={equipTypeOptions} value={advEquipType} onChange={setAdvEquipType} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Current Project of Machine</label>
                <SearchableSelect
                  options={projectOptions}
                  value={advProjectId}
                  onChange={(v, opt) => {
                    setAdvProjectId(v);
                    setAdvProjectName(opt?.label || "");
                  }}
                  size="sm"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Advance Amount (ETB) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={advAmount}
                  onChange={(e) => setAdvAmount(e.target.value)}
                  placeholder="120000.00"
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold"
                />
                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-0.5 font-medium">
                  Amount should include 15% VAT and 2% withholding
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Ref.No.</label>
                  <input
                    value={advRefNo}
                    onChange={(e) => setAdvRefNo(e.target.value)}
                    placeholder="Auto e.g. 00001"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Issue Date</label>
                  <input
                    type="date"
                    value={advIssueDate}
                    onChange={(e) => setAdvIssueDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Last Date to be Returned (G.C.)</label>
                <input
                  type="date"
                  value={advReturnDate}
                  onChange={(e) => setAdvReturnDate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold text-red-700 dark:text-red-400 mb-1">Eth Date (Return Date)</label>
                <input
                  type="text"
                  readOnly
                  value={toEthShort(advReturnDate)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={advVoid} onChange={(e) => setAdvVoid(e.target.checked)} />
                <span className="font-semibold text-red-600">Void</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={advLocked} onChange={(e) => setAdvLocked(e.target.checked)} />
                <span className="font-semibold">Locked</span>
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={advChecked} onChange={(e) => setAdvChecked(e.target.checked)} />
                <span className="font-semibold text-emerald-600">Checked</span>
              </label>
            </div>

            <div>
              <label className="block font-semibold mb-1">Remark</label>
              <textarea
                rows={3}
                value={advRemark}
                onChange={(e) => setAdvRemark(e.target.value)}
                placeholder="ADVANCE WILL BE PAID FOR 30 DAYS..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="block font-semibold mb-1">Prepared by</label>
                <SearchableSelect options={employeeOptions} value={advPreparedBy} onChange={setAdvPreparedBy} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Checked by</label>
                <SearchableSelect options={employeeOptions} value={advCheckedBy} onChange={setAdvCheckedBy} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Approved by</label>
                <SearchableSelect options={employeeOptions} value={advApprovedBy} onChange={setAdvApprovedBy} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Received by</label>
                <SearchableSelect options={employeeOptions} value={advReceivedBy} onChange={setAdvReceivedBy} size="sm" />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2 text-slate-500">
                {(() => {
                  const idx = advances.findIndex((a) => a.id === advId);
                  return (
                    <>
                      <button
                        type="button"
                        disabled={idx <= 0}
                        onClick={() => idx > 0 && loadAdvanceIntoForm(advances[idx - 1])}
                        className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span>
                        Record <strong>{idx >= 0 ? idx + 1 : 0}</strong> of <strong>{advances.length}</strong>
                      </span>
                      <button
                        type="button"
                        disabled={idx < 0 || idx >= advances.length - 1}
                        onClick={() => idx >= 0 && idx < advances.length - 1 && loadAdvanceIntoForm(advances[idx + 1])}
                        className="p-1.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  );
                })()}
              </div>
              <div className="flex items-center gap-2">
                {advId && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm("Delete this Lessor Advance Payment?")) return;
                      startTransition(async () => {
                        const res = await deleteLessorAdvancePayment(advId);
                        if (res.success) {
                          notify("ok", "Advance Payment deleted.");
                          resetNewAdvance();
                          router.refresh();
                        } else notify("err", res.message || "Delete failed.");
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 font-bold"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                )}
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSaveAdvance}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow disabled:opacity-50"
                >
                  <Save className="w-4 h-4" /> Save Advance Payment
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
            <h4 className="font-bold text-slate-900 dark:text-white">Recorded Lessors&apos; Advances ({advances.length})</h4>
            <div className="space-y-2 max-h-[560px] overflow-y-auto">
              {advances.length === 0 ? (
                <div className="p-8 text-center text-slate-400">No advance payments recorded yet.</div>
              ) : (
                advances.map((a) => (
                  <div
                    key={a.id}
                    onClick={() => loadAdvanceIntoForm(a)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      advId === a.id
                        ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono font-bold text-indigo-600">Ref {a.refNo}</span>
                        {a.isVoid && <span className="ml-2 px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-bold">VOID</span>}
                        {a.isLocked && <Lock className="inline w-3 h-3 ml-1.5 text-slate-400" />}
                        <div className="font-bold text-slate-900 dark:text-white mt-0.5">{a.lessorName}</div>
                        <div className="text-[11px] text-slate-500">{a.equipType} • {a.plateNo} • {a.projectName || "—"}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-700 dark:text-emerald-400">{a.advanceAmount.toLocaleString()} ETB</div>
                        <div className="text-[10px] text-slate-400">{a.issueDateEth}</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: MONTHLY RENTED MACHINERIES PAYMENT REQUEST & REPORTS         */}
      {/* =================================================================== */}
      {activeTab === "monthly_payments" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Monthly Rented Machineries Payment Request
                </h3>
                <p className="text-[11px] text-slate-500">
                  From: Equipment Operations Department • To: Finance Department
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resetNewPayment}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  <Plus className="w-3.5 h-3.5" /> New Request
                </button>
                <button
                  type="button"
                  onClick={handlePullTimeAndAdvances}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Pull Time &amp; Advances
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPrintPayload({
                      kind: "MONTHLY_PAYMENT_REQUEST",
                      payment: {
                        id: payId || "preview",
                        requestNo: payReqNo || "DRAFT",
                        contractNo: payContractNo || null,
                        manualRefNo: payManualRef || null,
                        contractDateEth: payContractDateEth || null,
                        cpvNo: payCpvNo || null,
                        agreementId: payAgreementId || null,
                        projectId: payProjectId || null,
                        projectName: projects.find((p) => p.id === payProjectId)?.name || null,
                        lessorName: payLessorName,
                        tinNo: payTinNo || null,
                        licenceType: payLicenceType,
                        plateNo: payPlateNo,
                        equipType: payEquipType,
                        dateFrom: payDateFrom,
                        dateFromEth: toEthShort(payDateFrom),
                        dateTo: payDateTo,
                        dateToEth: toEthShort(payDateTo),
                        ...livePaymentCalc,
                        remark: payRemark || null,
                        checkedBy: payCheckedBy || null,
                        approvedBy: payApprovedBy || null,
                        authorizedBy: payAuthorizedBy || null,
                        status: payStatus,
                        isVoid: payVoid,
                        isLocked: payLocked,
                        issuedMaterials: payMaterials.map((m) => ({
          ...m,
          costCategory: m.costCategory === "MISCELLANEOUS" ? "MISCELLANEOUS" : "MATERIAL",
        })),
                        createdAt: new Date().toISOString(),
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 font-bold"
                >
                  <Printer className="w-3.5 h-3.5" /> Preview Request
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Plate No (Auto-loads Agreement Rates) *</label>
                <SearchableSelect
                  options={plateSearchOptions}
                  value={payPlateNo}
                  onChange={(v, opt) => {
                    setPayPlateNo(v);
                    const ag = (opt?.data as SerializedOpMgtAgreement | undefined) || plateAgreementMap.get(v.toUpperCase());
                    if (ag) {
                      setPayAgreementId(ag.id);
                      setPayContractNo(ag.agreementNo);
                      setPayManualRef(ag.manualRefNo || "");
                      setPayContractDateEth(ag.agreementDateEth);
                      setPayLessorName(ag.vendorOrCustomerName);
                      setPayTinNo(ag.vendorOrCustomerTin || "");
                      setPayLicenceType((ag.licenceType as "VAT" | "TOT" | "None") || "VAT");
                      setPayEquipType(ag.category);
                      setPayOpRate(String(ag.agreedHourlyRate || 0));
                      setPayIdleRate(String(ag.idleHourlyRate || 0));
                      if (ag.projectId) setPayProjectId(ag.projectId);
                    }
                  }}
                  placeholder="Select Machine Plate..."
                  size="sm"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Date From ({toEthShort(payDateFrom)} E.C.)</label>
                <input
                  type="date"
                  value={payDateFrom}
                  onChange={(e) => setPayDateFrom(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Date To ({toEthShort(payDateTo)} E.C.)</label>
                <input
                  type="date"
                  value={payDateTo}
                  onChange={(e) => setPayDateTo(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="col-span-2">
                <label className="block font-semibold mb-1">Lessor Name *</label>
                <input
                  value={payLessorName}
                  onChange={(e) => setPayLessorName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">TINNo</label>
                <input
                  value={payTinNo}
                  onChange={(e) => setPayTinNo(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Licence Type</label>
                <select
                  value={payLicenceType}
                  onChange={(e) => setPayLicenceType(e.target.value as "VAT" | "TOT" | "None")}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="VAT">VAT (15%)</option>
                  <option value="TOT">TOT (10%)</option>
                  <option value="None">None (0%)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Equip Type</label>
                <input
                  value={payEquipType}
                  onChange={(e) => setPayEquipType(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Contract No.</label>
                <input
                  value={payContractNo}
                  onChange={(e) => setPayContractNo(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">CPV No.</label>
                <input
                  value={payCpvNo}
                  onChange={(e) => setPayCpvNo(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Project</label>
                <SearchableSelect options={projectOptions} value={payProjectId} onChange={setPayProjectId} size="sm" />
              </div>
            </div>

            {/* Live Calculation Sheet */}
            <div className="rounded-xl border border-slate-300 dark:border-slate-700 overflow-hidden">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-slate-100 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-200">
                  <tr>
                    <th className="border border-slate-300 dark:border-slate-700 p-2 text-left">Line Item</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2">Op Hrs</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2">Idle Hrs</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2">Down Hrs</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2">Op Rate</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2">Idle Rate</th>
                    <th className="border border-slate-300 dark:border-slate-700 p-2 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 font-semibold">Work Executed Total</td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payOpHrs} onChange={(e) => setPayOpHrs(e.target.value)} className="w-16 px-1.5 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payIdleHrs} onChange={(e) => setPayIdleHrs(e.target.value)} className="w-16 px-1.5 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payDownHrs} onChange={(e) => setPayDownHrs(e.target.value)} className="w-16 px-1.5 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payOpRate} onChange={(e) => setPayOpRate(e.target.value)} className="w-20 px-1.5 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payIdleRate} onChange={(e) => setPayIdleRate(e.target.value)} className="w-20 px-1.5 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right font-bold">
                      {livePaymentCalc.workExecutedTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2">Advance Taken</td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700 p-2 text-right text-slate-500">
                      Deducted prior to VAT/TOT &amp; WHT calculation
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payAdvanceTaken} onChange={(e) => setPayAdvanceTaken(e.target.value)} className="w-full px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold" />
                    </td>
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <td className="border border-slate-200 dark:border-slate-700 p-2 font-bold">Total - Advance Amt</td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right font-bold">
                      {livePaymentCalc.totalLessAdvance.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2">
                      {payLicenceType === "VAT" ? "15% VAT" : payLicenceType === "TOT" ? "10% TOT" : "No VAT/TOT (0%)"}
                    </td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right">
                      {livePaymentCalc.vatOrTotAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr className="bg-indigo-50/50 dark:bg-indigo-950/30">
                    <td className="border border-slate-200 dark:border-slate-700 p-2 font-bold text-indigo-800 dark:text-indigo-300">Invoice from customer</td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right font-bold text-indigo-800 dark:text-indigo-300">
                      {livePaymentCalc.invoiceFromCustomer.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-between">
                      <span>2% Withholding Tax</span>
                      <label className="inline-flex items-center gap-1 cursor-pointer text-[11px]">
                        <input type="checkbox" checked={payApplyWht} onChange={(e) => setPayApplyWht(e.target.checked)} />
                        Apply 2%
                      </label>
                    </td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right">
                      {livePaymentCalc.withholdingTax.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-between">
                      <span>Issued Materials Cost (VAT Incl., Excl. Fuel)</span>
                      <button
                        type="button"
                        onClick={() => setIsMaterialsModalOpen(true)}
                        className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold"
                      >
                        Itemize ({payMaterials.filter((m) => m.costCategory === "MATERIAL").length})
                      </button>
                    </td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payIssuedMatCost} onChange={(e) => setPayIssuedMatCost(e.target.value)} className="w-full px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 flex items-center justify-between">
                      <span>Miscellaneous Costs (VAT Incl., Excl. Fuel)</span>
                      <button
                        type="button"
                        onClick={() => setIsMaterialsModalOpen(true)}
                        className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 text-[10px] font-bold"
                      >
                        Itemize ({payMaterials.filter((m) => m.costCategory === "MISCELLANEOUS").length})
                      </button>
                    </td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-1">
                      <input type="number" step="0.01" value={payMiscCosts} onChange={(e) => setPayMiscCosts(e.target.value)} className="w-full px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
                    </td>
                  </tr>
                  <tr className="bg-emerald-50 dark:bg-emerald-950/40">
                    <td className="border border-slate-200 dark:border-slate-700 p-2 font-bold text-red-700 dark:text-red-400">Net Payment</td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700" />
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right font-bold text-red-700 dark:text-red-400 text-sm">
                      {livePaymentCalc.netPayment.toLocaleString("en-US", { minimumFractionDigits: 2 })} ETB
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 font-bold text-indigo-700 dark:text-indigo-300">Invoice to customer</td>
                    <td colSpan={5} className="border border-slate-200 dark:border-slate-700 text-[11px] text-slate-500 px-2">
                      Note 2: Invoice From Customer = Net Payment + WHT + Invoice To Customer
                    </td>
                    <td className="border border-slate-200 dark:border-slate-700 p-2 text-right font-bold">
                      {livePaymentCalc.invoiceToCustomer.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold mb-1">Checked by</label>
                <SearchableSelect options={employeeOptions} value={payCheckedBy} onChange={setPayCheckedBy} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Approved by</label>
                <SearchableSelect options={employeeOptions} value={payApprovedBy} onChange={setPayApprovedBy} size="sm" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Authorized by</label>
                <SearchableSelect options={employeeOptions} value={payAuthorizedBy} onChange={setPayAuthorizedBy} size="sm" />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Remark</label>
              <input
                value={payRemark}
                onChange={(e) => setPayRemark(e.target.value)}
                placeholder="e.g. Bishoftu Airlines Project (Abusera)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={payStatus}
                  onChange={(e) => setPayStatus(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  <option value="DRAFT">DRAFT</option>
                  <option value="CHECKED">CHECKED</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="POSTED">POSTED</option>
                  <option value="HANDED_OVER">HANDED_OVER</option>
                </select>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={payVoid} onChange={(e) => setPayVoid(e.target.checked)} />
                  <span className="font-semibold text-red-600">Void</span>
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input type="checkbox" checked={payLocked} onChange={(e) => setPayLocked(e.target.checked)} />
                  <span className="font-semibold">Locked</span>
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {payId && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm("Delete this Monthly Payment Request?")) return;
                      startTransition(async () => {
                        const res = await deleteMonthlyPaymentRequest(payId);
                        if (res.success) {
                          notify("ok", "Payment Request deleted.");
                          resetNewPayment();
                          router.refresh();
                        } else notify("err", res.message || "Delete failed.");
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 font-bold"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                )}
                {payId && !payCpvNo && !payVoid && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      if (!confirm("Post this Monthly Payment Request to Finance Accounts Payable (creates a Payment Voucher & locks request)?")) return;
                      startTransition(async () => {
                        const res = await postMonthlyPaymentToFinance(payId);
                        if (res.success && res.voucherNo) {
                          setPayCpvNo(res.voucherNo);
                          setPayStatus("POSTED");
                          setPayLocked(true);
                          notify("ok", `Posted to Finance Accounts Payable as CPV / Voucher ${res.voucherNo}.`);
                          router.refresh();
                        } else notify("err", res.message || "Posting failed.");
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow disabled:opacity-50"
                  >
                    <CheckSquare className="w-4 h-4" /> Post to Finance (CPV)
                  </button>
                )}
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleSavePayment}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow disabled:opacity-50"
                >
                  <Save className="w-4 h-4" /> Save Payment Request
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 shadow-sm">
            <h4 className="font-bold text-slate-900 dark:text-white">Monthly Payment Requests ({payments.length})</h4>
            <div className="space-y-2 max-h-[680px] overflow-y-auto">
              {payments.length === 0 ? (
                <div className="p-8 text-center text-slate-400">No monthly payment requests created yet.</div>
              ) : (
                payments.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => loadPaymentIntoForm(p)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      payId === p.id
                        ? "border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40"
                        : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="font-mono font-bold text-indigo-600">{p.requestNo}</span>
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold">
                          {p.status}
                        </span>
                        <div className="font-bold text-slate-900 dark:text-white mt-0.5">{p.lessorName}</div>
                        <div className="text-[11px] text-slate-500">{p.plateNo} • {p.equipType} • {p.dateFromEth} — {p.dateToEth}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-red-700 dark:text-red-400">{p.netPayment.toLocaleString()} ETB</div>
                        <div className="text-[10px] text-slate-400">{p.opHrs}h OP</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals & Printable Preview */}
      <DailyTimeReportSelectorModal
        isOpen={isDailyReportModalOpen}
        onClose={() => setIsDailyReportModalOpen(false)}
        registers={registers}
        projects={projects}
        employees={employees}
        onPrint={(payload) => {
          setIsDailyReportModalOpen(false);
          setPrintPayload(payload);
        }}
      />

      <PaymentReportSelectorModal
        isOpen={isPaymentReportModalOpen}
        onClose={() => setIsPaymentReportModalOpen(false)}
        payments={payments}
        agreements={agreements}
        employees={employees}
        onPrint={(payload) => {
          setIsPaymentReportModalOpen(false);
          setPrintPayload(payload);
        }}
      />

      <IssuedMaterialsEditorModal
        isOpen={isMaterialsModalOpen}
        onClose={() => setIsMaterialsModalOpen(false)}
        items={payMaterials}
        onSave={(items) => {
          setPayMaterials(items);
          const mat = round2(
            items.filter((i) => i.costCategory === "MATERIAL").reduce((s, i) => s + Number(i.totalCost || 0), 0)
          );
          const misc = round2(
            items.filter((i) => i.costCategory === "MISCELLANEOUS").reduce((s, i) => s + Number(i.totalCost || 0), 0)
          );
          setPayIssuedMatCost(String(mat));
          setPayMiscCosts(String(misc));
        }}
      />

      <MachineryOpsPrintModal payload={printPayload} onClose={() => setPrintPayload(null)} />
    </div>
  );
}
