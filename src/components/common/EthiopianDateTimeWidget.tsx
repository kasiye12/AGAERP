"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Sparkles,
  Globe,
  X,
  ArrowRightLeft,
  Flag,
  Info,
} from "lucide-react";
import {
  formatEthiopianDate,
  formatEthiopianDateTime,
  getEthiopianTime,
  gregorianToEthiopian,
  ethiopianToGregorian,
  toGeezNumeral,
  ETHIOPIAN_MONTHS,
  ETHIOPIAN_WEEKDAYS,
  STATUTORY_ETHIOPIAN_HOLIDAYS,
  getDaysInEthiopianMonth,
  EthiopianTime,
  EthiopianDate,
} from "@/lib/ethiopianCalendar";

export function EthiopianDateTimeWidget() {
  const [mounted, setMounted] = useState(false);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"calendar" | "converter" | "holidays">("calendar");

  // Calendar View State
  const [viewYear, setViewYear] = useState<number>(2019);
  const [viewMonth, setViewMonth] = useState<number>(1);

  // Converter State
  const [converterMode, setConverterMode] = useState<"gcToEc" | "ecToGc">("gcToEc");
  const [inputGcDate, setInputGcDate] = useState<string>("2026-09-28");
  const [inputGcTime, setInputGcTime] = useState<string>("15:40");
  const [inputEcYear, setInputEcYear] = useState<number>(2019);
  const [inputEcMonth, setInputEcMonth] = useState<number>(1);
  const [inputEcDay, setInputEcDay] = useState<number>(18);
  const [inputEcHour, setInputEcHour] = useState<number>(9);
  const [inputEcPeriod, setInputEcPeriod] = useState<string>("ከሰዓት");

  useEffect(() => {
    setMounted(true);
    const initialDate = new Date();
    setCurrentTime(initialDate);

    // Initial calendar month view based on current date
    const et = gregorianToEthiopian(new Date(initialDate.getTime() + 3 * 3600 * 1000));
    setViewYear(et.year);
    setViewMonth(et.month);
    setInputEcYear(et.year);
    setInputEcMonth(et.month);
    setInputEcDay(et.day);

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const timeData: EthiopianTime = useMemo(() => {
    return getEthiopianTime(currentTime);
  }, [currentTime]);

  const dateData: EthiopianDate = useMemo(() => {
    const eatMs = currentTime.getTime() + 3 * 3600 * 1000;
    return gregorianToEthiopian(new Date(eatMs));
  }, [currentTime]);

  const monthInfo = useMemo(() => {
    return ETHIOPIAN_MONTHS[viewMonth - 1] || ETHIOPIAN_MONTHS[0];
  }, [viewMonth]);

  const daysInViewMonth = useMemo(() => {
    return getDaysInEthiopianMonth(viewYear, viewMonth);
  }, [viewYear, viewMonth]);

  // Days in view month with Gregorian correspondence
  const calendarDays = useMemo(() => {
    const days = [];
    for (let d = 1; d <= daysInViewMonth; d++) {
      const gc = ethiopianToGregorian({ year: viewYear, month: viewMonth, day: d });
      const eatDate = new Date(gc.getTime() + 3 * 3600 * 1000);
      const weekdayIndex = eatDate.getUTCDay();
      const isToday =
        dateData.year === viewYear &&
        dateData.month === viewMonth &&
        dateData.day === d;

      days.push({
        ethDay: d,
        ethDayGeez: toGeezNumeral(d),
        gregDay: eatDate.getUTCDate(),
        gregMonth: eatDate.getUTCMonth() + 1,
        weekdayIndex,
        isToday,
      });
    }
    return days;
  }, [viewYear, viewMonth, daysInViewMonth, dateData]);

  // Calendar padding for the first day of the month
  const firstDayWeekday = calendarDays[0]?.weekdayIndex ?? 0;
  // Make Monday = index 0 for standard Ethiopian work week (ሰኞ -> እሑድ)
  const mondayOffset = (firstDayWeekday + 6) % 7;

  // Converter Computed Results
  const convertedFromGc = useMemo(() => {
    try {
      const [y, m, d] = inputGcDate.split("-").map(Number);
      const [h, min] = inputGcTime.split(":").map(Number);
      if (!y || !m || !d) return null;
      // Convert in EAT context
      const utcDate = new Date(Date.UTC(y, m - 1, d, (h || 0) - 3, min || 0));
      const eatDate = new Date(utcDate.getTime() + 3 * 3600 * 1000);
      const etDate = gregorianToEthiopian(eatDate);
      const etTime = getEthiopianTime(utcDate);
      const mInfo = ETHIOPIAN_MONTHS[etDate.month - 1];
      return {
        dateStrAm: `${mInfo.nameAm} ${etDate.day} ቀን ${etDate.year} ዓ.ም`,
        dateStrEn: `${mInfo.nameEn} ${etDate.day}, ${etDate.year} E.C.`,
        geezStr: `${mInfo.nameAm} ${toGeezNumeral(etDate.day)} ቀን ${toGeezNumeral(etDate.year)} ዓ.ም`,
        timeStrAm: `${etTime.periodAm} ${etTime.hour}:${String(etTime.minute).padStart(2, "0")} ሰዓት`,
        timeStrEn: `${etTime.hour}:${String(etTime.minute).padStart(2, "0")} (${etTime.periodEn})`,
      };
    } catch {
      return null;
    }
  }, [inputGcDate, inputGcTime]);

  const convertedFromEc = useMemo(() => {
    try {
      const gc = ethiopianToGregorian({
        year: inputEcYear,
        month: inputEcMonth,
        day: inputEcDay,
      });
      const eatDate = new Date(gc.getTime() + 3 * 3600 * 1000);
      const y = eatDate.getUTCFullYear();
      const m = String(eatDate.getUTCMonth() + 1).padStart(2, "0");
      const d = String(eatDate.getUTCDate()).padStart(2, "0");

      // Calculate GC hour from Ethiopian hour & period
      let gcHour = 0;
      if (inputEcPeriod === "ከጠዋቱ") {
        gcHour = inputEcHour === 12 ? 6 : inputEcHour + 6;
      } else if (inputEcPeriod === "ከሰዓት") {
        gcHour = inputEcHour === 12 ? 18 : inputEcHour + 6 + 12;
        if (gcHour >= 24) gcHour -= 24;
      } else if (inputEcPeriod === "ከምሽቱ") {
        gcHour = inputEcHour === 12 ? 18 : inputEcHour + 18;
        if (gcHour >= 24) gcHour -= 24;
      } else {
        // ከሌሊቱ
        gcHour = inputEcHour === 12 ? 0 : (inputEcHour + 6) % 12;
      }

      return {
        dateStr: `${d}/${m}/${y}`,
        isoDate: `${y}-${m}-${d}`,
        timeStr: `${String(gcHour).padStart(2, "0")}:00 EAT`,
      };
    } catch {
      return null;
    }
  }, [inputEcYear, inputEcMonth, inputEcDay, inputEcHour, inputEcPeriod]);

  if (!mounted) {
    return (
      <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
        <Calendar className="w-3.5 h-3.5 text-emerald-600" />
        <span>የኢትዮጵያ ዘመን አቆጣጠር...</span>
      </div>
    );
  }

  const currentMonthName = ETHIOPIAN_MONTHS[dateData.month - 1]?.nameAm || "መስከረም";

  return (
    <>
      {/* Global Header Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="hidden md:inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800/80 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/30 text-emerald-900 dark:text-emerald-200 hover:from-emerald-100 hover:to-teal-100 dark:hover:from-emerald-900/50 dark:hover:to-teal-900/40 transition-all shadow-2xs cursor-pointer group"
        title="የኢትዮጵያ ዘመን አቆጣጠር እና ሰዓት • Ethiopian Calendar & Time Hub"
      >
        <div className="flex items-center gap-1.5">
          <span className="p-1 rounded-lg bg-emerald-600 text-white shadow-2xs group-hover:scale-105 transition-transform">
            <Calendar className="w-3.5 h-3.5" />
          </span>
          <div className="flex flex-col text-left">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-emerald-950 dark:text-emerald-100 tracking-tight">
                {currentMonthName} {dateData.day} ቀን {dateData.year} ዓ.ም
              </span>
              <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-200/60 dark:bg-emerald-900/60 px-1 rounded">
                E.C.
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] text-emerald-800 dark:text-emerald-300/90 font-medium">
              <Clock className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {timeData.periodAm} {timeData.hour}:{String(timeData.minute).padStart(2, "0")} ሰዓት
              </span>
              <span className="text-gray-400 dark:text-gray-500">•</span>
              <span className="text-gray-500 dark:text-gray-400">
                {timeData.gregorianTimeStr}
              </span>
            </div>
          </div>
        </div>
      </button>

      {/* Interactive Modal Hub */}
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in duration-150">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-emerald-700 via-teal-700 to-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-xs border border-white/20">
                  <Calendar className="w-6 h-6 text-emerald-200" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold tracking-tight">
                      የኢትዮጵያ ዘመን አቆጣጠር እና ሰዓት
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400 text-emerald-950">
                      ዓመተ ምሕረት (E.C.)
                    </span>
                  </div>
                  <p className="text-xs text-emerald-100/90 flex items-center gap-2 mt-0.5">
                    <span>
                      {formatEthiopianDate(currentTime, "long")} ({toGeezNumeral(dateData.year)} ዓ.ም)
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-semibold text-emerald-200">
                      <Clock className="w-3 h-3" /> {timeData.formattedAm}
                    </span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-gray-200 dark:border-slate-800 bg-gray-50/80 dark:bg-slate-850 px-5 pt-3 gap-2">
              <button
                onClick={() => setActiveTab("calendar")}
                className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "calendar"
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                    : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400"
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>የወር ካላንደር (Monthly Calendar)</span>
              </button>
              <button
                onClick={() => setActiveTab("converter")}
                className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "converter"
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                    : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400"
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>ቀንና ሰዓት መለወጫ (Date & Time Converter)</span>
              </button>
              <button
                onClick={() => setActiveTab("holidays")}
                className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "holidays"
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                    : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400"
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>ሕጋዊ የበዓላት ቀናት (Public Holidays)</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* TAB 1: CALENDAR VIEW */}
              {activeTab === "calendar" && (
                <div className="space-y-4">
                  {/* Month Navigation */}
                  <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700/60">
                    <button
                      onClick={() => {
                        if (viewMonth === 1) {
                          setViewMonth(13);
                          setViewYear((y) => y - 1);
                        } else {
                          setViewMonth((m) => m - 1);
                        }
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-lg font-bold text-gray-900 dark:text-white">
                          {monthInfo.nameAm} ({monthInfo.nameEn})
                        </span>
                        <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          {viewYear} ዓ.ም
                        </span>
                        <span className="text-xs text-gray-400 font-serif">
                          [{toGeezNumeral(viewYear)}]
                        </span>
                      </div>
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        Starts {monthInfo.gregStart} • {daysInViewMonth} ቀናት
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        if (viewMonth === 13) {
                          setViewMonth(1);
                          setViewYear((y) => y + 1);
                        } else {
                          setViewMonth((m) => m + 1);
                        }
                      }}
                      className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-gray-500 dark:text-gray-400 pb-1">
                    <span>ሰኞ (Mon)</span>
                    <span>ማክሰ (Tue)</span>
                    <span>ረቡዕ (Wed)</span>
                    <span>ሐሙስ (Thu)</span>
                    <span>ዓርብ (Fri)</span>
                    <span className="text-blue-600 dark:text-blue-400">ቅዳሜ (Sat)</span>
                    <span className="text-red-600 dark:text-red-400">እሑድ (Sun)</span>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {/* Empty padding slots */}
                    {Array.from({ length: mondayOffset }).map((_, i) => (
                      <div
                        key={`pad-${i}`}
                        className="h-14 rounded-lg bg-gray-50/50 dark:bg-slate-800/30 opacity-40 border border-transparent"
                      />
                    ))}

                    {/* Month Days */}
                    {calendarDays.map((d) => (
                      <div
                        key={d.ethDay}
                        className={`h-14 p-1.5 rounded-xl border flex flex-col justify-between transition-all ${
                          d.isToday
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-md ring-2 ring-emerald-400 ring-offset-1 dark:ring-offset-slate-900"
                            : "bg-white dark:bg-slate-850 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-bold ${
                              d.isToday
                                ? "text-white"
                                : d.weekdayIndex === 0
                                ? "text-red-600 dark:text-red-400"
                                : d.weekdayIndex === 6
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-gray-900 dark:text-white"
                            }`}
                          >
                            {d.ethDay}
                          </span>
                          <span
                            className={`text-[10px] font-serif ${
                              d.isToday ? "text-emerald-100" : "text-gray-400"
                            }`}
                          >
                            {d.ethDayGeez}
                          </span>
                        </div>
                        <div className="text-right">
                          <span
                            className={`text-[10px] font-medium ${
                              d.isToday ? "text-emerald-100" : "text-gray-400 dark:text-gray-500"
                            }`}
                          >
                            {d.gregDay}/{d.gregMonth} GC
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Ethiopian Time System Banner */}
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">የኢትዮጵያ ሰዓት አቆጣጠር (12-Hour Sunrise Clock):</span>{" "}
                      የኢትዮጵያ ቀን የሚጀምረው ፀሐይ ስትወጣ (በፈረንጆች 6:00 AM = 12:00 ሰዓት ጠዋት) ነው። ከሰዓት በኋላ
                      15:00 GC በኢትዮጵያ 9:00 ከሰዓት ይሆናል። TNT ERP ሁለቱንም ሰዓት አቆጣጠሮች በሙሉ ድጋፍ ያስተናግዳል።
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: CONVERTER */}
              {activeTab === "converter" && (
                <div className="space-y-5">
                  <div className="flex items-center justify-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      onClick={() => setConverterMode("gcToEc")}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                        converterMode === "gcToEc"
                          ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                          : "text-gray-500 hover:text-gray-900 dark:text-gray-400"
                      }`}
                    >
                      Gregorian (GC) &rarr; Ethiopian (EC)
                    </button>
                    <button
                      onClick={() => setConverterMode("ecToGc")}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition ${
                        converterMode === "ecToGc"
                          ? "bg-white dark:bg-slate-700 text-emerald-700 dark:text-emerald-300 shadow-xs"
                          : "text-gray-500 hover:text-gray-900 dark:text-gray-400"
                      }`}
                    >
                      Ethiopian (EC) &rarr; Gregorian (GC)
                    </button>
                  </div>

                  {/* Mode: GC -> EC */}
                  {converterMode === "gcToEc" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Gregorian Date (GC)
                          </label>
                          <input
                            type="date"
                            value={inputGcDate}
                            onChange={(e) => setInputGcDate(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            Gregorian Time (24h EAT)
                          </label>
                          <input
                            type="time"
                            value={inputGcTime}
                            onChange={(e) => setInputGcTime(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                          />
                        </div>
                      </div>

                      {convertedFromGc && (
                        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-2">
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                            የኢትዮጵያ ዘመን አቆጣጠር ውጤት (Ethiopian Result):
                          </span>
                          <div className="text-xl font-bold text-emerald-950 dark:text-emerald-100">
                            {convertedFromGc.dateStrAm}
                          </div>
                          <div className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                            በግዕዝ ቁጥሮች: {convertedFromGc.geezStr}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5" />
                            <span>የኢትዮጵያ ሰዓት: {convertedFromGc.timeStrAm} ({convertedFromGc.timeStrEn})</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mode: EC -> GC */}
                  {converterMode === "ecToGc" && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            ዓመተ ምሕረት (Year)
                          </label>
                          <select
                            value={inputEcYear}
                            onChange={(e) => setInputEcYear(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                          >
                            {Array.from({ length: 25 }, (_, i) => 2010 + i).map((y) => (
                              <option key={y} value={y}>
                                {y} ዓ.ም ({toGeezNumeral(y)})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            ወር (Month)
                          </label>
                          <select
                            value={inputEcMonth}
                            onChange={(e) => setInputEcMonth(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                          >
                            {ETHIOPIAN_MONTHS.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.id}. {m.nameAm} ({m.nameEn})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            ቀን (Day)
                          </label>
                          <select
                            value={inputEcDay}
                            onChange={(e) => setInputEcDay(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                          >
                            {Array.from(
                              { length: getDaysInEthiopianMonth(inputEcYear, inputEcMonth) },
                              (_, i) => i + 1
                            ).map((d) => (
                              <option key={d} value={d}>
                                {d} ({toGeezNumeral(d)})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            የኢትዮጵያ ሰዓት (Hour)
                          </label>
                          <select
                            value={inputEcHour}
                            onChange={(e) => setInputEcHour(Number(e.target.value))}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                          >
                            {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                              <option key={h} value={h}>
                                {h} ሰዓት
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                            ክፍለ ጊዜ (Period)
                          </label>
                          <select
                            value={inputEcPeriod}
                            onChange={(e) => setInputEcPeriod(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-gray-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
                          >
                            <option value="ከጠዋቱ">ከጠዋቱ (Morning: 6 AM - 11 AM GC)</option>
                            <option value="ከሰዓት">ከሰዓት (Afternoon: 12 PM - 5 PM GC)</option>
                            <option value="ከምሽቱ">ከምሽቱ (Evening: 6 PM - 11 PM GC)</option>
                            <option value="ከሌሊቱ">ከሌሊቱ (Night: 12 AM - 5 AM GC)</option>
                          </select>
                        </div>
                      </div>

                      {convertedFromEc && (
                        <div className="p-4 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl space-y-2">
                          <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
                            የፈረንጆች ዘመን አቆጣጠር ውጤት (Gregorian Result):
                          </span>
                          <div className="text-xl font-bold text-blue-950 dark:text-blue-100">
                            {convertedFromEc.dateStr} (ISO: {convertedFromEc.isoDate})
                          </div>
                          <div className="text-xs text-blue-700 dark:text-blue-400 flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Gregorian Time: {convertedFromEc.timeStr}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: PUBLIC HOLIDAYS */}
              {activeTab === "holidays" && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    Statutory public holidays under Ethiopian Labour Proclamation No. 1156/2019 and National Public Holidays Proclamation:
                  </p>

                  <div className="divide-y divide-gray-200 dark:divide-slate-800 border border-gray-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {STATUTORY_ETHIOPIAN_HOLIDAYS.map((h, idx) => {
                      const mInfo = ETHIOPIAN_MONTHS[h.ethMonth - 1];
                      const gcDate = ethiopianToGregorian({
                        year: dateData.year,
                        month: h.ethMonth,
                        day: h.ethDay,
                      });
                      const gcEat = new Date(gcDate.getTime() + 3 * 3600 * 1000);
                      const gcFormatted = `${String(gcEat.getUTCDate()).padStart(2, "0")}/${String(
                        gcEat.getUTCMonth() + 1
                      ).padStart(2, "0")}/${gcEat.getUTCFullYear()}`;

                      return (
                        <div
                          key={idx}
                          className="p-3 bg-white dark:bg-slate-850 hover:bg-gray-50 dark:hover:bg-slate-800/80 transition flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold flex items-center justify-center text-xs">
                              {h.ethDay}
                            </div>
                            <div>
                              <div className="font-bold text-xs text-gray-900 dark:text-white">
                                {h.nameAm}
                              </div>
                              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                                {h.nameEn}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                              {mInfo?.nameAm} {h.ethDay} ቀን
                            </div>
                            <div className="text-[10px] text-gray-400 dark:text-gray-500">
                              {gcFormatted} GC
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 dark:bg-slate-850 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
              <span className="flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                East Africa Time (EAT) UTC+3:00 • Addis Ababa, Ethiopia
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-semibold hover:bg-slate-800 transition cursor-pointer"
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
