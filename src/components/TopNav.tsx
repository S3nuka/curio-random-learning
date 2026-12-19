"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { createClient } from "@/lib/supabase/client";

interface TopNavProps {
  userEmail?: string | null;
  synced?: boolean;
}

export function TopNav({ userEmail, synced = true }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isDiscover = pathname === "/" || pathname.startsWith("/study");
  const isArchive = pathname.startsWith("/archive");

  const initials = userEmail
    ? userEmail.slice(0, 2).toUpperCase()
    : "CU";

  const handleSignOut = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[var(--bg-canvas)]/95 backdrop-blur-sm border-b border-[var(--border-hairline)]">
      <div className="flex justify-between items-center w-full max-w-6xl mx-auto px-5 sm:px-8 py-3.5">
        {/* Left: Brand + Primary Links */}
        <div className="flex items-center gap-7 sm:gap-10">
          <Link
            href="/"
            className="font-editorial text-[22px] font-medium tracking-[-0.01em] text-[var(--accent-primary-text)] hover:opacity-85 transition-opacity"
          >
            Curio
          </Link>
          <nav aria-label="Primary Navigation" className="flex items-center gap-6">
            <Link
              href="/"
              className={`text-[13px] font-semibold tracking-[0.02em] pb-1 transition-colors duration-200 ${
                isDiscover
                  ? "text-[var(--accent-primary-text)] border-b-2 border-[var(--accent-primary)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border-b-2 border-transparent"
              }`}
            >
              Discover
            </Link>
            <Link
              href="/archive"
              className={`text-[13px] font-semibold tracking-[0.02em] pb-1 transition-colors duration-200 ${
                isArchive
                  ? "text-[var(--accent-primary-text)] border-b-2 border-[var(--accent-primary)]"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border-b-2 border-transparent"
              }`}
            >
              Archive
            </Link>
          </nav>
        </div>

        {/* Right: Sync status, Theme Toggle, Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          {userEmail && (
            <div
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
              title="Progress is automatically synced to your cloud account across devices"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  synced ? "bg-[var(--accent-primary)]" : "bg-[var(--accent-amber)]"
                }`}
              />
              <span className="text-[11px] font-semibold tracking-[0.04em] text-[var(--ink-secondary)]">
                {synced ? "Synced" : "Syncing"}
              </span>
            </div>
          )}

          <ThemeToggle />

          {userEmail && (
            <div className="flex items-center gap-2">
              <div
                title={userEmail}
                className="w-8 h-8 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] border border-[var(--border-hairline)] flex items-center justify-center text-[11px] font-semibold tracking-wide select-none"
              >
                {initials}
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-soft)] transition-colors duration-200 cursor-pointer"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
