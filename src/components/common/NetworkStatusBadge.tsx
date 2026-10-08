"use client";

import React, { useState, useEffect } from "react";
import { Wifi, WifiOff, AlertTriangle } from "lucide-react";

export function NetworkStatusBadge() {
  const [isOnline, setIsOnline] = useState(true);
  const [showOfflineBanner, setShowOfflineBanner] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      setShowOfflineBanner(!navigator.onLine);

      const handleOnline = () => {
        setIsOnline(true);
        setShowOfflineBanner(false);
      };

      const handleOffline = () => {
        setIsOnline(false);
        setShowOfflineBanner(true);
      };

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  return (
    <>
      {/* Top Header Badge */}
      <div
        className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all border ${
          isOnline
            ? "bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
            : "bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 animate-pulse"
        }`}
        title={isOnline ? "Network Connected (Online)" : "Offline Mode: Cached field mode active"}
      >
        {isOnline ? (
          <>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping opacity-75" />
            <Wifi className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>Online</span>
          </>
        ) : (
          <>
            <WifiOff className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Offline (መስመር ውጭ)</span>
          </>
        )}
      </div>

      {/* Floating Alert Banner if Offline */}
      {showOfflineBanner && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 bg-amber-900/95 text-white p-3.5 rounded-2xl shadow-2xl border border-amber-700 flex items-start gap-3 backdrop-blur-md transition-all">
          <div className="p-2 rounded-xl bg-amber-800/80 text-amber-200 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-200">
              Site Offline Mode • ከመስመር ውጭ ሁነታ
            </h4>
            <p className="text-[11px] text-amber-100/90 mt-0.5 leading-snug">
              Internet connection is unavailable. Cached records and forms remain accessible. Changes will sync once connectivity is restored.
            </p>
          </div>
          <button
            onClick={() => setShowOfflineBanner(false)}
            className="text-amber-300 hover:text-white text-xs font-bold px-1.5 py-0.5"
            title="Dismiss alert"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
