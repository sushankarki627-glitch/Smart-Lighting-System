"use client";

import {
  Cpu,
  History,
  LayoutDashboard,
  Lightbulb,
  Settings,
  X,
} from "lucide-react";
import type { NavSection } from "@/types/room";

type SidebarProps = {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  online: boolean;
  lastUpdatedLabel: string;
  eventCount: number;
};

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "activity", label: "Activity", icon: History },
  { id: "hardware", label: "Accessories", icon: Cpu },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
  online,
  lastUpdatedLabel,
  eventCount,
}: SidebarProps) {
  const content = (
    <div className="flex h-full flex-col justify-between border-r border-black/[0.06] bg-[#fbfbfd] select-none">
      <div>
        {/* Apple-style Brand Header */}
        <div className="flex h-13 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-[#1d1d1f] text-white">
              <Lightbulb size={14} strokeWidth={2.1} />
            </div>
            <span className="text-[14px] font-semibold tracking-tight text-[#1d1d1f]">
              Smart Home
            </span>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[#86868b] hover:bg-black/5 hover:text-[#1d1d1f] lg:hidden cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="space-y-0.5 px-2.5 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#007aff]/10 text-[#007aff]"
                    : "text-[#515154] hover:bg-black/[0.04] hover:text-[#1d1d1f]"
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={active ? 2.1 : 1.75}
                  className={active ? "text-[#007aff]" : "text-[#86868b]"}
                />
                <span>{item.label}</span>
                {item.id === "activity" && eventCount > 0 && (
                  <span
                    className={`ml-auto rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                      active
                        ? "bg-[#007aff]/15 text-[#007aff]"
                        : "bg-black/[0.06] text-[#6e6e73]"
                    }`}
                  >
                    {eventCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sidebar Footer: Apple-style Status Pill */}
      <div className="p-3">
        <div
          className={`rounded-[14px] border px-3 py-2.5 ${
            online
              ? "border-[#34c759]/25 bg-[#34c759]/[0.08]"
              : "border-[#ff3b30]/20 bg-[#ff3b30]/[0.06]"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                online
                  ? "bg-[#34c759] animate-pulse-live"
                  : "bg-[#ff3b30]"
              }`}
            />
            <span
              className={`text-[12px] font-semibold ${
                online ? "text-[#248a3d]" : "text-[#d70015]"
              }`}
            >
              ESP8266 {online ? "Online" : "Offline"}
            </span>
          </div>
          <p className="mt-0.5 pl-4 text-[11px] tabular-nums text-[#86868b]">
            {lastUpdatedLabel}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-52 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/25 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-full w-56 max-w-[80vw]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
