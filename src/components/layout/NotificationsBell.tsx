"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Wrench,
  ShieldAlert,
  Package,
  Calendar,
  X,
  ExternalLink,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Moon,
} from "lucide-react";
import type { NotificationItem } from "@/lib/notificationsTypes";
import {
  fetchLiveNotifications,
  dismissSystemAlert,
  clearAllSystemAlerts,
} from "@/app/notifications/actions";
import { formatDeterministicTime } from "@/lib/dateUtils";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREFS_EVENT,
  NotificationDomain,
  NotificationPreferences,
  isDndActive,
  loadNotificationPreferences,
  playNotificationSound,
  saveNotificationPreferences,
  triggerDesktopNotification,
} from "@/lib/notificationSound";

export function NotificationsBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "APPROVAL" | "INVENTORY" | "TASK">("ALL");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const [toastItem, setToastItem] = useState<NotificationItem | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);
  const prefsRef = useRef<NotificationPreferences>(DEFAULT_NOTIFICATION_PREFS);
  const dismissedRef = useRef<Set<string>>(new Set());

  prefsRef.current = prefs;
  dismissedRef.current = new Set(dismissedIds);

  // Load dismissed items & preferences from localStorage
  useEffect(() => {
    const loadedPrefs = loadNotificationPreferences();
    setPrefs(loadedPrefs);
    prefsRef.current = loadedPrefs;

    try {
      const stored =
        localStorage.getItem("aga_dismissed_notifications") ||
        localStorage.getItem("tnt_dismissed_notifications");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setDismissedIds(parsed);
          dismissedRef.current = new Set(parsed);
        }
      }
    } catch {
      // ignore
    }

    const onPrefsChange = (e: Event) => {
      const detail = (e as CustomEvent<NotificationPreferences>).detail;
      const next = detail || loadNotificationPreferences();
      setPrefs(next);
      prefsRef.current = next;
    };
    window.addEventListener(NOTIFICATION_PREFS_EVENT, onPrefsChange);
    return () => window.removeEventListener(NOTIFICATION_PREFS_EVENT, onPrefsChange);
  }, []);

  const fetchNotifications = useCallback(async (isPoll = false) => {
    setLoading(true);
    try {
      const data = await fetchLiveNotifications();
      if (!Array.isArray(data)) return;

      setNotifications(data);

      const currentPrefs = prefsRef.current;
      const dnd = isDndActive(currentPrefs);
      const newlyArrived = data.filter(
        (n) =>
          !seenIdsRef.current.has(n.id) &&
          !dismissedRef.current.has(n.id) &&
          (currentPrefs.categories[n.type as NotificationDomain]?.enabled ?? true)
      );

      if (!initializedRef.current) {
        initializedRef.current = true;
      } else if (isPoll && newlyArrived.length > 0 && !dnd) {
        const top =
          newlyArrived.find((n) => n.severity === "CRITICAL") || newlyArrived[0];
        const catPref = currentPrefs.categories[top.type as NotificationDomain];

        if (currentPrefs.soundEnabled && (catPref?.sound ?? true)) {
          playNotificationSound(
            currentPrefs.tone,
            currentPrefs.volume,
            top.severity,
            currentPrefs.criticalOverrideSound
          );
        }

        if (currentPrefs.toastEnabled) {
          setToastItem(top);
          setTimeout(() => {
            setToastItem((curr) => (curr?.id === top.id ? null : curr));
          }, 6000);
        }

        if (currentPrefs.desktopNotifications) {
          triggerDesktopNotification(top.title, top.message, top.href);
        }
      }

      for (const n of data) seenIdsRef.current.add(n.id);
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications(false);
    const intervalMs = Math.max(15, prefs.pollIntervalSec || 60) * 1000;
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications(true);
      }
    }, intervalMs);
    return () => clearInterval(interval);
  }, [fetchNotifications, prefs.pollIntervalSec]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const dndActive = isDndActive(prefs);
  const soundActive = prefs.soundEnabled && !dndActive;

  const activeNotifications = notifications.filter(
    (n) =>
      !dismissedIds.includes(n.id) &&
      (prefs.categories[n.type as NotificationDomain]?.enabled ?? true)
  );
  const unreadCount = activeNotifications.length;

  const filteredNotifications = activeNotifications.filter((n) => {
    if (filter === "ALL") return true;
    return n.type === filter;
  });

  const toggleSound = () => {
    const next: NotificationPreferences = {
      ...prefs,
      soundEnabled: !prefs.soundEnabled,
    };
    setPrefs(next);
    saveNotificationPreferences(next);
    if (next.soundEnabled) {
      playNotificationSound(next.tone, next.volume);
    }
  };

  const toggleSnooze1h = () => {
    const next: NotificationPreferences = {
      ...prefs,
      dndUntil: dndActive ? null : Date.now() + 60 * 60 * 1000,
    };
    setPrefs(next);
    saveNotificationPreferences(next);
  };

  const dismissOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem("aga_dismissed_notifications", JSON.stringify(updated));
    } catch {}
    if (id.startsWith("sys-")) {
      dismissSystemAlert(id).catch(() => {});
    }
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setDismissedIds(allIds);
    try {
      localStorage.setItem("aga_dismissed_notifications", JSON.stringify(allIds));
    } catch {}
    clearAllSystemAlerts().catch(() => {});
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "INVENTORY":
        return <Package className="w-4 h-4 text-amber-500" />;
      case "APPROVAL":
        return <Clock className="w-4 h-4 text-blue-500" />;
      case "TASK":
        return <Calendar className="w-4 h-4 text-rose-500" />;
      case "ASSET":
        return <Wrench className="w-4 h-4 text-orange-500" />;
      default:
        return <ShieldAlert className="w-4 h-4 text-indigo-500" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "CRITICAL":
        return "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-red-200 dark:border-red-900";
      case "WARNING":
        return "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-900";
      default:
        return "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200 dark:border-blue-900";
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) fetchNotifications(false);
        }}
        className="relative p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        title={
          dndActive
            ? "Notifications Snoozed (Do Not Disturb)"
            : soundActive
            ? "Notifications & Sound Alerts (ON)"
            : "Notifications (Muted)"
        }
        aria-label="Notifications"
      >
        {dndActive || !prefs.soundEnabled ? (
          <BellOff className="w-5 h-5 text-slate-400" />
        ) : (
          <Bell className="w-5 h-5" />
        )}
        {unreadCount > 0 && (
          <span
            className={`absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-900 ${
              dndActive ? "bg-slate-500" : "bg-red-600 animate-pulse"
            }`}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Card */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-gray-900 dark:text-white">
                Alerts &amp; Notifications
              </span>
              {unreadCount > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-medium">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleSound}
                title={prefs.soundEnabled ? "Mute notification sound" : "Enable notification sound"}
                className={`p-1.5 rounded-md transition-colors ${
                  prefs.soundEnabled
                    ? "text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/50"
                    : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {prefs.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={toggleSnooze1h}
                title={dndActive ? "Resume notifications" : "Snooze alerts for 1 hour (DND)"}
                className={`p-1.5 rounded-md transition-colors ${
                  dndActive
                    ? "text-amber-600 bg-amber-50 dark:text-amber-300 dark:bg-amber-950/50"
                    : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Moon className="w-4 h-4" />
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="ml-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>

          {dndActive && (
            <div className="px-4 py-1.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 flex items-center justify-between text-[11px] text-amber-800 dark:text-amber-300">
              <span>Do Not Disturb active (sound &amp; popups paused)</span>
              <button onClick={toggleSnooze1h} className="font-bold underline">
                Resume
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 px-3 py-2 border-b border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs overflow-x-auto">
            {(["ALL", "APPROVAL", "INVENTORY", "TASK"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-2.5 py-1 rounded-md transition-colors capitalize ${
                  filter === tab
                    ? "bg-blue-600 text-white font-medium shadow-xs"
                    : "text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800"
                }`}
              >
                {tab === "ALL" ? "All" : tab.toLowerCase()}
              </button>
            ))}
          </div>

          {/* List Area */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
            {loading && notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">Loading alerts...</div>
            ) : filteredNotifications.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  All systems operational
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  No active bottlenecks or pending alerts.
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => (
                <div
                  key={item.id}
                  className="group relative flex items-start gap-3 p-3.5 hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="mt-0.5 p-1.5 rounded-lg bg-gray-100 dark:bg-slate-800 shrink-0">
                    {getIcon(item.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-xs font-semibold text-gray-900 dark:text-white truncate">
                        {item.title}
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.2 rounded font-medium border ${getSeverityBadge(
                          item.severity
                        )}`}
                      >
                        {item.severity}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-snug line-clamp-2">
                      {item.message}
                    </p>
                    <div className="mt-2 flex items-center gap-3">
                      <Link
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className="inline-flex items-center text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-medium"
                      >
                        Action item <ExternalLink className="w-2.5 h-2.5 ml-1" />
                      </Link>
                      <span className="text-[10px] text-gray-400">
                        {formatDeterministicTime(item.timestamp)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => dismissOne(item.id, e)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 opacity-0 group-hover:opacity-100 transition-opacity p-1"
                    title="Dismiss alert"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-3 py-2.5 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 flex items-center justify-between gap-2 text-xs">
            <Link
              href="/notifications?tab=settings"
              onClick={() => setIsOpen(false)}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 font-medium"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Sound Settings
            </Link>
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-blue-600 dark:text-blue-400 hover:text-blue-700 font-semibold"
            >
              Command Center &rarr;
            </Link>
          </div>
        </div>
      )}

      {/* Live Toast Popup for New Incoming Alerts */}
      {toastItem && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-[100] w-80 max-w-[calc(100vw-2rem)] rounded-xl border shadow-2xl p-3.5 bg-white dark:bg-slate-900 ${
            toastItem.severity === "CRITICAL"
              ? "border-rose-400 dark:border-rose-700"
              : toastItem.severity === "WARNING"
              ? "border-amber-400 dark:border-amber-700"
              : "border-blue-400 dark:border-blue-700"
          }`}
        >
          <div className="flex items-start gap-2.5">
            <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0">
              {getIcon(toastItem.type)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                  {toastItem.title}
                </span>
                <button
                  type="button"
                  onClick={() => setToastItem(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Close notification toast"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                {toastItem.message}
              </p>
              <Link
                href={toastItem.href}
                onClick={() => setToastItem(null)}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 mt-1.5 hover:underline"
              >
                Open Alert <ExternalLink className="w-2.5 h-2.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
