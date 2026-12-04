"use client";

import { History, Trash2 } from "lucide-react";
import {
  formatRelativeTime,
  formatShortTime,
  type ActivityEvent,
} from "@/types/room";

type ActivityLogViewProps = {
  events: ActivityEvent[];
  nowMs: number;
  onClearLog: () => void;
};

const TONE_BADGE: Record<ActivityEvent["tone"], string> = {
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  slate: "bg-gray-100 text-gray-700 border-gray-200",
  blue: "bg-blue-50 text-blue-700 border-blue-200",
  rose: "bg-rose-50 text-rose-700 border-rose-200",
};

const CATEGORY_LABEL: Record<ActivityEvent["category"], string> = {
  occupancy: "Occupancy",
  light: "Light",
  mode: "Mode",
  system: "System",
};

export function ActivityLogView({
  events,
  nowMs,
  onClearLog,
}: ActivityLogViewProps) {
  return (
    <section className="ui-card overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <History size={15} className="text-gray-500" />
          <h3 className="text-[13.5px] font-semibold text-gray-900">
            Session Activity Log
          </h3>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 tabular-nums">
            {events.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearLog}
          disabled={events.length === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[12px] font-medium text-gray-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Trash2 size={13} />
          Clear Log
        </button>
      </div>

      {events.length === 0 ? (
        <div className="px-4 py-10 text-center text-[12.5px] text-gray-500">
          No events recorded yet. State changes will appear here automatically.
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {events.map((ev) => (
            <li
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-[12.5px] hover:bg-gray-50/70"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="font-mono-code shrink-0 text-[11.5px] text-gray-500">
                  {formatShortTime(ev.timestamp)}
                </span>
                <span
                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[10.5px] font-semibold ${TONE_BADGE[ev.tone]}`}
                >
                  {CATEGORY_LABEL[ev.category]}
                </span>
                <span className="truncate text-gray-800">{ev.message}</span>
              </div>

              <span className="shrink-0 text-[11px] tabular-nums text-gray-400">
                {formatRelativeTime(ev.timestamp, nowMs)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
