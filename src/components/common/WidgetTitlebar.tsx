import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RefreshCw,
  Settings,
} from "lucide-react";
import { GithubSyncStatusPayload } from "../../types/planner";
import { getGithubStatusDotClass } from "../../../shared/plannerCore";
import { PlannerProfile } from "../../../shared/profiles";

const IS_MAC =
  typeof navigator !== "undefined" &&
  /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);

interface WidgetTitlebarProps {
  title?: string;
  isSyncing?: boolean;
  onManualSync?: () => void;
  isCollapsed: boolean;
  onToggleCollapse: (nextCollapsed: boolean) => void;
  isCalendarOpen?: boolean;
  onToggleCalendar?: () => void;
  isNotesOpen?: boolean;
  onToggleNotes?: () => void;
  onOpenSettings?: () => void;
  githubSyncStatus?: GithubSyncStatusPayload;
  profiles?: PlannerProfile[];
  activeProfileId?: string;
  onSwitchProfile?: (profileId: string) => void;
  leftSplitPct?: number;
}

export const WidgetTitlebar: React.FC<WidgetTitlebarProps> = ({
  title = "WEEKLY PLANNER",
  isSyncing = false,
  onManualSync,
  isCollapsed,
  onToggleCollapse,
  isCalendarOpen = false,
  onToggleCalendar,
  isNotesOpen = false,
  onToggleNotes,
  onOpenSettings,
  githubSyncStatus,
  profiles = [],
  activeProfileId,
  onSwitchProfile,
  leftSplitPct = 50,
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isProfileMenuOpen) return;
    const handleDocClick = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", handleDocClick);
    return () => window.removeEventListener("mousedown", handleDocClick);
  }, [isProfileMenuOpen]);

  const activeProfile =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0];

  const handleProfileClick = () => {
    if (!onSwitchProfile || profiles.length < 2) return;
    if (profiles.length === 2) {
      const other = profiles.find((p) => p.id !== activeProfile?.id);
      if (other) {
        onSwitchProfile(other.id);
      }
      return;
    }
    setIsProfileMenuOpen((v) => !v);
  };
  const handleToggleCollapse = () => {
    onToggleCollapse(!isCollapsed);
  };

  const formatGithubTooltip = (st: GithubSyncStatusPayload): string => {
    if (st.status === "syncing") return "Syncing to GitHub...";
    if (st.status === "error")
      return `GitHub sync error${st.message ? `: ${st.message}` : ""}`;
    if (st.status === "synced" && st.last_synced_at) {
      try {
        const d = new Date(st.last_synced_at);
        if (!Number.isNaN(d.getTime())) {
          return `GitHub synced at ${d.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}`;
        }
      } catch {
        // Fallback
      }
      return "GitHub synced";
    }
    return "GitHub backup active";
  };

  const getDotColorClass = getGithubStatusDotClass;

  return (
    <div
      data-tauri-drag-region
      className="h-6 flex items-center bg-transparent text-hobo-muted select-none shrink-0"
    >
      {/* Fixed 340px Left Calendar Titlebar Slot (clipped by SetWindowRgn on Windows; omitted when closed on macOS) */}
      {(!IS_MAC || isCalendarOpen) && (
        <div
          data-tauri-drag-region
          className="w-[340px] shrink-0 h-full px-3.5 flex items-center cursor-move"
        >
          {isCalendarOpen && (
            <span
              data-tauri-drag-region
              className="text-[10px] leading-none tracking-[0.16em] uppercase text-hobo-muted/80"
            >
              CALENDAR
            </span>
          )}
        </div>
      )}

      {/* Center Weekly Planner Titlebar Header */}
      <div
        data-tauri-drag-region
        style={{
          gridTemplateColumns: `${leftSplitPct}% ${100 - leftSplitPct}%`,
        }}
        className="flex-1 min-w-[620px] h-full grid items-center cursor-move"
      >
        <div
          data-tauri-drag-region
          className="px-2.5 flex items-center gap-1.5 min-w-0"
        >
          {onToggleCalendar && (
            <button
              type="button"
              onClick={onToggleCalendar}
              className="inline-flex items-center justify-center p-0.5 -translate-y-[0.5px] text-hobo-red hover:opacity-75 transition-opacity bg-transparent border-0 outline-none cursor-pointer"
            >
              {isCalendarOpen ? (
                <ChevronRight className="w-3.5 h-3.5 stroke-[1.75]" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5 stroke-[1.75]" />
              )}
            </button>
          )}
          <span
            data-tauri-drag-region
            className="text-[10px] leading-none tracking-[0.16em] uppercase text-hobo-muted/80"
          >
            {title}
          </span>
        </div>

        {/* Tasks Page Header Slot: Profile Switcher aligned left above date text + GitHub/Settings icons right */}
        <div
          data-tauri-drag-region
          className="pl-[16px] pr-2.5 flex items-center justify-between min-w-0"
        >
          <div className="flex items-center min-w-0">
            {profiles.length >= 2 && activeProfile && onSwitchProfile && (
              <div ref={profileMenuRef} className="relative flex items-center">
                <button
                  type="button"
                  onClick={handleProfileClick}
                  className="inline-flex items-center gap-0.5 text-[10px] leading-none tracking-[0.16em] uppercase text-hobo-muted/80 hover:text-hobo-red transition-colors bg-transparent border-0 p-0 cursor-pointer"
                >
                  <span>{activeProfile.name}</span>
                  {profiles.length >= 3 && (
                    <ChevronDown className="w-2.5 h-2.5 stroke-[1.75]" />
                  )}
                </button>

                {isProfileMenuOpen && profiles.length >= 3 && (
                  <div className="absolute left-0 top-full mt-1.5 min-w-[130px] bg-hobo-paperSolid border border-hobo-lineDark shadow-md py-1 z-50">
                    {profiles.map((p) => {
                      const isCurrent = p.id === activeProfile.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setIsProfileMenuOpen(false);
                            if (!isCurrent) onSwitchProfile(p.id);
                          }}
                          className={`w-full px-2.5 py-1 text-left text-[10px] tracking-[0.06em] uppercase transition-colors bg-transparent border-0 ${
                            isCurrent
                              ? "text-hobo-red font-normal"
                              : "text-hobo-ink hover:bg-hobo-redSoft"
                          }`}
                        >
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {githubSyncStatus && githubSyncStatus.status !== "disabled" && (
            <div className="group/ghstatus relative flex items-center justify-center">
              <span
                className={`w-2 h-2 rounded-full block ${getDotColorClass(
                  githubSyncStatus.status
                )}`}
              />
              <span className="pointer-events-none opacity-0 group-hover/ghstatus:opacity-100 transition-opacity absolute right-full mr-2 top-1/2 -translate-y-1/2 whitespace-nowrap text-[10px] text-hobo-red font-normal z-40">
                {formatGithubTooltip(githubSyncStatus)}
              </span>
            </div>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center justify-center p-0.5 text-hobo-muted hover:text-hobo-red transition-colors bg-transparent border-0 outline-none"
            >
              <Settings className="w-3 h-3 stroke-[1.5]" />
            </button>
          )}

          {onManualSync && (
            <button
              type="button"
              onClick={onManualSync}
              disabled={isSyncing}
              className="inline-flex items-center justify-center p-0.5 text-hobo-muted hover:text-hobo-red transition-colors bg-transparent border-0 outline-none"
            >
              <RefreshCw
                className={`w-3 h-3 stroke-[1.5] ${
                  isSyncing ? "animate-spin text-hobo-red" : ""
                }`}
              />
            </button>
          )}

          <button
            type="button"
            onClick={handleToggleCollapse}
            className="inline-flex items-center justify-center p-0.5 text-hobo-muted hover:text-hobo-ink transition-colors bg-transparent border-0 outline-none"
          >
            {isCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5 stroke-[1.5]" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5 stroke-[1.5]" />
            )}
          </button>

            {onToggleNotes && (
              <button
                type="button"
                onClick={onToggleNotes}
                className="inline-flex items-center justify-center p-0.5 -translate-y-[0.5px] text-hobo-red hover:opacity-75 transition-opacity bg-transparent border-0 outline-none cursor-pointer"
              >
                {isNotesOpen ? (
                  <ChevronLeft className="w-3.5 h-3.5 stroke-[1.75]" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 stroke-[1.75]" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Fixed 340px Right Notes Titlebar Slot (clipped by SetWindowRgn on Windows; omitted when closed on macOS) */}
      {(!IS_MAC || isNotesOpen) && (
        <div
          data-tauri-drag-region
          className="w-[340px] shrink-0 h-full px-3.5 flex items-center cursor-move"
        />
      )}
    </div>
  );
};
