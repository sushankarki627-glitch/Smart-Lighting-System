export type Mode = "auto" | "manual";

export type NavSection = "dashboard" | "activity" | "hardware" | "settings";

export type RoomData = {
  occupancyCount: number;
  brightness: number;
  brightnessThreshold: number;
  lightState: boolean;
  mode: Mode;
  manualLightCommand: boolean;
  lastUpdated: number;
  temperature: number | null;
  humidity: number | null;
};

export type ScheduleConfig = {
  enabled: boolean;
  startHour: number; // 0-23
  endHour: number;   // 0-23
};

export type LcdConfig = {
  customMode: boolean;
  line1: string;
  line2: string;
  backlight: boolean;
};

export type ActivityEvent = {
  id: string;
  timestamp: number;
  message: string;
  category: "occupancy" | "light" | "mode" | "system";
  tone: "emerald" | "amber" | "slate" | "blue" | "rose";
};

export const INITIAL_ROOM: RoomData = {
  occupancyCount: 0,
  brightness: 0,
  brightnessThreshold: 450,
  lightState: false,
  mode: "auto",
  manualLightCommand: false,
  lastUpdated: 0,
  temperature: null,
  humidity: null,
};

/**
 * Supports Unix timestamps in either seconds (10 digits) or milliseconds (13 digits).
 */
export function normalizeTimestampMs(ts: number): number {
  const num = Number(ts);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return num < 1_000_000_000_000 ? num * 1000 : num;
}

export function computeAutoLight(
  occupancyCount: number,
  brightness: number,
  brightnessThreshold: number
): boolean {
  return occupancyCount > 0 && brightness < brightnessThreshold;
}

export function isWithinSchedule(schedule: ScheduleConfig, nowMs: number): boolean {
  if (!schedule.enabled || !nowMs) return true;
  const hour = new Date(nowMs).getHours();
  if (schedule.startHour <= schedule.endHour) {
    return hour >= schedule.startHour && hour < schedule.endHour;
  }
  // Overnight schedule (e.g. 18:00 -> 06:00)
  return hour >= schedule.startHour || hour < schedule.endHour;
}

export function getLightReason(room: RoomData, scheduleBlocked = false): string {
  if (scheduleBlocked) return "Outside Peak Schedule";
  if (room.mode === "manual") return "Manual Override";
  if (room.occupancyCount <= 0) return "Auto: Room Empty";
  if (room.brightness < room.brightnessThreshold) return "Auto: Room Occupied & Dark";
  return "Auto: Sufficient Daylight";
}

export function formatShortTime(timestampMs: number): string {
  if (!timestampMs) return "--:-- --";
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function formatRelativeTime(timestampMs: number, nowMs: number): string {
  if (!timestampMs || !nowMs) return "Never";
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 5) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestampMs).toLocaleDateString();
}
