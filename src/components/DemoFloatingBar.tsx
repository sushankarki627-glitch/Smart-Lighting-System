"use client";

import { Moon, Sparkles, Sun, UserMinus, UserPlus } from "lucide-react";

type DemoFloatingBarProps = {
  isDark: boolean;
  occupancyCount: number;
  onEnter: () => void;
  onExit: () => void;
  onToggleDarkBright: () => void;
};

export function DemoFloatingBar({
  isDark,
  occupancyCount,
  onEnter,
  onExit,
  onToggleDarkBright,
}: DemoFloatingBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pointer-events-none lg:pl-52">
      <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white/95 px-3 py-1.5 shadow-[0_8px_24px_rgba(17,24,39,0.1)] backdrop-blur-md">
        <div className="flex items-center gap-1 pr-1 text-[11.5px] font-semibold text-gray-700">
          <Sparkles size={12.5} className="text-amber-500" />
          <span>Demo</span>
        </div>

        <span className="hidden h-3.5 w-px bg-gray-200 sm:inline-block" />

        <button
          type="button"
          onClick={onEnter}
          className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11.5px] font-medium text-gray-800 transition-colors hover:bg-gray-100 cursor-pointer"
        >
          <UserPlus size={12.5} className="text-emerald-600" />
          +1 Person Enter
        </button>

        <button
          type="button"
          onClick={onExit}
          disabled={occupancyCount === 0}
          className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11.5px] font-medium text-gray-800 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <UserMinus size={12.5} className="text-gray-500" />
          -1 Person Exit
        </button>

        <button
          type="button"
          onClick={onToggleDarkBright}
          className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-[11.5px] font-medium text-gray-800 transition-colors hover:bg-gray-100 cursor-pointer"
        >
          {isDark ? (
            <Sun size={12.5} className="text-amber-500" />
          ) : (
            <Moon size={12.5} className="text-indigo-500" />
          )}
          Toggle Dark/Bright
        </button>
      </div>
    </div>
  );
}
