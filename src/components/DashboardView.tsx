"use client";

import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  Lock,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Zap,
} from "lucide-react";
import {
  formatDuration,
  formatShortTime,
  getLightReason,
  type ActivityEvent,
  type Mode,
  type RoomData,
} from "@/types/room";

type DashboardViewProps = {
  room: RoomData;
  events: ActivityEvent[];
  graceRemainingSec: number | null;
  scheduleBlocked: boolean;
  lightOnSeconds: number;
  energySavedKwh: number;
  onResetCount: () => void;
  onModeChange: (mode: Mode) => void;
  onManualLightToggle: () => void;
  onViewAllActivity: () => void;
};

const TONE_DOT: Record<ActivityEvent["tone"], string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  slate: "bg-gray-400",
  blue: "bg-blue-500",
  rose: "bg-rose-500",
};

export function DashboardView({
  room,
  events,
  graceRemainingSec,
  scheduleBlocked,
  lightOnSeconds,
  energySavedKwh,
  onResetCount,
  onModeChange,
  onManualLightToggle,
  onViewAllActivity,
}: DashboardViewProps) {
  const occupied = room.occupancyCount > 0;
  const isDark = room.brightness < room.brightnessThreshold;
  const clampedBrightness = Math.max(0, Math.min(1023, room.brightness));
  const brightnessPct = Math.round((clampedBrightness / 1023) * 100);
  const thresholdPct = Math.round(
    (Math.max(0, Math.min(1023, room.brightnessThreshold)) / 1023) * 100
  );
  const reason = getLightReason(room, scheduleBlocked);
  const isManual = room.mode === "manual";
  const latestFive = events.slice(0, 5);

  return (
    <div className="space-y-3.5">
      {/* 1. Minimalist 3-Column KPI Cards (No Drop Shadow) */}
      <div className="grid gap-3 md:grid-cols-3">
        {/* Room Status KPI */}
        <section
          className={`relative overflow-hidden rounded-2xl p-4 ${
            occupied ? "ui-card-occupied" : "ui-card"
          }`}
        >
          <CheckCircle2
            size={48}
            strokeWidth={1.5}
            className={`pointer-events-none absolute right-3.5 top-3.5 ${
              occupied ? "text-emerald-500/20" : "text-gray-300/60"
            }`}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-medium text-gray-500">
              Room status
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[28px] font-bold leading-none tracking-tight text-gray-900 tabular-nums">
              {room.occupancyCount}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                occupied
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {occupied ? "OCCUPIED" : "EMPTY"}
            </span>
            {room.occupancyCount > 0 && (
              <button
                type="button"
                onClick={onResetCount}
                className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 cursor-pointer"
              >
                <RotateCcw size={10.5} />
                Reset
              </button>
            )}
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                occupied ? "bg-emerald-500" : "bg-gray-300"
              }`}
              style={{ width: occupied ? "100%" : "6%" }}
            />
          </div>
        </section>

        {/* Light Status KPI */}
        <section
          className={`relative overflow-hidden rounded-2xl p-4 transition-colors ${
            room.lightState ? "ui-card-light-on" : "ui-card"
          }`}
        >
          <Lightbulb
            size={48}
            strokeWidth={1.5}
            className={`pointer-events-none absolute right-3.5 top-3.5 ${
              room.lightState ? "text-amber-500/25" : "text-gray-300/60"
            }`}
          />

          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-gray-500">
              Light status
            </span>
            {graceRemainingSec !== null && graceRemainingSec > 0 && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-700 tabular-nums">
                Auto-off in {graceRemainingSec}s
              </span>
            )}
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[28px] font-bold leading-none tracking-tight text-gray-900">
              {room.lightState ? "ON" : "OFF"}
            </span>
            <span className="truncate text-[12px] font-medium text-gray-500">
              {reason}
            </span>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                room.lightState ? "bg-amber-500" : "bg-gray-300"
              }`}
              style={{ width: room.lightState ? "100%" : "6%" }}
            />
          </div>
        </section>

        {/* Room Brightness KPI */}
        <section className="ui-card-brightness relative overflow-hidden rounded-2xl p-4">
          {isDark ? (
            <Moon
              size={48}
              strokeWidth={1.6}
              className="pointer-events-none absolute right-3.5 top-3.5 text-[#1d1d1f]"
            />
          ) : (
            <Sun
              size={48}
              strokeWidth={1.6}
              className="pointer-events-none absolute right-3.5 top-3.5 text-orange-500"
            />
          )}

          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-gray-500">
              Room brightness
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[28px] font-bold leading-none tracking-tight text-gray-900 tabular-nums">
              {room.brightness}
            </span>
            <span className="text-[12.5px] text-gray-500 tabular-nums">
              / 1023
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isDark
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {isDark ? "DARK" : "BRIGHT"}
            </span>
          </div>

          <div className="relative mt-4 h-1.5 w-full rounded-full bg-gray-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${brightnessPct}%`,
                backgroundColor: isDark ? "#6366f1" : "#f59e0b",
              }}
            />
            <span
              title={`Threshold: ${room.brightnessThreshold}`}
              className="absolute -top-1 h-3.5 w-0.5 rounded-full bg-gray-900"
              style={{ left: `${thresholdPct}%` }}
            />
          </div>
        </section>
      </div>

      {/* 2. Secondary Metrics Row: Temperature (DHT11) + Energy & Usage Tracker */}
      <div className="grid gap-3 md:grid-cols-2">
        <section className="ui-card flex items-center justify-between rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <Thermometer size={16} />
            </span>
            <div>
              <p className="text-[12px] font-medium text-gray-500">
                Room temperature (DHT11)
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-[18px] font-bold text-gray-900 tabular-nums">
                  {room.temperature !== null ? `${room.temperature.toFixed(1)}°C` : "-- °C"}
                </span>
                {room.humidity !== null && (
                  <span className="text-[11.5px] text-gray-500 tabular-nums">
                    Humidity: {room.humidity}%
                  </span>
                )}
              </div>
            </div>
          </div>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10.5px] font-medium text-gray-600">
            {room.temperature !== null ? "Live" : "Waiting sensor"}
          </span>
        </section>

        <section className="ui-card flex items-center justify-between rounded-2xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Zap size={16} />
            </span>
            <div>
              <p className="text-[12px] font-medium text-gray-500">
                Energy &amp; usage tracker
              </p>
              <div className="flex items-baseline gap-3 text-[13px] text-gray-700 tabular-nums">
                <span>
                  ON time:{" "}
                  <strong className="font-semibold text-gray-900">
                    {formatDuration(lightOnSeconds)}
                  </strong>
                </span>
                <span className="text-gray-300">·</span>
                <span>
                  Saved:{" "}
                  <strong className="font-semibold text-emerald-700">
                    {energySavedKwh.toFixed(4)} kWh
                  </strong>
                </span>
              </div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
            12W LED
          </span>
        </section>
      </div>

      {/* 3. Flat Quick Control Bar */}
      <section className="ui-card rounded-2xl px-4 py-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 md:justify-start">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                <SlidersHorizontal size={15} />
              </span>
              <div>
                <h3 className="text-[13px] font-semibold text-gray-900">
                  Lighting Mode
                </h3>
                <p className="text-[11.5px] text-gray-500">
                  {isManual
                    ? "Manual override active"
                    : "Automated by occupancy & LDR"}
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-100 p-0.5">
              {(["auto", "manual"] as Mode[]).map((m) => {
                const active = room.mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onModeChange(m)}
                    className={`rounded-md px-3 py-1 text-[12px] font-semibold capitalize transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-gray-900 ring-1 ring-gray-200/80"
                        : "text-gray-500 hover:text-gray-800"
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden h-7 w-px bg-gray-200 md:block" />

          <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/70 px-3 py-2 md:min-w-[280px]">
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${
                  isManual && room.manualLightCommand
                    ? "bg-amber-100 text-amber-700"
                    : "border border-gray-200 bg-white text-gray-400"
                }`}
              >
                {isManual ? <Lightbulb size={14} /> : <Lock size={13} />}
              </span>
              <div>
                <p className="text-[12.5px] font-semibold text-gray-900">
                  Manual Light ON/OFF
                </p>
                <p className="text-[11px] text-gray-500">
                  {isManual
                    ? `Commanded ${room.manualLightCommand ? "ON" : "OFF"}`
                    : "Switch to Manual to toggle"}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isManual ? room.manualLightCommand : false}
              aria-label="Manual Light ON/OFF"
              disabled={!isManual}
              onClick={onManualLightToggle}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                !isManual
                  ? "cursor-not-allowed bg-gray-300 opacity-50"
                  : room.manualLightCommand
                  ? "cursor-pointer bg-amber-500"
                  : "cursor-pointer bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                  isManual && room.manualLightCommand
                    ? "translate-x-5.5"
                    : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Flat Recent Activity (Latest 5) */}
      <section className="ui-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Clock size={14} className="text-gray-400" />
            <h3 className="text-[13px] font-semibold text-gray-900">
              Recent Activity
            </h3>
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10.5px] font-medium text-gray-600">
              Latest 5
            </span>
          </div>

          <button
            type="button"
            onClick={onViewAllActivity}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-gray-600 transition-colors hover:text-gray-900 cursor-pointer"
          >
            Full log
            <ArrowRight size={12.5} />
          </button>
        </div>

        {latestFive.length === 0 ? (
          <p className="px-4 py-5 text-center text-[12.5px] text-gray-500">
            No events recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {latestFive.map((ev) => (
              <li
                key={ev.id}
                className="flex items-center gap-2.5 px-4 py-2 text-[12.5px]"
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${TONE_DOT[ev.tone]}`}
                />
                <span className="font-mono-code shrink-0 text-[11.5px] text-gray-500">
                  {formatShortTime(ev.timestamp)}
                </span>
                <span className="text-gray-300">—</span>
                <span className="truncate text-gray-800">{ev.message}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
