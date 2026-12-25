"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Wrench,
  ShieldAlert,
  Package,
  Calendar,
  X,
  ExternalLink
} from "lucide-react";
import type { NotificationItem } from "@/lib/notificationsTypes";
import {
  fetchLiveNotifications,
  dismissSystemAlert,
  clearAllSystemAlerts
} from "@/app/notifications/actions";
import { formatDeterministicTime } from "@/lib/dateUtils";

export function NotificationsBell() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "APPROVAL" | "INVENTORY" | "TASK" | "SYSTEM">("ALL");
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load dismissed items from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("aga_dismissed_notifications") || localStorage.getItem("tnt_dismissed_notifications");
      if (stored) {
        setDismissedIds(JSON.parse(stored));
      }
    } catch (e) {
      // ignore
    }
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await fetchLiveNotifications();
      if (Array.isArray(data)) {
        setNotifications(data);
      }
    } catch (err) {
      console.error("Failed to load notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 60 seconds only when the tab is actively visible
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchNotifications();
      }
    }, 60000);
    return () => clearInterval(interval);
  }, []);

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

  const activeNotifications = notifications.filter((n) => !dismissedIds.includes(n.id));
  const unreadCount = activeNotifications.length;

  const filteredNotifications = activeNotifications.filter((n) => {
    if (filter === "ALL") return true;
    return n.type === filter;
  });

  const dismissOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem("aga_dismissed_notifications", JSON.stringify(updated));
    } catch (err) {}
    if (id.startsWith("sys-")) {
      dismissSystemAlert(id).catch(() => {});
    }
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setDismissedIds(allIds);
    try {
      localStorage.setItem("aga_dismissed_notifications", JSON.stringify(allIds));
    } catch (err) {}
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
          if (!isOpen) fetchNotifications();
        }}
        className="relative p-2 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        title="Notifications & Alerts"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-900 animate-pulse">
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
                Alerts & Notifications
              </span>
              {unreadCount > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 font-medium">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-blue-600 dark:text-blue-400 hover:underline font-medium"
              >
                Clear all
              </button>
            )}
          </div>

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
          <div className="p-2.5 border-t border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950/50 text-center">
            <Link
              href="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 font-medium"
            >
              Open Full Alerts Command Center &rarr;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
