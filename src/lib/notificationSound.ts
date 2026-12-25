export type NotificationTone = "chime" | "bell" | "pulse" | "subtle";
export type NotificationDomain = "INVENTORY" | "APPROVAL" | "TASK" | "ASSET" | "SYSTEM";

export interface CategoryPreference {
  enabled: boolean;
  sound: boolean;
}

export interface NotificationPreferences {
  soundEnabled: boolean;
  volume: number; // 0.0 to 1.0
  tone: NotificationTone;
  criticalOverrideSound: boolean;
  desktopNotifications: boolean;
  toastEnabled: boolean;
  pollIntervalSec: 30 | 60 | 120 | 300;
  dndUntil: number | null; // epoch ms
  categories: Record<NotificationDomain, CategoryPreference>;
}

export const NOTIFICATION_PREFS_STORAGE_KEY = "aga_notification_prefs_v1";
export const NOTIFICATION_PREFS_EVENT = "aga:notification-prefs-changed";

export const NOTIFICATION_TONES: Array<{
  id: NotificationTone;
  label: string;
  description: string;
}> = [
  { id: "chime", label: "ERP Chime", description: "Soft two-note ascending chime (recommended)" },
  { id: "bell", label: "Desk Bell", description: "Crisp harmonic ping for approvals & requests" },
  { id: "pulse", label: "Urgent Pulse", description: "Distinct double-tone for critical blockers" },
  { id: "subtle", label: "Subtle Tick", description: "Minimal low-distraction acoustic cue" },
];

export const NOTIFICATION_CATEGORIES: Array<{
  key: NotificationDomain;
  label: string;
  description: string;
}> = [
  { key: "APPROVAL", label: "Approvals & Workflows", description: "Material requests, POs, IPCs, leaves & vouchers" },
  { key: "INVENTORY", label: "Inventory & Reorder", description: "Low-stock warnings and zero-balance depots" },
  { key: "TASK", label: "Tasks & Schedule", description: "Overdue WBS milestones and CPM deadlines" },
  { key: "ASSET", label: "Equipment & Fleet", description: "Machinery under maintenance and breakdown alerts" },
  { key: "SYSTEM", label: "System & HR Statutory", description: "Broadcast alerts, retirement notices & governance" },
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  soundEnabled: true,
  volume: 0.65,
  tone: "chime",
  criticalOverrideSound: true,
  desktopNotifications: false,
  toastEnabled: true,
  pollIntervalSec: 60,
  dndUntil: null,
  categories: {
    APPROVAL: { enabled: true, sound: true },
    INVENTORY: { enabled: true, sound: true },
    TASK: { enabled: true, sound: true },
    ASSET: { enabled: true, sound: true },
    SYSTEM: { enabled: true, sound: true },
  },
};

export function loadNotificationPreferences(): NotificationPreferences {
  if (typeof window === "undefined") return DEFAULT_NOTIFICATION_PREFS;
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...parsed,
      volume:
        typeof parsed.volume === "number"
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_NOTIFICATION_PREFS.volume,
      categories: {
        ...DEFAULT_NOTIFICATION_PREFS.categories,
        ...(parsed.categories || {}),
      },
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPreferences(prefs: NotificationPreferences): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent(NOTIFICATION_PREFS_EVENT, { detail: prefs }));
  } catch {
    // ignore quota errors
  }
}

export function isDndActive(prefs: NotificationPreferences): boolean {
  return Boolean(prefs.dndUntil && prefs.dndUntil > Date.now());
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = "sine"
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), ctx.currentTime + startOffset + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

/**
 * Plays a synthesized ERP notification sound using the Web Audio API.
 * Works offline with zero external audio asset dependencies.
 */
export function playNotificationSound(
  tone: NotificationTone = "chime",
  volume = 0.65,
  severity?: "CRITICAL" | "WARNING" | "INFO",
  overrideCritical = false
): boolean {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    const peak = Math.max(0.02, Math.min(0.6, volume * 0.45));
    const effectiveTone: NotificationTone =
      overrideCritical && severity === "CRITICAL" ? "pulse" : tone;

    switch (effectiveTone) {
      case "bell":
        scheduleTone(ctx, 1046.5, 0, 0.42, peak, "triangle");
        scheduleTone(ctx, 2093.0, 0, 0.25, peak * 0.35, "sine");
        break;
      case "pulse":
        scheduleTone(ctx, 880, 0, 0.14, peak, "triangle");
        scheduleTone(ctx, 1174.66, 0.16, 0.16, peak, "triangle");
        scheduleTone(ctx, 880, 0.36, 0.14, peak * 0.9, "triangle");
        scheduleTone(ctx, 1318.5, 0.52, 0.22, peak, "triangle");
        break;
      case "subtle":
        scheduleTone(ctx, 659.25, 0, 0.12, peak * 0.65, "sine");
        break;
      case "chime":
      default:
        scheduleTone(ctx, 587.33, 0, 0.2, peak, "sine");
        scheduleTone(ctx, 880.0, 0.14, 0.32, peak * 0.9, "sine");
        break;
    }
    return true;
  } catch {
    return false;
  }
}

export async function requestDesktopNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

export function triggerDesktopNotification(title: string, body: string, href?: string) {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, {
      body,
      icon: "/images/company/aga-logo.png",
      tag: `aga-erp-${title}`,
    });
    if (href) {
      n.onclick = () => {
        window.focus();
        window.location.href = href;
        n.close();
      };
    }
  } catch {
    // ignore browser notification errors
  }
}
