import { CheckCircle2, Circle, KeyRound } from "lucide-react";
import { TopNav } from "./TopNav";

export function SetupNotice() {
  const hasSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim())
  );
  const hasGemini = Boolean(process.env.GEMINI_API_KEY);
  const hasYouTube = Boolean(process.env.YOUTUBE_API_KEY);

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav />
      <main className="flex-1 flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-[640px] editorial-card rounded-2xl p-8 sm:p-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)] text-[11px] font-semibold tracking-[0.04em] uppercase mb-5">
            <KeyRound className="w-3.5 h-3.5" />
            Final Setup Step
          </div>

          <h1 className="font-editorial text-[34px] leading-[42px] font-medium tracking-[-0.02em] mb-3">
            Connect your API keys
          </h1>
          <p className="text-[15px] leading-[24px] text-[var(--ink-secondary)] mb-7">
            Curio is ready to run. Add your keys to <code className="font-mono text-[13px] px-1.5 py-0.5 rounded bg-[var(--bg-subtle)]">.env.local</code> and restart the dev server to enable cloud syncing, source curation, and adaptive exams.
          </p>

          <div className="space-y-3 mb-7">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              {hasSupabase ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-[var(--ink-muted)] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-[14px] font-semibold">
                  1. Supabase (Required — Login &amp; Cross-Laptop Sync)
                </p>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then run <code>supabase/schema.sql</code> in Supabase SQL Editor.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              {hasGemini ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-[var(--ink-muted)] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-[14px] font-semibold">
                  2. Google Gemini API (Required — Sources &amp; Exams)
                </p>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Set <code>GEMINI_API_KEY</code> from Google AI Studio (free tier available).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
              {hasYouTube ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)] shrink-0 mt-0.5" />
              ) : (
                <Circle className="w-5 h-5 text-[var(--ink-muted)] shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-[14px] font-semibold">
                  3. YouTube Data API v3 (Optional — Video Thumbnails &amp; Durations)
                </p>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Optional <code>YOUTUBE_API_KEY</code>. If left blank, Curio uses Gemini Search Grounding for YouTube explainers.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
