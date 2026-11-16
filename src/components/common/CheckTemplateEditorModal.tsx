"use client";

import React, { useState } from "react";
import {
  X,
  Save,
  Copy,
  Printer,
  Sliders,
  Maximize2,
  Grid,
  CheckCircle2,
  Eye,
  RotateCcw,
  Layers,
  FileText,
  DollarSign,
  Calendar,
  User,
  Hash,
  Landmark,
} from "lucide-react";
import {
  CheckTemplateFieldPositions,
  CheckFieldPosition,
  DateFieldPosition,
} from "@/lib/checkPrinting";
import { CheckPrintLeaf, CheckPrintData } from "./CheckPrintLeaf";
import { updateCheckTemplate, createCheckTemplate } from "@/app/finance/checks/actions";

interface CheckTemplateEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: any | null; // existing template or null if new
  onSaved: () => void;
}

export const CheckTemplateEditorModal: React.FC<CheckTemplateEditorModalProps> = ({
  isOpen,
  onClose,
  template,
  onSaved,
}) => {
  if (!isOpen) return null;

  const isNew = !template?.id;

  // Form State
  const [name, setName] = useState(template?.name || "New Bank Check Template");
  const [bankName, setBankName] = useState(template?.bankName || "Commercial Bank of Ethiopia");
  const [code, setCode] = useState(template?.code || `TPL-${Date.now().toString().slice(-4)}`);
  const [description, setDescription] = useState(template?.description || "");
  const [isDefault, setIsDefault] = useState(Boolean(template?.isDefault));

  // Dimensions & Paper
  const [checkWidthMm, setCheckWidthMm] = useState<number>(template?.checkWidthMm || 205);
  const [checkHeightMm, setCheckHeightMm] = useState<number>(template?.checkHeightMm || 85);
  const [orientation, setOrientation] = useState<string>(template?.orientation || "LANDSCAPE");
  const [feedDirection, setFeedDirection] = useState<string>(template?.feedDirection || "RIGHT_FIRST");
  const [fontFamily, setFontFamily] = useState<string>(
    template?.fontFamily || "'Courier Prime', 'Courier New', Courier, monospace"
  );

  // Currency & Text
  const [currency, setCurrency] = useState(template?.currency || "ETB");
  const [currencyWords, setCurrencyWords] = useState(template?.currencyWords || "Birr");
  const [fractionWords, setFractionWords] = useState(template?.fractionWords || "Cents");
  const [amountPrefix, setAmountPrefix] = useState(template?.amountPrefix ?? "**ETB ");
  const [amountSuffix, setAmountSuffix] = useState(template?.amountSuffix ?? "**");
  const [wordsPrefix, setWordsPrefix] = useState(template?.wordsPrefix ?? "***");
  const [wordsSuffix, setWordsSuffix] = useState(template?.wordsSuffix ?? "ONLY ***");

  // Security Toggles
  const [accountPayeeCross, setAccountPayeeCross] = useState<boolean>(template?.accountPayeeCross ?? true);
  const [accountPayeeText, setAccountPayeeText] = useState<string>(template?.accountPayeeText ?? "A/C PAYEE ONLY");
  const [strikeBearer, setStrikeBearer] = useState<boolean>(template?.strikeBearer ?? true);
  const [printCheckNumber, setPrintCheckNumber] = useState<boolean>(template?.printCheckNumber ?? false);
  const [printVoucherRef, setPrintVoucherRef] = useState<boolean>(template?.printVoucherRef ?? true);
  const [printSignatoryLabels, setPrintSignatoryLabels] = useState<boolean>(template?.printSignatoryLabels ?? true);

  // Field Positions
  const defaultPositions: CheckTemplateFieldPositions = {
    branch: {
      xMm: 108,
      yMm: 22,
      fontSizePt: 13,
      fontWeight: "bold",
      enabled: false,
    },
    date: {
      xMm: 152,
      yMm: 15,
      fontSizePt: 10,
      fontWeight: "bold",
      format: "SEPARATED_BOXES",
      isBoxed: true,
      boxWidthMm: 5,
      boxGapMm: 1.5,
      boxCount: 8,
      enabled: true,
    },
    payee: {
      xMm: 34,
      yMm: 27,
      maxWidthMm: 155,
      fontSizePt: 11,
      fontWeight: "bold",
      prefix: "***",
      suffix: "***",
      enabled: true,
    },
    amountWordsLine1: {
      xMm: 34,
      yMm: 36,
      maxWidthMm: 155,
      fontSizePt: 10,
      fontWeight: "bold",
      prefix: "***",
      suffix: "",
      enabled: true,
    },
    amountWordsLine2: {
      xMm: 22,
      yMm: 43,
      maxWidthMm: 120,
      fontSizePt: 10,
      fontWeight: "bold",
      prefix: "",
      suffix: " ONLY ***",
      enabled: true,
    },
    amountNumbers: {
      xMm: 150,
      yMm: 42,
      fontSizePt: 12,
      fontWeight: "bold",
      prefix: "**ETB ",
      suffix: "**",
      enabled: true,
    },
    accountPayee: {
      xMm: 18,
      yMm: 10,
      angleDeg: -25,
      text: "A/C PAYEE ONLY",
      enabled: true,
    },
    bearerStrike: {
      xMm: 184,
      yMm: 28,
      widthMm: 20,
      enabled: true,
    },
    signatories: {
      xMm: 135,
      yMm: 68,
      maxWidthMm: 60,
      fontSizePt: 8,
      enabled: true,
    },
    voucherRef: {
      xMm: 20,
      yMm: 75,
      maxWidthMm: 80,
      fontSizePt: 7.5,
      enabled: true,
    },
    memo: {
      xMm: 20,
      yMm: 70,
      maxWidthMm: 80,
      fontSizePt: 7.5,
      enabled: true,
    },
  };

  const [positions, setPositions] = useState<CheckTemplateFieldPositions>(
    template?.fieldPositions || defaultPositions
  );

  // Inspector & Preview State
  const [activeTab, setActiveTab] = useState<"fields" | "dimensions" | "text" | "testdata">("fields");
  const [selectedFieldKey, setSelectedFieldKey] = useState<keyof CheckTemplateFieldPositions>("payee");
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [previewScale, setPreviewScale] = useState<number>(1.2);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Test Data for preview
  const [testData, setTestData] = useState<CheckPrintData>({
    checkNumber: "00482914",
    payeeName: "AL-SAM PLC / ETHIOPIAN CEMENT CORP",
    amount: 1485620.5,
    checkDate: new Date().toISOString(),
    voucherRef: "PV-2026-0042",
    memo: "IPC-04 Cement Delivery Payment",
    signatories: "Solomon Tadesse / Rahel Getachew",
    isAccountPayee: true,
    isBearerStruck: true,
  });

  // Adjust field position by delta (mm)
  const adjustField = (axis: "xMm" | "yMm", delta: number) => {
    setPositions((prev) => {
      const current = (prev[selectedFieldKey] as any) || {};
      const updatedValue = Math.max(0, Math.round(((current[axis] || 0) + delta) * 10) / 10);
      return {
        ...prev,
        [selectedFieldKey]: {
          ...current,
          [axis]: updatedValue,
        },
      };
    });
  };

  // Update specific attribute of selected field
  const updateFieldAttr = (attr: string, val: any) => {
    setPositions((prev) => ({
      ...prev,
      [selectedFieldKey]: {
        ...(prev[selectedFieldKey] as any),
        [attr]: val,
      },
    }));
  };

  // Save handler
  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);

    const payload = {
      name,
      bankName,
      code,
      description,
      isDefault,
      checkWidthMm,
      checkHeightMm,
      orientation,
      feedDirection,
      fontFamily,
      currency,
      currencyWords,
      fractionWords,
      amountPrefix,
      amountSuffix,
      wordsPrefix,
      wordsSuffix,
      accountPayeeCross,
      accountPayeeText,
      strikeBearer,
      printCheckNumber,
      printVoucherRef,
      printSignatoryLabels,
      fieldPositions: positions,
    };

    try {
      let res;
      if (isNew) {
        res = await createCheckTemplate(payload);
      } else {
        res = await updateCheckTemplate(template.id, payload);
      }

      if (res.success) {
        onSaved();
        onClose();
      } else {
        setErrorMsg(res.error || "Failed to save check template.");
      }
    } catch (e: any) {
      setErrorMsg(e.message || "An unexpected error occurred.");
    } finally {
      setSaving(false);
    }
  };

  // Duplicate as New Layout Handler
  const handleDuplicateAsNew = async () => {
    setSaving(true);
    setErrorMsg(null);

    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const newCode = `${code.replace(/-COPY-\d+/g, "")}-COPY-${randomSuffix}`;
    const newName = `${name.replace(/\s*\(Copy.*\)/g, "")} (Copy ${randomSuffix})`;

    const payload = {
      name: newName,
      bankName,
      code: newCode,
      description: `Duplicated & customized layout from ${name}`,
      isDefault: false,
      checkWidthMm,
      checkHeightMm,
      orientation,
      feedDirection,
      fontFamily,
      currency,
      currencyWords,
      fractionWords,
      amountPrefix,
      amountSuffix,
      wordsPrefix,
      wordsSuffix,
      accountPayeeCross,
      accountPayeeText,
      strikeBearer,
      printCheckNumber,
      printVoucherRef,
      printSignatoryLabels,
      fieldPositions: positions,
    };

    try {
      const res = await createCheckTemplate(payload);
      if (res.success) {
        onSaved();
        onClose();
      } else {
        setErrorMsg(res.error || "Failed to duplicate layout template.");
      }
    } catch (e: any) {
      setErrorMsg(e.message || "An unexpected error occurred while duplicating layout.");
    } finally {
      setSaving(false);
    }
  };

  // Compile active template configuration for the leaf preview
  const previewTemplate = {
    name,
    checkWidthMm,
    checkHeightMm,
    orientation,
    feedDirection,
    fontFamily,
    currency,
    currencyWords,
    fractionWords,
    amountPrefix,
    amountSuffix,
    wordsPrefix,
    wordsSuffix,
    accountPayeeCross,
    accountPayeeText,
    strikeBearer,
    printCheckNumber,
    printVoucherRef,
    printSignatoryLabels,
    fieldPositions: positions,
  };

  const selectedFieldObj = (positions[selectedFieldKey] as any) || {};

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto printable-modal print-isolate-target print:p-0 print:m-0 print:bg-transparent print:static">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-7xl max-h-[94vh] flex flex-col overflow-hidden text-slate-800 dark:text-slate-100 print:max-h-none print:border-none print:shadow-none print:p-0 print:m-0 print:w-auto">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/40 print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900 shadow-xs">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {isNew ? "Create Bank Check Template" : `Edit Template: ${name}`}
                </h2>
                <span className="text-[10px] font-mono uppercase bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-md font-bold">
                  {code}
                </span>
                {isDefault && (
                  <span className="text-[10px] font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800">
                    Default for {bankName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Calibrate millimeter coordinates to align with physical bank check stock.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`p-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                showGrid
                  ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-800"
                  : "bg-white text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
              }`}
              title="Toggle Millimeter Calibration Grid"
            >
              <Grid className="w-4 h-4" />
              <span className="hidden sm:inline">Grid (mm)</span>
            </button>

            <button
              onClick={() => window.print()}
              className="p-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 transition-all flex items-center gap-1.5"
              title="Print calibration test sheet"
            >
              <Printer className="w-4 h-4 text-slate-500" />
              <span className="hidden sm:inline">Test Print</span>
            </button>

            {!isNew && (
              <button
                type="button"
                onClick={handleDuplicateAsNew}
                disabled={saving}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-50 active:scale-95 disabled:opacity-60 transition-all shadow-xs flex items-center gap-1.5"
                title="Duplicate this layout with current coordinates and save as a new template"
              >
                <Copy className="w-3.5 h-3.5 text-purple-600" />
                <span className="hidden sm:inline">{saving ? "Duplicating..." : "Duplicate Layout"}</span>
              </button>
            )}

            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 active:scale-95 disabled:opacity-60 transition-all shadow-md flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Template"}</span>
            </button>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="px-6 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="text-rose-500 font-bold ml-2">
              Dismiss
            </button>
          </div>
        )}

        {/* Studio Workspace: Split Layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* LEFT 7 COLS: Visual Interactive Check Canvas */}
          <div className="lg:col-span-7 bg-slate-100 dark:bg-slate-950/80 p-4 sm:p-6 overflow-auto flex flex-col items-center justify-center border-r border-slate-200 dark:border-slate-800 relative print:col-span-12 print:w-full print:p-0 print:m-0 print:border-none print:bg-transparent">
            {/* Zoom / Scale bar */}
            <div className="absolute top-3 left-4 flex items-center gap-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs z-30 text-xs print:hidden">
              <span className="text-[11px] font-bold text-slate-500">Zoom:</span>
              <button
                onClick={() => setPreviewScale((s) => Math.max(0.8, s - 0.1))}
                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 font-bold hover:bg-slate-200 text-slate-700 dark:text-slate-300"
              >
                -
              </button>
              <span className="font-mono font-bold text-xs w-10 text-center">
                {Math.round(previewScale * 100)}%
              </span>
              <button
                onClick={() => setPreviewScale((s) => Math.min(1.8, s + 0.1))}
                className="w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 font-bold hover:bg-slate-200 text-slate-700 dark:text-slate-300"
              >
                +
              </button>
              <button
                onClick={() => setPreviewScale(1.0)}
                className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline ml-1 font-bold"
              >
                1:1 Scale
              </button>
            </div>

            {/* Check Dimensions Info Pill */}
            <div className="absolute top-3 right-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs z-30 text-[11px] font-mono text-slate-600 dark:text-slate-300 print:hidden">
              <span className="font-bold text-slate-900 dark:text-white">{bankName}</span>: {checkWidthMm}mm × {checkHeightMm}mm
            </div>

            {/* Scaled Preview Wrapper */}
            <div
              className="my-auto transition-transform origin-center flex items-center justify-center p-4 print:p-0 print:m-0 print:scale-100!"
              style={{
                transform: `scale(${previewScale})`,
              }}
            >
              <div className="relative">
                <CheckPrintLeaf
                  check={testData}
                  template={previewTemplate}
                  showCalibrationGrid={showGrid}
                  showCheckBorder={true}
                />

                {/* Highlight Selected Field Overlay */}
                {selectedFieldObj && selectedFieldObj.enabled !== false && (
                  <div
                    className="absolute pointer-events-none border-2 border-dashed border-blue-500 bg-blue-500/10 rounded transition-all z-20 print:hidden"
                    style={{
                      left: `${selectedFieldObj.xMm}mm`,
                      top: `${selectedFieldObj.yMm}mm`,
                      width: `${selectedFieldObj.maxWidthMm ?? (selectedFieldKey === "amountNumbers" ? 45 : 30)}mm`,
                      height: `${selectedFieldKey.startsWith("amountWords") || selectedFieldKey === "payee" ? 7 : 8}mm`,
                    }}
                  >
                    <span className="absolute -top-3.5 left-0 bg-blue-600 text-white text-[8px] font-bold px-1 rounded uppercase tracking-wider font-mono">
                      {selectedFieldKey} ({selectedFieldObj.xMm}mm, {selectedFieldObj.yMm}mm)
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Canvas Bottom Tips */}
            <div className="mt-auto pt-3 text-center text-[11px] text-slate-500 dark:text-slate-400 print:hidden">
              💡 Use the <span className="font-bold text-blue-600 dark:text-blue-400">Step Adjustment</span> controls on the right panel to shift coordinates by ±0.5mm, ±1mm, or ±5mm.
            </div>
          </div>

          {/* RIGHT 5 COLS: Controls, Dimensions & Precision Calibrator */}
          <div className="lg:col-span-5 flex flex-col bg-white dark:bg-slate-900 overflow-y-auto print:hidden">
            {/* Tabs */}
            <div className="grid grid-cols-4 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-center">
              <button
                onClick={() => setActiveTab("fields")}
                className={`py-3 px-2 border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "fields"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Fields</span>
              </button>

              <button
                onClick={() => setActiveTab("dimensions")}
                className={`py-3 px-2 border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "dimensions"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Paper</span>
              </button>

              <button
                onClick={() => setActiveTab("text")}
                className={`py-3 px-2 border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "text"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Text/Rules</span>
              </button>

              <button
                onClick={() => setActiveTab("testdata")}
                className={`py-3 px-2 border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === "testdata"
                    ? "border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20"
                    : "border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>

            {/* TAB 1: FIELD POSITIONS & STEP ADJUSTER */}
            {activeTab === "fields" && (
              <div className="p-5 space-y-5">
                {/* Field Selection Pill Bar */}
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2">
                    Select Check Element to Calibrate
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { key: "payee", label: "Payee Name", icon: User },
                      { key: "amountNumbers", label: "Amount in Figures", icon: DollarSign },
                      { key: "amountWordsLine1", label: "Words (Line 1)", icon: FileText },
                      { key: "amountWordsLine2", label: "Words (Line 2)", icon: FileText },
                      { key: "date", label: "Date Boxes", icon: Calendar },
                      { key: "accountPayee", label: "A/C Payee Cross", icon: Layers },
                      { key: "bearerStrike", label: "Strike Bearer", icon: Sliders },
                      { key: "signatories", label: "Signatures", icon: User },
                      { key: "branch", label: "Branch Name (Optional)", icon: Landmark },
                      { key: "voucherRef", label: "Voucher Ref", icon: Hash },
                      { key: "memo", label: "Memo Note", icon: FileText },
                    ].map(({ key, label, icon: Icon }) => {
                      const isSel = selectedFieldKey === key;
                      const isEn = (positions[key as keyof CheckTemplateFieldPositions] as any)?.enabled !== false;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedFieldKey(key as any)}
                          className={`p-2.5 rounded-xl text-left border text-xs font-bold transition-all flex items-center justify-between ${
                            isSel
                              ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500"
                              : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                          } ${!isEn ? "opacity-40" : ""}`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{label}</span>
                          </div>
                          <span className="font-mono text-[10px] text-slate-400 shrink-0">
                            {(positions[key as keyof CheckTemplateFieldPositions] as any)?.xMm ?? 0}mm
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Precision Step Calibrator Widget */}
                <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-blue-600" />
                      Calibrating: <span className="text-blue-600">{selectedFieldKey}</span>
                    </span>
                    <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedFieldObj.enabled !== false}
                        onChange={(e) => updateFieldAttr("enabled", e.target.checked)}
                        className="rounded text-blue-600 focus:ring-blue-500"
                      />
                      <span>Print on Check</span>
                    </label>
                  </div>

                  {/* Horizontal X Axis Calibrator */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-600 dark:text-slate-300">
                        Horizontal (X Axis from Left Edge):
                      </span>
                      <span className="font-mono font-black text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded">
                        {selectedFieldObj.xMm ?? 0} mm
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", -5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -5mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", -1)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -1mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", -0.5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -0.5mm
                      </button>
                      <input
                        type="number"
                        step="0.5"
                        value={selectedFieldObj.xMm ?? 0}
                        onChange={(e) => updateFieldAttr("xMm", parseFloat(e.target.value) || 0)}
                        className="w-16 px-2 py-1 text-center font-mono text-xs border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", +0.5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +0.5mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", +1)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +1mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("xMm", +5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +5mm
                      </button>
                    </div>
                  </div>

                  {/* Vertical Y Axis Calibrator */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-600 dark:text-slate-300">
                        Vertical (Y Axis from Top Edge):
                      </span>
                      <span className="font-mono font-black text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded">
                        {selectedFieldObj.yMm ?? 0} mm
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", -5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -5mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", -1)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -1mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", -0.5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        -0.5mm
                      </button>
                      <input
                        type="number"
                        step="0.5"
                        value={selectedFieldObj.yMm ?? 0}
                        onChange={(e) => updateFieldAttr("yMm", parseFloat(e.target.value) || 0)}
                        className="w-16 px-2 py-1 text-center font-mono text-xs border rounded-lg bg-white dark:bg-slate-800 dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", +0.5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +0.5mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", +1)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +1mm
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustField("yMm", +5)}
                        className="px-2 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 rounded-lg border text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        +5mm
                      </button>
                    </div>
                  </div>

                  {/* Font Size & Weight */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Font Size (pt)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={selectedFieldObj.fontSizePt ?? 10}
                        onChange={(e) =>
                          updateFieldAttr("fontSizePt", parseFloat(e.target.value) || 10)
                        }
                        className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        Font Weight
                      </label>
                      <select
                        value={selectedFieldObj.fontWeight || "bold"}
                        onChange={(e) => updateFieldAttr("fontWeight", e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
                      >
                        <option value="normal">Normal</option>
                        <option value="bold">Bold (Recommended)</option>
                      </select>
                    </div>
                  </div>

                  {/* Special Controls for Date Field */}
                  {selectedFieldKey === "date" && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          Pre-printed Date Boxes:
                        </label>
                        <input
                          type="checkbox"
                          checked={selectedFieldObj.isBoxed ?? true}
                          onChange={(e) => updateFieldAttr("isBoxed", e.target.checked)}
                          className="rounded text-blue-600"
                        />
                      </div>
                      {selectedFieldObj.isBoxed && (
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="block text-[10px] text-slate-500">Box Width (mm)</span>
                            <input
                              type="number"
                              step="0.2"
                              value={selectedFieldObj.boxWidthMm ?? 5.0}
                              onChange={(e) =>
                                updateFieldAttr("boxWidthMm", parseFloat(e.target.value) || 5.0)
                              }
                              className="w-full px-2 py-1 border rounded bg-white dark:bg-slate-800"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500">Box Gap (mm)</span>
                            <input
                              type="number"
                              step="0.1"
                              value={selectedFieldObj.boxGapMm ?? 1.5}
                              onChange={(e) =>
                                updateFieldAttr("boxGapMm", parseFloat(e.target.value) || 1.5)
                              }
                              className="w-full px-2 py-1 border rounded bg-white dark:bg-slate-800"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Special Controls for A/C Payee Cross */}
                  {selectedFieldKey === "accountPayee" && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-500">Angle (Degrees)</label>
                        <input
                          type="number"
                          value={selectedFieldObj.angleDeg ?? -25}
                          onChange={(e) =>
                            updateFieldAttr("angleDeg", parseInt(e.target.value) || -25)
                          }
                          className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-500">Text</label>
                        <input
                          type="text"
                          value={selectedFieldObj.text || "A/C PAYEE ONLY"}
                          onChange={(e) => updateFieldAttr("text", e.target.value)}
                          className="w-full px-2 py-1 text-xs border rounded bg-white dark:bg-slate-800"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: DIMENSIONS & PAPER SETUP */}
            {activeTab === "dimensions" && (
              <div className="p-5 space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Template Code
                    </label>
                    <input
                      type="text"
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 dark:border-slate-700 font-mono"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    Physical Check Dimensions
                  </h4>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Width (mm)
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={checkWidthMm}
                        onChange={(e) => setCheckWidthMm(parseFloat(e.target.value) || 205)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Height (mm)
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={checkHeightMm}
                        onChange={(e) => setCheckHeightMm(parseFloat(e.target.value) || 85)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Orientation
                      </label>
                      <select
                        value={orientation}
                        onChange={(e) => setOrientation(e.target.value)}
                        className="w-full px-3 py-1.5 border rounded-xl bg-white dark:bg-slate-800"
                      >
                        <option value="LANDSCAPE">Landscape (Standard)</option>
                        <option value="PORTRAIT">Portrait</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Printer Feed Direction
                      </label>
                      <select
                        value={feedDirection}
                        onChange={(e) => setFeedDirection(e.target.value)}
                        className="w-full px-3 py-1.5 border rounded-xl bg-white dark:bg-slate-800"
                      >
                        <option value="RIGHT_FIRST">Right Edge First</option>
                        <option value="LEFT_FIRST">Left Edge First</option>
                        <option value="CENTER_SLOT">Center Tray Slot</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Font Family
                  </label>
                  <select
                    value={fontFamily}
                    onChange={(e) => setFontFamily(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 font-mono text-xs"
                  >
                    <option value="'Courier Prime', 'Courier New', Courier, monospace">
                      Courier Prime (Standard Check Monospace)
                    </option>
                    <option value="'Arial', sans-serif">Arial / Sans-Serif</option>
                    <option value="'Times New Roman', serif">Times New Roman</option>
                  </select>
                </div>

                <div className="pt-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDefault}
                      onChange={(e) => setIsDefault(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Set as default template for {bankName}
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 3: TEXT & SECURITY RULES */}
            {activeTab === "text" && (
              <div className="p-5 space-y-4 text-xs">
                <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                  <h4 className="font-black uppercase tracking-wider text-slate-900 dark:text-white">
                    Prefixes & Suffixes (Fraud Prevention)
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Amount Figures Prefix
                      </label>
                      <input
                        type="text"
                        value={amountPrefix}
                        onChange={(e) => setAmountPrefix(e.target.value)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Amount Figures Suffix
                      </label>
                      <input
                        type="text"
                        value={amountSuffix}
                        onChange={(e) => setAmountSuffix(e.target.value)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Words Prefix
                      </label>
                      <input
                        type="text"
                        value={wordsPrefix}
                        onChange={(e) => setWordsPrefix(e.target.value)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        Words Suffix
                      </label>
                      <input
                        type="text"
                        value={wordsSuffix}
                        onChange={(e) => setWordsSuffix(e.target.value)}
                        className="w-full px-3 py-1.5 font-mono border rounded-xl bg-white dark:bg-slate-800"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
                  <h4 className="font-black uppercase tracking-wider text-slate-900 dark:text-white mb-2">
                    Security Markings & Features
                  </h4>

                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={accountPayeeCross}
                      onChange={(e) => setAccountPayeeCross(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Cross with "A/C PAYEE ONLY" Lines (Non-negotiable)
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={strikeBearer}
                      onChange={(e) => setStrikeBearer(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Strike out "or Bearer" phrase
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={printVoucherRef}
                      onChange={(e) => setPrintVoucherRef(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Print Payment Voucher reference number at bottom
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={printSignatoryLabels}
                      onChange={(e) => setPrintSignatoryLabels(e.target.checked)}
                      className="rounded text-blue-600"
                    />
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      Print "Authorized Signatory" title below signature
                    </span>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 4: TEST DATA PREVIEW */}
            {activeTab === "testdata" && (
              <div className="p-5 space-y-3 text-xs">
                <p className="text-slate-500 text-xs">
                  Change the sample data below to verify how different check numbers, long payee names, and varied amounts render on the physical layout.
                </p>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Sample Payee Name
                  </label>
                  <input
                    type="text"
                    value={testData.payeeName}
                    onChange={(e) => setTestData({ ...testData, payeeName: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 uppercase font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Sample Amount ({currency})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={testData.amount}
                      onChange={(e) =>
                        setTestData({ ...testData, amount: parseFloat(e.target.value) || 0 })
                      }
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      Check Date
                    </label>
                    <input
                      type="date"
                      value={typeof testData.checkDate === "string" ? testData.checkDate.slice(0, 10) : new Date(testData.checkDate).toISOString().slice(0, 10)}
                      onChange={(e) => setTestData({ ...testData, checkDate: e.target.value })}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Voucher Reference
                  </label>
                  <input
                    type="text"
                    value={testData.voucherRef || ""}
                    onChange={(e) => setTestData({ ...testData, voucherRef: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
