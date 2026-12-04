"use client";

import { CalendarClock, Database, Gauge, RotateCcw, Sparkles, Timer } from "lucide-react";
import type { RoomData, ScheduleConfig } from "@/types/room";

type SettingsViewProps = {
  room: RoomData;
  demoMode: boolean;
  firebaseReady: boolean;
  graceSeconds: number;
  schedule: ScheduleConfig;
  onThresholdChange: (value: number) => void;
  onResetCount: () => void;
  onToggleDemoMode: () => void;
  onGraceChange: (seconds: number) => void;
  onScheduleChange: (next: ScheduleConfig) => void;
};

const PRESETS = [
  { label: "Dim", value: 300 },
  { label: "Default", value: 450 },
  { label: "Bright", value: 650 },
];

const GRACE_OPTIONS = [0, 5, 10, 15];

export function SettingsView({
  room,
  demoMode,
  firebaseReady,
  graceSeconds,
  schedule,
  onThresholdChange,
  onResetCount,
  onToggleDemoMode,
  onGraceChange,
  onScheduleChange,
}: SettingsViewProps) {
  const thresholdPct = Math.round((room.brightnessThreshold / 1023) * 100);
  const currentPct = Math.round((room.brightness / 1023) * 100);
  const isDark = room.brightness < room.brightnessThreshold;

  return (
    <div className="space-y-3">
      {/* 1. Darkness Threshold Slider */}
      <section className="ui-card rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
              <Gauge size={16} />
            </span>
            <div>
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                Darkness Threshold
              </h3>
              <p className="text-[11.5px] text-gray-500">
                LDR cutoff (0–1023) below which the room is treated as dark
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {PRESETS.map((preset) => {
              const active = room.brightnessThreshold === preset.value;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onThresholdChange(preset.value)}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {preset.label} ({preset.value})
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={1023}
            step={5}
            value={room.brightnessThreshold}
            onChange={(e) => onThresholdChange(Number(e.target.value))}
            aria-label="Darkness threshold slider"
            className="threshold-slider"
          />
          <span className="font-mono-code w-24 shrink-0 rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-center text-[12px] font-semibold tabular-nums text-gray-900">
            {room.brightnessThreshold} ({thresholdPct}%)
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-[11.5px] text-gray-600">
          <span>
            Current LDR:{" "}
            <strong className="font-mono-code text-gray-900">
              {room.brightness}/1023 ({currentPct}%)
            </strong>
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
              isDark
                ? "bg-indigo-50 text-indigo-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            Currently {isDark ? "DARK" : "BRIGHT"}
          </span>
        </div>
      </section>

      {/* 2. Auto-Off Grace Timer + Peak Hours Schedule */}
      <div className="grid gap-3 md:grid-cols-2">
        {/* Grace Timer */}
        <section className="ui-card flex flex-col justify-between gap-3 rounded-xl p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Timer size={15} />
            </span>
            <div>
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                Auto-Off Grace Timer
              </h3>
              <p className="text-[11.5px] text-gray-500">
                Delay after room becomes empty before turning light OFF
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {GRACE_OPTIONS.map((sec) => {
              const active = graceSeconds === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => onGraceChange(sec)}
                  className={`flex-1 rounded-lg border py-1.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? "border-gray-900 bg-gray-900 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {sec === 0 ? "Instant" : `${sec}s`}
                </button>
              );
            })}
          </div>
        </section>

        {/* Peak Hours / Schedule */}
        <section className="ui-card flex flex-col justify-between gap-3 rounded-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <CalendarClock size={15} />
              </span>
              <div>
                <h3 className="text-[13.5px] font-semibold text-gray-900">
                  Peak Hours Schedule
                </h3>
                <p className="text-[11.5px] text-gray-500">
                  Allow lighting only during active hours
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={schedule.enabled}
              aria-label="Toggle Peak Hours Schedule"
              onClick={() =>
                onScheduleChange({ ...schedule, enabled: !schedule.enabled })
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                schedule.enabled ? "bg-gray-900" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-4.5 w-4.5 rounded-full bg-white transition-transform ${
                  schedule.enabled ? "translate-x-5.5" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div className="flex items-center gap-2 text-[12px] text-gray-700">
            <label className="flex items-center gap-1.5">
              <span className="text-gray-500">From</span>
              <input
                type="number"
                min={0}
                max={23}
                value={schedule.startHour}
                onChange={(e) =>
                  onScheduleChange({
                    ...schedule,
                    startHour: Math.max(0, Math.min(23, Number(e.target.value))),
                  })
                }
                className="font-mono-code w-14 rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-center text-gray-900"
              />
              <span className="text-gray-500">:00</span>
            </label>
            <span className="text-gray-400">→</span>
            <label className="flex items-center gap-1.5">
              <span className="text-gray-500">To</span>
              <input
                type="number"
                min={0}
                max={23}
                value={schedule.endHour}
                onChange={(e) =>
                  onScheduleChange({
                    ...schedule,
                    endHour: Math.max(0, Math.min(23, Number(e.target.value))),
                  })
                }
                className="font-mono-code w-14 rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-center text-gray-900"
              />
              <span className="text-gray-500">:00</span>
            </label>
          </div>
        </section>
      </div>

      {/* 3. Reset Count + Demo Mode Row */}
      <div className="grid gap-3 md:grid-cols-2">
        <section className="ui-card flex items-center justify-between gap-3 rounded-xl p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
              <RotateCcw size={15} />
            </span>
            <div>
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                Reset Occupancy Count
              </h3>
              <p className="text-[11.5px] text-gray-500">
                Set count to 0 (current: {room.occupancyCount})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetCount}
            disabled={room.occupancyCount === 0}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-gray-800 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <RotateCcw size={12.5} />
            Reset
          </button>
        </section>

        <section className="ui-card flex items-center justify-between gap-3 rounded-xl p-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                demoMode
                  ? "bg-amber-50 text-amber-600"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              <Sparkles size={15} />
            </span>
            <div>
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                Demo Mode
              </h3>
              <p className="text-[11.5px] text-gray-500">
                Show floating sensor test bar
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={demoMode}
            aria-label="Toggle Demo Mode"
            onClick={onToggleDemoMode}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              demoMode ? "bg-gray-900" : "bg-gray-300"
            }`}
          >
            <span
              className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                demoMode ? "translate-x-5.5" : "translate-x-1"
              }`}
            />
          </button>
        </section>
      </div>

      {/* 4. Firebase Connection Summary */}
      <section className="ui-card flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Database size={15} className="text-gray-500" />
          <span className="text-[12.5px] font-medium text-gray-700">
            Firebase Realtime Database (<span className="font-mono-code">/room</span>)
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            firebaseReady
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
              : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
          }`}
        >
          {firebaseReady ? "Configured (.env.local)" : "Demo Fallback"}
        </span>
      </section>
    </div>
  );
}
