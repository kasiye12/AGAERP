export interface NotificationItem {
  id: string;
  type: "INVENTORY" | "APPROVAL" | "TASK" | "ASSET" | "SYSTEM";
  title: string;
  message: string;
  severity: "CRITICAL" | "WARNING" | "INFO";
  href: string;
  timestamp: string;
  isRead?: boolean;
}
