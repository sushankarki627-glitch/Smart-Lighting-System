"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onValue, ref, update } from "firebase/database";
import { Menu, Sparkles, Usb } from "lucide-react";
import { database, firebaseReady } from "@/lib/firebase";
import {
  isWebSerialSupported,
  requestEsp8266Port,
  type SerialPortLike,
} from "@/lib/webSerial";
import { Sidebar } from "@/components/Sidebar";
import { DashboardView } from "@/components/DashboardView";
import { ActivityLogView } from "@/components/ActivityLogView";
import { HardwareStatusView } from "@/components/HardwareStatusView";
import { SettingsView } from "@/components/SettingsView";
import { DemoFloatingBar } from "@/components/DemoFloatingBar";
import {
  computeAutoLight,
  formatRelativeTime,
  INITIAL_ROOM,
  isWithinSchedule,
  normalizeTimestampMs,
  type ActivityEvent,
  type LcdConfig,
  type Mode,
  type NavSection,
  type RoomData,
  type ScheduleConfig,
} from "@/types/room";

const PAGE_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: "Dashboard",
    subtitle: "Live room occupancy, smart lighting, and ambient brightness",
  },
  activity: {
    title: "Activity Log",
    subtitle: "Timestamped session history of entries, exits, and light events",
  },
  hardware: {
    title: "Hardware",
    subtitle: "Live ESP8266 component status and 16×2 LCD display mirror",
  },
  settings: {
    title: "Settings",
    subtitle: "Darkness threshold calibration, occupancy reset, and Demo Mode",
  },
};

export default function SmartLightingApp() {
  const [room, setRoom] = useState<RoomData>(INITIAL_ROOM);
  const [demoMode, setDemoMode] = useState(!firebaseReady);
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(0);
  const [events, setEvents] = useState<ActivityEvent[]>([]);

  // Grace timer, Energy tracker, Schedule, and Custom LCD state
  const [graceSeconds, setGraceSeconds] = useState<number>(10);
  const [graceRemainingSec, setGraceRemainingSec] = useState<number | null>(null);
  const [lightOnSeconds, setLightOnSeconds] = useState<number>(0);
  const [energySavedSeconds, setEnergySavedSeconds] = useState<number>(0);
  const [schedule, setSchedule] = useState<ScheduleConfig>({
    enabled: false,
    startHour: 8,
    endHour: 22,
  });
  const [lcd, setLcd] = useState<LcdConfig>({
    customMode: false,
    line1: "Smart Room",
    line2: "Ready",
    backlight: true,
  });

  const graceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Web Serial (USB) state
  const [usbConnected, setUsbConnected] = useState(false);
  const [lastUsbDataMs, setLastUsbDataMs] = useState<number>(0);
  const serialPortRef = useRef<SerialPortLike | null>(null);
  const serialReaderRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const serialWriterRef = useRef<WritableStreamDefaultWriter<Uint8Array> | null>(null);
  const prevUsbRoomRef = useRef<RoomData | null>(null);

  const prevFirebaseRoomRef = useRef<RoomData | null>(null);

  const pushEvent = useCallback(
    (
      message: string,
      category: ActivityEvent["category"],
      tone: ActivityEvent["tone"]
    ) => {
      setEvents((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          message,
          category,
          tone,
        },
        ...prev.slice(0, 99),
      ]);
    },
    []
  );

  useEffect(() => {
    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
      setRoom((curr) => {
        if (curr.lightState) {
          setLightOnSeconds((s) => s + 1);
        } else if (curr.mode === "auto") {
          setEnergySavedSeconds((s) => s + 1);
        }
        return curr;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Send a single-line serial command to the connected ESP8266
  const sendSerialCommand = useCallback(async (command: string) => {
    const writer = serialWriterRef.current;
    if (!writer) return;
    try {
      const encoded = new TextEncoder().encode(
        command.endsWith("\n") ? command : `${command}\n`
      );
      await writer.write(encoded);
    } catch (err) {
      pushEvent(
        `USB write error: ${err instanceof Error ? err.message : "Failed to send command"}`,
        "system",
        "rose"
      );
    }
  }, [pushEvent]);

  const disconnectUsb = useCallback(async () => {
    try {
      if (serialReaderRef.current) {
        await serialReaderRef.current.cancel();
        serialReaderRef.current.releaseLock();
        serialReaderRef.current = null;
      }
      if (serialWriterRef.current) {
        serialWriterRef.current.releaseLock();
        serialWriterRef.current = null;
      }
      if (serialPortRef.current) {
        await serialPortRef.current.close();
        serialPortRef.current = null;
      }
    } catch {
      // Ignore close errors if cable was unplugged
    } finally {
      setUsbConnected(false);
      setLastUsbDataMs(0);
      prevUsbRoomRef.current = null;
    }
  }, []);

  const connectUsb = useCallback(async () => {
    if (!isWebSerialSupported()) {
      pushEvent(
        "Web Serial API is not supported in this browser (use Chrome or Edge)",
        "system",
        "rose"
      );
      return;
    }

    try {
      const port = await requestEsp8266Port();
      await port.open({ baudRate: 115200 });
      serialPortRef.current = port;
      if (port.writable) {
        serialWriterRef.current = port.writable.getWriter();
      }
      setUsbConnected(true);
      setDemoMode(false);
      const connectedAt = Date.now();
      setLastUsbDataMs(connectedAt);
      pushEvent("Connected to ESP8266 via USB (115200 baud)", "system", "blue");

      if (!port.readable) return;
      const reader = port.readable.getReader();
      serialReaderRef.current = reader;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (!value) continue;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line) continue;

          const rxNow = Date.now();
          setLastUsbDataMs(rxNow);

          // 1. Support plain-text output from the user's Arduino sketch
          if (line === "Object near -> ON" || line.includes("Object near")) {
            setRoom((current) => ({
              ...current,
              occupancyCount: Math.max(1, current.occupancyCount),
              lightState: true,
              lastUpdated: rxNow,
            }));
            pushEvent("Object near — Room Occupied, Light ON", "occupancy", "emerald");
            continue;
          }

          if (line === "Object removed -> OFF" || line.includes("Object removed")) {
            setRoom((current) => ({
              ...current,
              occupancyCount: 0,
              lightState: false,
              lastUpdated: rxNow,
            }));
            pushEvent("Object removed — Room Empty, Light OFF", "occupancy", "slate");
            continue;
          }

          // 2. Also support JSON lines
          if (!line.startsWith("{")) continue;

          try {
            const parsed = JSON.parse(line) as Partial<RoomData> & {
              roomStatus?: string;
            };

            setRoom((current) => {
              const next: RoomData = {
                occupancyCount: Math.max(
                  0,
                  Number(parsed.occupancyCount ?? current.occupancyCount)
                ),
                brightness: Math.max(
                  0,
                  Math.min(1023, Number(parsed.brightness ?? current.brightness))
                ),
                brightnessThreshold: Math.max(
                  0,
                  Math.min(
                    1023,
                    Number(parsed.brightnessThreshold ?? current.brightnessThreshold)
                  )
                ),
                lightState: Boolean(parsed.lightState ?? current.lightState),
                mode: parsed.mode === "manual" ? "manual" : "auto",
                manualLightCommand:
                  parsed.mode === "manual"
                    ? Boolean(parsed.lightState ?? current.manualLightCommand)
                    : current.manualLightCommand,
                lastUpdated: rxNow,
                temperature:
                  parsed.temperature !== undefined
                    ? Number(parsed.temperature)
                    : current.temperature,
                humidity:
                  parsed.humidity !== undefined
                    ? Number(parsed.humidity)
                    : current.humidity,
              };

              const prev = prevUsbRoomRef.current;
              if (prev) {
                const roomLabel =
                  next.occupancyCount > 0 ? "Room Occupied" : "Room Empty";
                const lightLabel = next.lightState ? "Light ON" : "Light OFF";

                if (next.occupancyCount > prev.occupancyCount) {
                  pushEvent(
                    `Object entered — ${roomLabel}, ${lightLabel}`,
                    "occupancy",
                    "emerald"
                  );
                } else if (next.occupancyCount < prev.occupancyCount) {
                  pushEvent(
                    `Object exited — ${roomLabel}, ${lightLabel}`,
                    "occupancy",
                    "slate"
                  );
                } else if (next.lightState !== prev.lightState) {
                  pushEvent(
                    `Light turned ${next.lightState ? "ON" : "OFF"} — ${roomLabel}`,
                    "light",
                    next.lightState ? "amber" : "slate"
                  );
                }
              }

              prevUsbRoomRef.current = next;
              return next;
            });
          } catch {
            // Ignore partial or non-JSON serial lines
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name !== "NotFoundError") {
        pushEvent(`USB connection error: ${err.message}`, "system", "rose");
      }
      await disconnectUsb();
    }
  }, [disconnectUsb, pushEvent]);

  // Real-time Firebase Realtime Database listener on /room
  useEffect(() => {
    if (!firebaseReady || !database || demoMode || usbConnected) return;

    const roomRef = ref(database, "room");
    const unsubscribe = onValue(
      roomRef,
      (snapshot) => {
        if (!snapshot.exists()) return;
        const val = snapshot.val() as Partial<RoomData>;

        setRoom((current) => {
          const next: RoomData = {
            occupancyCount: Math.max(
              0,
              Number(val.occupancyCount ?? current.occupancyCount)
            ),
            brightness: Math.max(
              0,
              Math.min(1023, Number(val.brightness ?? current.brightness))
            ),
            brightnessThreshold: Math.max(
              0,
              Math.min(
                1023,
                Number(val.brightnessThreshold ?? current.brightnessThreshold)
              )
            ),
            lightState: Boolean(val.lightState ?? current.lightState),
            mode: val.mode === "manual" ? "manual" : "auto",
            manualLightCommand: Boolean(
              val.manualLightCommand ?? current.manualLightCommand
            ),
            lastUpdated: Number(val.lastUpdated ?? current.lastUpdated),
            temperature:
              val.temperature !== undefined
                ? Number(val.temperature)
                : current.temperature,
            humidity:
              val.humidity !== undefined
                ? Number(val.humidity)
                : current.humidity,
          };

          const prev = prevFirebaseRoomRef.current;
          if (prev) {
            const roomLabel =
              next.occupancyCount > 0 ? "Room Occupied" : "Room Empty";
            const lightLabel = next.lightState ? "Light ON" : "Light OFF";

            if (next.occupancyCount > prev.occupancyCount) {
              pushEvent(
                `Person entered (Count: ${next.occupancyCount}) → ${roomLabel}, ${lightLabel}`,
                "occupancy",
                "emerald"
              );
            } else if (next.occupancyCount < prev.occupancyCount) {
              pushEvent(
                `Person exited (Count: ${next.occupancyCount}) → ${roomLabel}, ${lightLabel}`,
                "occupancy",
                "slate"
              );
            } else if (next.lightState !== prev.lightState) {
              pushEvent(
                `Light turned ${next.lightState ? "ON" : "OFF"} (${
                  next.mode === "manual" ? "Manual Override" : roomLabel
                })`,
                "light",
                next.lightState ? "amber" : "slate"
              );
            }

            if (next.mode !== prev.mode) {
              pushEvent(
                `Mode switched to ${next.mode === "auto" ? "Auto" : "Manual"}`,
                "mode",
                "blue"
              );
            }
          }

          prevFirebaseRoomRef.current = next;
          return next;
        });
      },
      (err) => {
        pushEvent(
          `Firebase listener error: ${err.message}`,
          "system",
          "rose"
        );
      }
    );

    return () => unsubscribe();
  }, [demoMode, usbConnected, pushEvent]);

  const writeRoom = useCallback(
    async (
      changes: Partial<RoomData>,
      buildMessage?: (nextRoom: RoomData) => {
        message: string;
        category: ActivityEvent["category"];
        tone: ActivityEvent["tone"];
      } | null
    ) => {
      const merged: RoomData = { ...room, ...changes };
      merged.occupancyCount = Math.max(0, merged.occupancyCount);
      merged.brightness = Math.max(0, Math.min(1023, merged.brightness));
      merged.brightnessThreshold = Math.max(
        0,
        Math.min(1023, merged.brightnessThreshold)
      );

      let nextLightState = merged.lightState;
      if (merged.mode === "auto") {
        nextLightState = computeAutoLight(
          merged.occupancyCount,
          merged.brightness,
          merged.brightnessThreshold
        );
      } else if ("manualLightCommand" in changes || "mode" in changes) {
        nextLightState = merged.manualLightCommand;
      }

      const tsNow = Date.now();
      const nextRoom: RoomData = {
        ...merged,
        lightState: nextLightState,
        lastUpdated: tsNow,
      };

      setRoom(nextRoom);

      if (buildMessage) {
        const ev = buildMessage(nextRoom);
        if (ev) pushEvent(ev.message, ev.category, ev.tone);
      }

      if (database && !demoMode) {
        try {
          await update(ref(database, "room"), {
            ...changes,
            occupancyCount: nextRoom.occupancyCount,
            lightState: nextRoom.lightState,
            lastUpdated: tsNow,
          });
        } catch (err) {
          pushEvent(
            `Firebase write error: ${
              err instanceof Error ? err.message : "Could not update /room"
            }`,
            "system",
            "rose"
          );
        }
      }
    },
    [room, demoMode, pushEvent]
  );

  const lastUpdatedMs = normalizeTimestampMs(room.lastUpdated);
  const online = usbConnected
    ? true
    : demoMode ||
      (nowMs > 0 && lastUpdatedMs > 0 && nowMs - lastUpdatedMs < 15_000);
  const isDark = room.brightness < room.brightnessThreshold;
  const lastUpdatedLabel = usbConnected
    ? formatRelativeTime(lastUsbDataMs, nowMs)
    : demoMode
    ? "Demo live"
    : formatRelativeTime(lastUpdatedMs, nowMs);

  const handleEnter = () => {
    const nextCount = room.occupancyCount + 1;
    void writeRoom({ occupancyCount: nextCount }, (next) => ({
      message: `Person entered (Count: ${next.occupancyCount}) → ${
        next.occupancyCount > 0 ? "Room Occupied" : "Room Empty"
      }, ${next.lightState ? "Light ON" : "Light OFF"}`,
      category: "occupancy",
      tone: "emerald",
    }));
  };

  const handleExit = () => {
    const nextCount = Math.max(0, room.occupancyCount - 1);
    void writeRoom({ occupancyCount: nextCount }, (next) => ({
      message: `Person exited (Count: ${next.occupancyCount}) → ${
        next.occupancyCount > 0 ? "Room Occupied" : "Room Empty"
      }, ${next.lightState ? "Light ON" : "Light OFF"}`,
      category: "occupancy",
      tone: "slate",
    }));
  };

  const handleResetCount = () => {
    if (usbConnected) {
      void sendSerialCommand("RESET");
    }
    void writeRoom({ occupancyCount: 0 }, (next) => ({
      message: `Occupancy count reset to 0 → Room Empty, ${
        next.lightState ? "Light ON" : "Light OFF"
      }`,
      category: "occupancy",
      tone: "blue",
    }));
  };

  const handleToggleDarkBright = () => {
    const nextBrightness = isDark ? 780 : 240;
    void writeRoom({ brightness: nextBrightness }, (next) => {
      const darkNow = next.brightness < next.brightnessThreshold;
      return {
        message: `Brightness changed to ${darkNow ? "DARK" : "BRIGHT"} (LDR: ${
          next.brightness
        }) → ${next.lightState ? "Light ON" : "Light OFF"}`,
        category: "light",
        tone: next.lightState ? "amber" : "slate",
      };
    });
  };

  const handleModeChange = (mode: Mode) => {
    if (mode === room.mode) return;
    if (usbConnected) {
      void sendSerialCommand(mode === "auto" ? "MODE:AUTO" : "MODE:MANUAL");
    }
    void writeRoom({ mode }, (next) => ({
      message: `Mode switched to ${
        mode === "auto" ? "Auto" : "Manual"
      } → ${next.lightState ? "Light ON" : "Light OFF"}`,
      category: "mode",
      tone: "blue",
    }));
  };

  const handleManualLightToggle = () => {
    if (room.mode !== "manual") return;
    const nextCmd = !room.manualLightCommand;
    if (usbConnected) {
      void sendSerialCommand(nextCmd ? "LIGHT:ON" : "LIGHT:OFF");
    }
    void writeRoom({ manualLightCommand: nextCmd, lightState: nextCmd }, () => ({
      message: `Manual Override → Light turned ${nextCmd ? "ON" : "OFF"}`,
      category: "light",
      tone: nextCmd ? "amber" : "slate",
    }));
  };

  const handleThresholdChange = (value: number) => {
    if (usbConnected) {
      void sendSerialCommand(`THRESH:${value}`);
    }
    void writeRoom({ brightnessThreshold: value });
  };

  const handleGraceChange = (seconds: number) => {
    setGraceSeconds(seconds);
    if (usbConnected) {
      void sendSerialCommand(`GRACE:${seconds}`);
    }
  };

  const handleSendLcdText = (line1: string, line2: string) => {
    setLcd((prev) => ({ ...prev, customMode: true, line1, line2 }));
    if (usbConnected) {
      void sendSerialCommand(`LCD:1:${line1}`);
      void sendSerialCommand(`LCD:2:${line2}`);
    }
    pushEvent(`LCD updated: "${line1}" / "${line2}"`, "system", "blue");
  };

  const handleToggleLcdBacklight = () => {
    const nextBl = !lcd.backlight;
    setLcd((prev) => ({ ...prev, backlight: nextBl }));
    if (usbConnected) {
      void sendSerialCommand(nextBl ? "LCD:BL:ON" : "LCD:BL:OFF");
    }
    pushEvent(`LCD backlight turned ${nextBl ? "ON" : "OFF"}`, "system", "slate");
  };

  const handleResetLcdAuto = () => {
    setLcd((prev) => ({ ...prev, customMode: false }));
    if (usbConnected) {
      void sendSerialCommand("LCD:AUTO");
    }
    pushEvent("LCD returned to Auto display", "system", "blue");
  };

  // Auto-Off Grace Timer countdown when room becomes empty in Auto mode
  useEffect(() => {
    if (graceTimerRef.current) {
      clearInterval(graceTimerRef.current);
      graceTimerRef.current = null;
    }

    if (
      room.mode === "auto" &&
      room.occupancyCount === 0 &&
      room.lightState &&
      graceSeconds > 0
    ) {
      setGraceRemainingSec(graceSeconds);
      graceTimerRef.current = setInterval(() => {
        setGraceRemainingSec((prev) => {
          if (prev === null || prev <= 1) {
            if (graceTimerRef.current) clearInterval(graceTimerRef.current);
            setRoom((r) => ({ ...r, lightState: false }));
            if (usbConnected) void sendSerialCommand("LIGHT:OFF");
            pushEvent(
              `Grace timer (${graceSeconds}s) expired → Light OFF`,
              "light",
              "slate"
            );
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setGraceRemainingSec(null);
    }

    return () => {
      if (graceTimerRef.current) clearInterval(graceTimerRef.current);
    };
  }, [room.mode, room.occupancyCount, room.lightState, graceSeconds, usbConnected, sendSerialCommand, pushEvent]);

  const scheduleBlocked = !isWithinSchedule(schedule, nowMs);
  const energySavedKwh = (energySavedSeconds / 3600) * 0.012; // 12W LED bulb

  return (
    <div className="flex min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        online={online}
        lastUpdatedLabel={lastUpdatedLabel}
        eventCount={events.length}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Apple Frosted-Glass Top Bar */}
        <header className="sticky top-0 z-30 flex h-13 items-center justify-between gap-3 border-b border-black/[0.06] bg-white/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#515154] hover:text-[#1d1d1f] lg:hidden cursor-pointer"
            >
              <Menu size={16} />
            </button>
            <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#1d1d1f]">
              {PAGE_META[activeSection].title}
            </h1>
            <span className="hidden text-[#d2d2d7] md:inline">·</span>
            <p className="hidden truncate text-[12.5px] text-[#86868b] md:block">
              {PAGE_META[activeSection].subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                usbConnected ? void disconnectUsb() : void connectUsb()
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
                usbConnected
                  ? "bg-[#34c759]/12 text-[#248a3d] hover:bg-[#34c759]/20"
                  : "bg-[#1d1d1f] text-white hover:bg-[#333336]"
              }`}
            >
              <Usb size={12.5} />
              {usbConnected ? "Disconnect USB" : "Connect ESP8266"}
            </button>
            {demoMode && !usbConnected && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ff9500]/12 px-2.5 py-1 text-[11.5px] font-medium text-[#b25000]">
                <Sparkles size={11} />
                Demo
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                online
                  ? "bg-[#34c759]/12 text-[#248a3d]"
                  : "bg-[#ff3b30]/10 text-[#d70015]"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  online ? "bg-[#34c759] animate-pulse-live" : "bg-[#ff3b30]"
                }`}
              />
              {online ? "Online" : "Offline"}
            </span>
          </div>
        </header>

        {/* Full-Width Compact Workspace */}
        <main
          className={`w-full flex-1 px-4 py-4 sm:px-5 ${
            demoMode ? "pb-18" : "pb-6"
          }`}
        >
          {activeSection === "dashboard" && (
            <DashboardView
              room={room}
              events={events}
              graceRemainingSec={graceRemainingSec}
              scheduleBlocked={scheduleBlocked}
              lightOnSeconds={lightOnSeconds}
              energySavedKwh={energySavedKwh}
              onResetCount={handleResetCount}
              onModeChange={handleModeChange}
              onManualLightToggle={handleManualLightToggle}
              onViewAllActivity={() => setActiveSection("activity")}
            />
          )}

          {activeSection === "activity" && (
            <ActivityLogView
              events={events}
              nowMs={nowMs}
              onClearLog={() => setEvents([])}
            />
          )}

          {activeSection === "hardware" && (
            <HardwareStatusView
              room={room}
              online={online}
              lastUpdatedMs={lastUpdatedMs}
              nowMs={nowMs}
              demoMode={demoMode}
              lcd={lcd}
              onSendLcdText={handleSendLcdText}
              onToggleLcdBacklight={handleToggleLcdBacklight}
              onResetLcdAuto={handleResetLcdAuto}
            />
          )}

          {activeSection === "settings" && (
            <SettingsView
              room={room}
              demoMode={demoMode}
              firebaseReady={firebaseReady}
              graceSeconds={graceSeconds}
              schedule={schedule}
              onThresholdChange={handleThresholdChange}
              onResetCount={handleResetCount}
              onToggleDemoMode={() => setDemoMode((prev) => !prev)}
              onGraceChange={handleGraceChange}
              onScheduleChange={setSchedule}
            />
          )}
        </main>
      </div>

      {demoMode && (
        <DemoFloatingBar
          isDark={isDark}
          occupancyCount={room.occupancyCount}
          onEnter={handleEnter}
          onExit={handleExit}
          onToggleDarkBright={handleToggleDarkBright}
        />
      )}
    </div>
  );
}
