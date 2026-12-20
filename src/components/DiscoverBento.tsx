"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  RefreshCw,
  Shuffle,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  CATEGORY_OPTIONS,
  getCategoryColorClasses,
} from "@/lib/categories";
import type { RolledCandidate, UserStats } from "@/types/database";
import { TransitionScreen } from "./TransitionScreen";
import { TopicArtworkBanner } from "./TopicArtworkBanner";

interface DiscoverBentoProps {
  stats: UserStats;
  selectedCategory: string;
  candidate: RolledCandidate | null;
  rolling: boolean;
  rollError: string | null;
  onSelectCategory: (categoryId: string) => void;
  onRollAgain: () => void;
  onTopicAccepted: () => Promise<void>;
  onTopicSaved: () => Promise<void>;
  onJumpToArchive: () => void;
}

export function DiscoverBento({
  stats,
  selectedCategory,
  candidate,
  rolling,
  rollError,
  onSelectCategory,
  onRollAgain,
  onTopicAccepted,
  onTopicSaved,
  onJumpToArchive,
}: DiscoverBentoProps) {
  const [accepting, setAccepting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedCategoryMeta =
    CATEGORY_OPTIONS.find((c) => c.id === selectedCategory) ??
    CATEGORY_OPTIONS[0];

  const displayError = actionError || rollError;

  const handleSkip = () => {
    if (!candidate || rolling || accepting) return;
    setActionError(null);
    setSavedToast(null);
    const toSkip = candidate;
    void fetch("/api/topics/skip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: toSkip.title,
        wiki_page_id: toSkip.wiki_page_id,
        wiki_url: toSkip.wiki_url,
        category: toSkip.category,
        teaser: toSkip.teaser,
      }),
    });
    onRollAgain();
  };

  const handleSaveForLater = async () => {
    if (!candidate || rolling || accepting || saving) return;
    setSaving(true);
    setActionError(null);
    setSavedToast(null);
    try {
      const res = await fetch("/api/topics/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidate),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save topic.");
      }
      const savedTitle = candidate.title;
      await onTopicSaved();
      setSavedToast(`Saved "${savedTitle}" to your queue!`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not save topic."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAccept = async () => {
    if (!candidate || rolling || accepting) return;
    setAccepting(true);
    setActionError(null);
    try {
      const res = await fetch("/api/topics/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidate),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to build study studio.");
      }
      await onTopicAccepted();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Failed to accept topic."
      );
      setAccepting(false);
    }
  };

  // Full Stitch-designed kinetic transition screen while building the study studio
  if (accepting && candidate) {
    return (
      <TransitionScreen variant="building" topicTitle={candidate.title} />
    );
  }

  const maxDomainCount = Math.max(
    1,
    ...stats.domainProgress.map((d) => d.count)
  );

  return (
    <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-7 py-6 sm:py-8 space-y-6">
      {/* Header + Wrapping Category Explorer Ribbon */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] leading-tight text-[var(--ink-primary)]">
              What will you master today?
            </h1>
            <p className="text-[14.5px] text-[var(--ink-secondary)] mt-1">
              Roll completely at random across all of human knowledge, or lock onto a discipline below.
            </p>
          </div>
          {savedToast && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent-success-soft)] text-[var(--accent-success)] text-[13px] font-semibold">
              <BookmarkCheck className="w-4 h-4" />
              <span>{savedToast}</span>
            </div>
          )}
        </div>

        {/* Category Chips — wraps cleanly with zero cutoff */}
        <div
          role="tablist"
          aria-label="Learning categories"
          className="flex flex-wrap items-center gap-2"
        >
          {CATEGORY_OPTIONS.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const isRandom = cat.id === "random";
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                disabled={rolling && isSelected}
                onClick={() => {
                  setActionError(null);
                  setSavedToast(null);
                  onSelectCategory(cat.id);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[13px] font-semibold transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "bg-[var(--accent-primary)] text-white shadow-sm"
                    : "bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {isRandom && <Sparkles className="w-3.5 h-3.5" />}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Asymmetric Bento Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Hero Discovery Card (8 cols) */}
        <div className="xl:col-span-8">
          {rolling ? (
            <TransitionScreen
              variant="rolling"
              categoryLabel={selectedCategoryMeta.label}
              compact
            />
          ) : displayError && !candidate ? (
            <div className="bento-card rounded-2xl p-10 text-center space-y-4">
              <p className="text-[22px] font-bold text-[var(--ink-primary)]">
                Temporary connection hiccup
              </p>
              <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto">
                {displayError}
              </p>
              <button
                type="button"
                onClick={() => {
                  setActionError(null);
                  onRollAgain();
                }}
                className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Roll Again
              </button>
            </div>
          ) : candidate ? (
            <article className="bento-card bento-card-interactive rounded-2xl overflow-hidden">
              {/* Full-Bleed Editorial Artwork Banner (Photo OR Bespoke Discipline Cover) */}
              <TopicArtworkBanner
                title={candidate.title}
                category={candidate.category}
                imageUrl={candidate.image_url}
                className="h-[225px] sm:h-[265px]"
              >
                {/* Floating Badges over Banner */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white border border-white/15 text-[11.5px] font-semibold tracking-wide uppercase">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    {candidate.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md text-white/90 border border-white/15 text-[12px] font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    {candidate.study_time}
                  </span>
                </div>

                {/* Title anchored gracefully on banner bottom */}
                <div className="absolute bottom-4 left-6 right-6 z-10">
                  <h2 className="font-editorial text-[34px] sm:text-[42px] leading-[1.08] tracking-[-0.015em] text-white drop-shadow-sm">
                    {candidate.title}
                  </h2>
                </div>
              </TopicArtworkBanner>

              {/* Card Content */}
              <div className="p-6 sm:p-7 space-y-5">
                <p className="text-[15.5px] leading-[25px] text-[var(--ink-secondary)]">
                  {candidate.teaser}
                </p>

                {/* Concrete "What you'll learn" breakdown */}
                {candidate.learning_outcomes &&
                  candidate.learning_outcomes.length > 0 && (
                    <div className="rounded-xl p-4 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-2.5">
                      <p className="text-[11.5px] font-bold uppercase tracking-[0.06em] text-[var(--accent-primary-text)]">
                        What you&apos;ll learn
                      </p>
                      <ul className="space-y-2">
                        {candidate.learning_outcomes.map((item, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-[14px] leading-[20px] text-[var(--ink-primary)]"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Study Kit Preview Pills */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    "AI Study Roadmap",
                    "Verified Readings",
                    "Video Explainers",
                    "5 Warm-Up Flashcards",
                    "AI Tutor",
                    "10-Q Exam (80% pass)",
                  ].map((pill) => (
                    <span
                      key={pill}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[12px] font-semibold text-[var(--ink-secondary)]"
                    >
                      {pill}
                    </span>
                  ))}
                </div>

                {displayError && (
                  <div className="rounded-xl px-4 py-3 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[13px] font-medium">
                    {displayError}
                  </div>
                )}

                {/* 3 Tactile Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={accepting || saving}
                    onClick={handleAccept}
                    className="tactile-primary inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[14px] font-bold cursor-pointer"
                  >
                    <span>Start Studying</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={accepting || saving}
                    onClick={handleSaveForLater}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-[13.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-4 h-4 text-[var(--accent-amber)]" />
                    <span>{saving ? "Saving..." : "Save for Later"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={accepting || saving}
                    onClick={handleSkip}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-[13.5px] font-semibold transition-colors cursor-pointer ml-auto"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Roll Another</span>
                  </button>
                </div>
              </div>
            </article>
          ) : null}
        </div>

        {/* Right Bento Analytics Column (4 cols) */}
        <div className="xl:col-span-4 space-y-5">
          {/* Tile 1: High-Contrast Weekly Activity Heatmap */}
          <section className="bento-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[var(--accent-primary)]" />
                <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)]">
                  Learning Activity
                </h3>
              </div>
              <span className="text-[11.5px] font-semibold text-[var(--ink-muted)]">
                Last 8 weeks
              </span>
            </div>

            {/* Crisp, clearly visible 14x4 Heatmap Grid in both Light & Dark modes */}
            <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] space-y-2.5">
              <div className="grid grid-cols-14 gap-1.5">
                {stats.heatmap.map((day) => {
                  const intensity =
                    day.count === 0
                      ? "bg-[#e2e6f2] border border-[#cfd6e8] dark:bg-[#232b3f] dark:border-[#34405e]"
                      : day.count === 1
                        ? "bg-indigo-400 border border-indigo-500/40 dark:bg-indigo-500/80 dark:border-indigo-400/50"
                        : day.count === 2
                          ? "bg-indigo-600 border border-indigo-500 dark:bg-indigo-400 dark:border-indigo-300 shadow-[0_0_8px_rgba(99,102,241,0.45)]"
                          : "bg-emerald-500 border border-emerald-400 dark:bg-emerald-400 dark:border-emerald-300 shadow-[0_0_9px_rgba(16,185,129,0.5)]";
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count} learning ${
                        day.count === 1 ? "action" : "actions"
                      }`}
                      className={`aspect-square rounded-[4px] ${intensity} transition-colors`}
                    />
                  );
                })}
              </div>

              {/* Compact Legend */}
              <div className="flex items-center justify-end gap-1.5 text-[10.5px] font-semibold text-[var(--ink-muted)]">
                <span>Less</span>
                <span className="w-2.5 h-2.5 rounded-[3px] bg-[#e2e6f2] border border-[#cfd6e8] dark:bg-[#232b3f] dark:border-[#34405e]" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-indigo-400 dark:bg-indigo-500/80" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-indigo-600 dark:bg-indigo-400" />
                <span className="w-2.5 h-2.5 rounded-[3px] bg-emerald-500 dark:bg-emerald-400" />
                <span>More</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                <p className="text-[22px] font-extrabold text-[var(--ink-primary)] leading-none">
                  {stats.topicsMastered}
                </p>
                <p className="text-[11.5px] font-semibold text-[var(--ink-muted)] mt-1">
                  Topics Mastered
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]">
                <p className="text-[22px] font-extrabold text-[var(--accent-success)] leading-none">
                  {stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
                </p>
                <p className="text-[11.5px] font-semibold text-[var(--ink-muted)] mt-1">
                  Avg Mastery Score
                </p>
              </div>
            </div>
          </section>

          {/* Tile 2: Domain Mastery Breakdown */}
          <section className="bento-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)]">
                Domain Mastery
              </h3>
              {stats.topicsMastered > 0 && (
                <button
                  type="button"
                  onClick={onJumpToArchive}
                  className="text-[12px] font-semibold text-[var(--accent-primary-text)] hover:underline cursor-pointer"
                >
                  View all →
                </button>
              )}
            </div>

            {stats.domainProgress.length > 0 ? (
              <div className="space-y-3">
                {stats.domainProgress.map((d) => {
                  const pct = Math.max(
                    18,
                    Math.round((d.count / maxDomainCount) * 100)
                  );
                  const colors = getCategoryColorClasses(d.category);
                  return (
                    <div key={d.category} className="space-y-1.5">
                      <div className="flex items-center justify-between text-[12.5px]">
                        <span className="font-semibold text-[var(--ink-primary)] truncate">
                          {d.category}
                        </span>
                        <span className="text-[var(--ink-muted)] font-medium shrink-0">
                          {d.count} {d.count === 1 ? "topic" : "topics"} •{" "}
                          {d.avgScore}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${colors.bar} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[13px] leading-[20px] text-[var(--ink-secondary)]">
                Pass your first mastery exam (80%+) to start lighting up your knowledge map across disciplines.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
