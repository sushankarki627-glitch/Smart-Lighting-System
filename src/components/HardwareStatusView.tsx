"use client";

import { useState } from "react";
import {
  Cpu,
  Gauge,
  Lightbulb,
  Monitor,
  Radio,
  RotateCcw,
  Send,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  formatRelativeTime,
  getLightReason,
  type LcdConfig,
  type RoomData,
} from "@/types/room";

type HardwareStatusViewProps = {
  room: RoomData;
  online: boolean;
  lastUpdatedMs: number;
  nowMs: number;
  demoMode: boolean;
  lcd: LcdConfig;
  onSendLcdText: (line1: string, line2: string) => void;
  onToggleLcdBacklight: () => void;
  onResetLcdAuto: () => void;
};

function pad16(str: string): string {
  return str.slice(0, 16).padEnd(16, " ");
}

export function HardwareStatusView({
  room,
  online,
  lastUpdatedMs,
  nowMs,
  demoMode,
  lcd,
  onSendLcdText,
  onToggleLcdBacklight,
  onResetLcdAuto,
}: HardwareStatusViewProps) {
  const [draftLine1, setDraftLine1] = useState(lcd.line1);
  const [draftLine2, setDraftLine2] = useState(lcd.line2);

  const isDark = room.brightness < room.brightnessThreshold;
  const brightnessPct = Math.round(
    (Math.max(0, Math.min(1023, room.brightness)) / 1023) * 100
  );
  const reason = getLightReason(room);

  const line1 = pad16(
    lcd.customMode
      ? lcd.line1
      : room.occupancyCount > 0
      ? `Room: Occupied`
      : `Room: Empty`
  );
  const line2 = pad16(
    lcd.customMode ? lcd.line2 : `Light: ${room.lightState ? "ON" : "OFF"}`
  );

  const lcdLit = online && lcd.backlight;

  return (
    <div className="space-y-3.5">
      {/* Compact 4-Card Component Grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* NodeMCU ESP8266 */}
        <section className="ui-card rounded-xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                online
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-rose-50 text-rose-600"
              }`}
            >
              {online ? <Wifi size={15} /> : <WifiOff size={15} />}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                online
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-rose-50 text-rose-700 ring-1 ring-rose-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  online ? "bg-emerald-500 animate-pulse-live" : "bg-rose-500"
                }`}
              />
              {online ? "Online" : "Offline"}
            </span>
          </div>
          <h3 className="mt-2.5 text-[13px] font-semibold text-gray-900">
            NodeMCU ESP8266
          </h3>
          <p className="text-[11.5px] text-gray-500">
            Sync:{" "}
            <span className="font-mono-code text-gray-700">
              {demoMode
                ? "Demo live"
                : formatRelativeTime(lastUpdatedMs, nowMs)}
            </span>
          </p>
        </section>

        {/* IR Sensors */}
        <section className="ui-card rounded-xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
              <Radio size={15} />
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                room.occupancyCount > 0
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
              }`}
            >
              {room.occupancyCount > 0 ? "Active" : "Ready"}
            </span>
          </div>
          <h3 className="mt-2.5 text-[13px] font-semibold text-gray-900">
            IR Sensors (Entry/Exit)
          </h3>
          <p className="text-[11.5px] text-gray-500 tabular-nums">
            Count:{" "}
            <strong className="font-semibold text-gray-800">
              {room.occupancyCount}
            </strong>
          </p>
        </section>

        {/* LDR Sensor */}
        <section className="ui-card rounded-xl p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-700">
              <Gauge size={15} />
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                isDark
                  ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                  : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
              }`}
            >
              {isDark ? "Dark" : "Bright"}
            </span>
          </div>
          <h3 className="mt-2.5 text-[13px] font-semibold text-gray-900">
            LDR Sensor (A0)
          </h3>
          <p className="font-mono-code text-[11.5px] text-gray-600 tabular-nums">
            {room.brightness} / 1023 ({brightnessPct}%)
          </p>
        </section>

        {/* Relay & Bulb */}
        <section
          className={`rounded-xl p-3.5 ${
            room.lightState ? "ui-card-light-on" : "ui-card"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                room.lightState
                  ? "bg-amber-500 text-white"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              <Lightbulb size={15} />
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                room.lightState
                  ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
              }`}
            >
              {room.lightState ? "Active (ON)" : "Idle (OFF)"}
            </span>
          </div>
          <h3 className="mt-2.5 text-[13px] font-semibold text-gray-900">
            Relay &amp; Bulb (D1)
          </h3>
          <p className="truncate text-[11.5px] text-gray-500">{reason}</p>
        </section>
      </div>

      {/* 16x2 LCD Mirror + Custom LCD Control */}
      <div className="grid gap-3 lg:grid-cols-2">
        <section className="ui-card rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Monitor size={15} className="text-gray-500" />
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                LCD Display Mirror (16×2)
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 font-mono-code text-[10.5px] text-gray-600">
              <Cpu size={11} />
              I2C 0x27
            </span>
          </div>

          <div className="mt-3 rounded-xl border border-gray-300 bg-[#1f2937] p-3">
            <div className="mb-1.5 flex items-center justify-between font-mono-code text-[9.5px] text-gray-400">
              <span>LCD1602 {lcd.customMode ? "(CUSTOM)" : "(AUTO)"}</span>
              <span className={lcdLit ? "text-emerald-400" : "text-rose-400"}>
                {lcdLit ? "● BACKLIGHT ON" : "● BACKLIGHT OFF"}
              </span>
            </div>

            <div
              className={`rounded-lg border-2 px-3 py-3 font-mono-code transition-colors ${
                lcdLit
                  ? "border-[#14532d] bg-gradient-to-b from-[#9be15d] to-[#74c645] text-[#052e16]"
                  : "border-gray-600 bg-[#2b362f] text-[#6d7f74]"
              }`}
            >
              <div className="overflow-x-auto">
                <div className="grid min-w-[240px] grid-cols-16 gap-0.5 text-center text-[13.5px] font-bold sm:text-[15px]">
                  {line1.split("").map((ch, idx) => (
                    <span
                      key={`r1-${idx}`}
                      className={`rounded-[2px] py-0.5 ${
                        lcdLit ? "bg-black/[0.06]" : "bg-black/20"
                      }`}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
                </div>
                <div className="mt-1 grid min-w-[240px] grid-cols-16 gap-0.5 text-center text-[13.5px] font-bold sm:text-[15px]">
                  {line2.split("").map((ch, idx) => (
                    <span
                      key={`r2-${idx}`}
                      className={`rounded-[2px] py-0.5 ${
                        lcdLit ? "bg-black/[0.06]" : "bg-black/20"
                      }`}
                    >
                      {ch === " " ? "\u00A0" : ch}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Custom LCD Controls */}
        <section className="ui-card flex flex-col justify-between rounded-xl p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[13.5px] font-semibold text-gray-900">
                Custom LCD Control
              </h3>
              <button
                type="button"
                onClick={onToggleLcdBacklight}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                  lcd.backlight
                    ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                    : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
                }`}
              >
                Backlight: {lcd.backlight ? "ON" : "OFF"}
              </button>
            </div>
            <p className="mt-0.5 text-[11.5px] text-gray-500">
              Send custom 16-character lines directly to the 16×2 LCD
            </p>

            <div className="mt-3 space-y-2">
              <input
                type="text"
                maxLength={16}
                value={draftLine1}
                onChange={(e) => setDraftLine1(e.target.value)}
                placeholder="Line 1 (max 16 chars)"
                className="font-mono-code w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12.5px] text-gray-900 outline-none focus:border-gray-400"
              />
              <input
                type="text"
                maxLength={16}
                value={draftLine2}
                onChange={(e) => setDraftLine2(e.target.value)}
                placeholder="Line 2 (max 16 chars)"
                className="font-mono-code w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12.5px] text-gray-900 outline-none focus:border-gray-400"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSendLcdText(draftLine1, draftLine2)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gray-900 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-gray-800 cursor-pointer"
            >
              <Send size={12} />
              Send to LCD
            </button>
            {lcd.customMode && (
              <button
                type="button"
                onClick={onResetLcdAuto}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                <RotateCcw size={12} />
                Auto Display
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
