"use client";

import { useRouter } from "next/navigation";
import {
  Award,
  Bookmark,
  Check,
  Compass,
  Flame,
  LogOut,
  Moon,
  Sparkles,
  Sun,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useTheme } from "./ThemeProvider";
import type { UserStats } from "@/types/database";

export type StudioTab = "discover" | "saved" | "archive";

interface SidebarProps {
  activeTab: StudioTab;
  onSelectTab: (tab: StudioTab) => void;
  hasActiveTopic: boolean;
  userEmail: string | null;
  stats: UserStats;
}

const WEEK_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

export function Sidebar({
  activeTab,
  onSelectTab,
  hasActiveTopic,
  userEmail,
  stats,
}: SidebarProps) {
  const router = useRouter();
  const { theme, toggleTheme, mounted } = useTheme();

  const initials = userEmail ? userEmail.slice(0, 2).toUpperCase() : "CU";
  const displayName = userEmail ? userEmail.split("@")[0] : "Learner";

  const handleSignOut = async () => {
    try {
      sessionStorage.removeItem("curio-last-rolled-v2");
    } catch {
      // Ignore storage errors
    }
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  const navItems: Array<{
    id: StudioTab;
    label: string;
    icon: typeof Compass;
    badge?: number | string;
    dot?: boolean;
  }> = [
    {
      id: "discover",
      label: hasActiveTopic ? "Study Studio" : "Discover",
      icon: Compass,
      dot: hasActiveTopic,
    },
    {
      id: "saved",
      label: "Saved Queue",
      icon: Bookmark,
      badge: stats.savedCount,
    },
    {
      id: "archive",
      label: "Mastery Archive",
      icon: Award,
      badge: stats.topicsMastered,
      dot: stats.memoryDueCount > 0,
    },
  ];

  return (
    <>
      {/* Desktop Persistent Left Sidebar (232px) */}
      <aside className="hidden lg:flex flex-col justify-between h-screen w-[236px] shrink-0 sticky top-0 p-4 border-r border-[var(--border-hairline)] bg-[var(--bg-card)] z-30">
        <div className="flex flex-col gap-6">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => onSelectTab("discover")}
            className="flex items-center gap-2.5 px-2 pt-1 text-left cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4" strokeWidth={2.2} />
            </div>
            <div>
              <span className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] block leading-none">
                Curio
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                Learning Studio
              </span>
            </div>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all duration-150 cursor-pointer active:scale-[0.98] ${
                    isActive
                      ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] border border-[var(--accent-primary)]/25"
                      : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={isActive ? 2.2 : 1.8} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {item.dot && (
                      <span
                        className="w-2 h-2 rounded-full bg-[var(--accent-amber)]"
                        title={
                          item.id === "archive"
                            ? "Memory check due"
                            : "Active study topic"
                        }
                      />
                    )}
                    {typeof item.badge === "number" && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          isActive
                            ? "bg-[var(--accent-primary)] text-white"
                            : "bg-[var(--bg-muted)] text-[var(--ink-secondary)]"
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Compact Daily Streak Bento Card */}
          <div className="p-3.5 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-primary)]">
                <Flame className="w-4 h-4 text-[var(--accent-amber)] fill-current" />
                {stats.currentStreak} Day Streak
              </span>
              <span className="text-[11px] font-semibold text-[var(--accent-amber-text)]">
                Best: {stats.bestStreak}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {WEEK_LABELS.map((day, i) => {
                const active = stats.weekDaysActive[i];
                return (
                  <div key={i} className="flex flex-col items-center gap-1">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                        active
                          ? "bg-[var(--accent-amber)] text-white"
                          : "bg-[var(--bg-card)] border border-[var(--border-hairline)]"
                      }`}
                    >
                      {active && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span className="text-[10px] font-semibold text-[var(--ink-muted)]">
                      {day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer: Theme Toggle + Synced Profile */}
        <div className="flex flex-col gap-2 pt-3 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {mounted && theme === "dark" ? (
                <Sun className="w-4 h-4 text-[var(--accent-amber)]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
              <span>{mounted && theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
            </span>
            <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--bg-muted)] text-[var(--ink-muted)]">
              {mounted && theme === "dark" ? "Dark" : "Light"}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] flex items-center justify-center text-[11px] font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                  {displayName}
                </p>
                <p className="text-[10.5px] text-[var(--ink-muted)] flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-success)] inline-block" />
                  Cloud Synced
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-soft)] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile / Tablet Compact Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-[var(--bg-card)]/95 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 py-3">
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[var(--accent-primary)] text-white flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span className="text-[18px] font-bold tracking-tight">Curio</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)] text-[11px] font-bold">
              <Flame className="w-3.5 h-3.5 fill-current" />
              {stats.currentStreak}d
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              {mounted && theme === "dark" ? (
                <Sun className="w-4 h-4 text-[var(--accent-amber)]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="p-2 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--accent-error)] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <nav className="grid grid-cols-3 gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                    : "text-[var(--ink-secondary)] bg-[var(--bg-subtle)]"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>
    </>
  );
}
