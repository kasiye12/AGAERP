"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  ArrowRightLeft,
  Sparkles,
  Check,
} from "lucide-react";
import {
  ETHIOPIAN_MONTHS,
  gregorianToEthiopian,
  ethiopianToGregorian,
  toGeezNumeral,
  getDaysInEthiopianMonth,
  EthiopianDate,
} from "@/lib/ethiopianCalendar";

export interface EthiopianDatePickerProps {
  name: string;
  label?: string;
  required?: boolean;
  value?: string; // ISO YYYY-MM-DD
  defaultValue?: string; // ISO YYYY-MM-DD
  onChange?: (isoDate: string, etDate: EthiopianDate) => void;
  className?: string;
  defaultMode?: "ETHIOPIAN" | "GREGORIAN";
}

export function EthiopianDatePicker({
  name,
  label,
  required = false,
  value,
  defaultValue,
  onChange,
  className = "",
  defaultMode = "ETHIOPIAN",
}: EthiopianDatePickerProps) {
  const [calendarMode, setCalendarMode] = useState<"ETHIOPIAN" | "GREGORIAN">(defaultMode);

  // Initialize with value or defaultValue or today
  const initialIso = useMemo(() => {
    if (value) return value;
    if (defaultValue) return defaultValue;
    const today = new Date();
    const y = today.getFullYear();
    const m = String(today.getMonth() + 1).padStart(2, "0");
    const d = String(today.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }, [value, defaultValue]);

  const [currentIso, setCurrentIso] = useState<string>(initialIso);

  // Parse Gregorian ISO to Ethiopian Date
  const currentEtDate: EthiopianDate = useMemo(() => {
    try {
      const [y, m, d] = currentIso.split("-").map(Number);
      if (!y || !m || !d) {
        return { year: 2019, month: 1, day: 18 };
      }
      const gc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      return gregorianToEthiopian(gc);
    } catch {
      return { year: 2019, month: 1, day: 18 };
    }
  }, [currentIso]);

  const [selectedEtYear, setSelectedEtYear] = useState<number>(currentEtDate.year);
  const [selectedEtMonth, setSelectedEtMonth] = useState<number>(currentEtDate.month);
  const [selectedEtDay, setSelectedEtDay] = useState<number>(currentEtDate.day);

  // Sync internal state when external value changes
  useEffect(() => {
    if (value && value !== currentIso) {
      setCurrentIso(value);
      try {
        const [y, m, d] = value.split("-").map(Number);
        const gc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        const et = gregorianToEthiopian(gc);
        setSelectedEtYear(et.year);
        setSelectedEtMonth(et.month);
        setSelectedEtDay(et.day);
      } catch {
        // ignore
      }
    }
  }, [value]);

  const daysInMonth = useMemo(() => {
    return getDaysInEthiopianMonth(selectedEtYear, selectedEtMonth);
  }, [selectedEtYear, selectedEtMonth]);

  // Adjust day if selected day exceeds month days (e.g. Pagume 5/6)
  useEffect(() => {
    if (selectedEtDay > daysInMonth) {
      setSelectedEtDay(daysInMonth);
    }
  }, [daysInMonth, selectedEtDay]);

  // Handler for Ethiopian selects change
  const handleEtChange = (year: number, month: number, day: number) => {
    setSelectedEtYear(year);
    setSelectedEtMonth(month);
    setSelectedEtDay(day);

    try {
      const gc = ethiopianToGregorian({ year, month, day });
      const eatDate = new Date(gc.getTime() + 3 * 3600 * 1000);
      const y = eatDate.getUTCFullYear();
      const m = String(eatDate.getUTCMonth() + 1).padStart(2, "0");
      const d = String(eatDate.getUTCDate()).padStart(2, "0");
      const iso = `${y}-${m}-${d}`;
      setCurrentIso(iso);
      if (onChange) {
        onChange(iso, { year, month, day });
      }
    } catch {
      // ignore
    }
  };

  // Handler for Gregorian input change
  const handleGcChange = (iso: string) => {
    setCurrentIso(iso);
    try {
      const [y, m, d] = iso.split("-").map(Number);
      if (y && m && d) {
        const gc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        const et = gregorianToEthiopian(gc);
        setSelectedEtYear(et.year);
        setSelectedEtMonth(et.month);
        setSelectedEtDay(et.day);
        if (onChange) {
          onChange(iso, et);
        }
      }
    } catch {
      // ignore
    }
  };

  const selectedMonthInfo = ETHIOPIAN_MONTHS[selectedEtMonth - 1] || ETHIOPIAN_MONTHS[0];

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Label & Mode Switcher */}
      <div className="flex items-center justify-between">
        {label && (
          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
            {label} {required && <span className="text-red-500">*</span>}
          </label>
        )}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md text-[10px]">
          <button
            type="button"
            onClick={() => setCalendarMode("ETHIOPIAN")}
            className={`px-2 py-0.5 rounded font-bold transition cursor-pointer ${
              calendarMode === "ETHIOPIAN"
                ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-2xs"
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
            }`}
          >
            ዓ.ም (E.C.)
          </button>
          <button
            type="button"
            onClick={() => setCalendarMode("GREGORIAN")}
            className={`px-2 py-0.5 rounded font-bold transition cursor-pointer ${
              calendarMode === "GREGORIAN"
                ? "bg-white dark:bg-slate-700 text-blue-700 dark:text-blue-300 shadow-2xs"
                : "text-gray-500 hover:text-gray-800 dark:text-gray-400"
            }`}
          >
            GC
          </button>
        </div>
      </div>

      {/* Hidden input to pass ISO value to parent Form submission */}
      <input type="hidden" name={name} value={currentIso} required={required} />

      {/* Mode A: Ethiopian Date Pickers */}
      {calendarMode === "ETHIOPIAN" ? (
        <div className="grid grid-cols-12 gap-1.5">
          {/* Day */}
          <div className="col-span-3">
            <select
              value={selectedEtDay}
              onChange={(e) =>
                handleEtChange(selectedEtYear, selectedEtMonth, Number(e.target.value))
              }
              className="w-full px-2 py-1.5 text-xs font-semibold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d} ({toGeezNumeral(d)})
                </option>
              ))}
            </select>
          </div>

          {/* Month */}
          <div className="col-span-5">
            <select
              value={selectedEtMonth}
              onChange={(e) =>
                handleEtChange(selectedEtYear, Number(e.target.value), selectedEtDay)
              }
              className="w-full px-2 py-1.5 text-xs font-semibold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              {ETHIOPIAN_MONTHS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}. {m.nameAm} ({m.nameEn})
                </option>
              ))}
            </select>
          </div>

          {/* Year */}
          <div className="col-span-4">
            <select
              value={selectedEtYear}
              onChange={(e) =>
                handleEtChange(Number(e.target.value), selectedEtMonth, selectedEtDay)
              }
              className="w-full px-2 py-1.5 text-xs font-semibold border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            >
              {Array.from({ length: 20 }, (_, i) => 2012 + i).map((y) => (
                <option key={y} value={y}>
                  {y} ዓ.ም
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        /* Mode B: Gregorian HTML Date Input */
        <div>
          <input
            type="date"
            value={currentIso}
            onChange={(e) => handleGcChange(e.target.value)}
            className="w-full px-3 py-1.5 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 font-semibold"
          />
        </div>
      )}

      {/* Dual Synchronized Badge Preview */}
      <div className="flex items-center justify-between text-[11px] px-2 py-1 rounded-md bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-300">
        <span className="font-semibold">
          🇪🇹 {selectedMonthInfo.nameAm} {selectedEtDay}, {selectedEtYear} ዓ.ም
        </span>
        <span className="text-gray-400">↔</span>
        <span className="font-medium text-gray-600 dark:text-gray-400">
          🌐 {currentIso} GC
        </span>
      </div>
    </div>
  );
}
