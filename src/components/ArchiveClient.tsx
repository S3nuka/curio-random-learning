"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { getCategoryColorClasses } from "@/lib/categories";
import type { ArchiveTopicItem } from "@/lib/queries";
import type { UserStats } from "@/types/database";
import { MemoryCheckModal } from "./MemoryCheckModal";

interface ArchiveClientProps {
  topics: ArchiveTopicItem[];
  stats: UserStats;
  onGoToDiscover?: () => void;
  onMemoryCheckComplete?: () => Promise<void>;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export function ArchiveClient({
  topics,
  stats,
  onGoToDiscover,
  onMemoryCheckComplete,
}: ArchiveClientProps) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [checkingTopic, setCheckingTopic] = useState<ArchiveTopicItem | null>(
    null
  );

  const dueTopics = useMemo(
    () => topics.filter((t) => t.memory_due),
    [topics]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(topics.map((t) => t.category))).sort();
    return ["All", ...unique];
  }, [topics]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return topics.filter((topic) => {
      const matchesCategory =
        activeCategory === "All" || topic.category === activeCategory;
      const matchesQuery =
        !q ||
        topic.title.toLowerCase().includes(q) ||
        topic.category.toLowerCase().includes(q) ||
        topic.notes.toLowerCase().includes(q) ||
        topic.teaser.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [topics, query, activeCategory]);

  return (
    <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-7 py-6 sm:py-8 space-y-7 pb-20">
      {/* Header */}
      <section>
        <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] text-[var(--ink-primary)]">
          Mastery Archive
        </h1>
        <p className="text-[14.5px] text-[var(--ink-secondary)] mt-1">
          Every topic you have studied and passed at 80% or above — with spaced-repetition memory checks to keep knowledge sharp.
        </p>
      </section>

      {/* 4-Tile Bento Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bento-card rounded-2xl p-5">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
            Topics Mastered
          </p>
          <p className="text-[32px] font-extrabold leading-tight text-[var(--accent-primary-text)]">
            {stats.topicsMastered}
          </p>
        </div>
        <div className="bento-card rounded-2xl p-5">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
            Avg Mastery
          </p>
          <p className="text-[32px] font-extrabold leading-tight text-[var(--accent-success)]">
            {stats.avgScore !== null ? `${stats.avgScore}%` : "—"}
          </p>
        </div>
        <div className="bento-card rounded-2xl p-5">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
            Daily Streak
          </p>
          <p className="text-[32px] font-extrabold leading-tight text-[var(--accent-amber)] inline-flex items-center gap-1.5">
            {stats.currentStreak}d
            <Flame className="w-6 h-6 fill-current" />
          </p>
        </div>
        <div className="bento-card rounded-2xl p-5">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
            Memory Checks Due
          </p>
          <p className="text-[32px] font-extrabold leading-tight text-[var(--ink-primary)]">
            {dueTopics.length}
          </p>
        </div>
      </section>

      {/* Spaced-Repetition Banner (when 7+ day topics are due) */}
      {dueTopics.length > 0 && (
        <section className="rounded-2xl p-5 sm:p-6 bg-[var(--accent-amber-soft)] border border-[var(--accent-amber-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[var(--accent-amber)]" />
              <div>
                <h2 className="text-[16px] font-bold text-[var(--ink-primary)]">
                  Spaced Repetition — Memory Refreshers Due
                </h2>
                <p className="text-[13px] text-[var(--ink-secondary)]">
                  Take a quick 3-question check on older topics so you lock them into long-term memory.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dueTopics.slice(0, 4).map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-hairline)]"
              >
                <div className="min-w-0">
                  <p className="text-[14.5px] font-bold text-[var(--ink-primary)] truncate">
                    {t.title}
                  </p>
                  <p className="text-[12px] text-[var(--ink-muted)]">
                    Last reviewed {t.days_since_review} days ago • {t.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckingTopic(t)}
                  className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[12.5px] font-bold cursor-pointer"
                >
                  Quick 3-Q Check
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {topics.length === 0 ? (
        <div className="bento-card rounded-2xl py-16 px-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] flex items-center justify-center mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <h2 className="text-[20px] font-bold">
            Your Mastery Archive starts with your first 80%+ pass
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto">
            Roll a topic on Discover, study its roadmap &amp; sources, and pass the 10-question mastery exam to permanently record it here.
          </p>
          {onGoToDiscover ? (
            <button
              type="button"
              onClick={onGoToDiscover}
              className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Go to Discover
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href="/"
              className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold"
            >
              Go to Discover
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      ) : (
        <>
          {/* Filter Toolbar */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search mastered topics or notes..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categories.map((category) => {
                const isActive = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-1.5 rounded-xl text-[12.5px] font-bold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[var(--accent-primary)] text-white"
                        : "bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2-Column Bento Grid of Mastered Topics */}
          {filtered.length > 0 ? (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filtered.map((topic) => {
                const firstTry = topic.attempt_count === 1;
                const colors = getCategoryColorClasses(topic.category);
                return (
                  <article
                    key={topic.id}
                    className="bento-card bento-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
                  >
                    <div className="p-5 sm:p-6 flex gap-4">
                      {/* Cover Thumbnail */}
                      <div
                        className={`hidden sm:flex w-20 h-24 rounded-xl shrink-0 overflow-hidden bg-gradient-to-br ${colors.gradient} items-center justify-center`}
                      >
                        {topic.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={topic.image_url}
                            alt={topic.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Sparkles className="w-6 h-6 text-white/40" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-lg border text-[10.5px] font-bold uppercase tracking-wide ${colors.badge}`}
                          >
                            {topic.category}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              firstTry
                                ? "bg-[var(--accent-success-soft)] text-[var(--accent-success)]"
                                : "bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)]"
                            }`}
                          >
                            {topic.best_score ?? 80}% •{" "}
                            {firstTry
                              ? "1st Try"
                              : `${topic.attempt_count} Tries`}
                          </span>
                        </div>

                        <Link
                          href={`/archive/${topic.id}`}
                          className="block font-editorial text-[26px] leading-[1.15] text-[var(--ink-primary)] hover:text-[var(--accent-primary-text)] transition-colors"
                        >
                          {topic.title}
                        </Link>

                        <p className="text-[13.5px] leading-[20px] text-[var(--ink-secondary)] line-clamp-2">
                          {topic.notes?.trim() || topic.teaser}
                        </p>
                      </div>
                    </div>

                    <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 text-[12px]">
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            topic.memory_due
                              ? "text-[var(--accent-amber-text)]"
                              : "text-[var(--accent-success)]"
                          }`}
                        >
                          {topic.memory_due ? (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" />
                              Refresh Due
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Strong Memory
                            </>
                          )}
                        </span>
                        <span className="text-[var(--ink-muted)]">
                          {formatDate(topic.completed_at)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setCheckingTopic(topic)}
                          className="text-[12px] font-bold text-[var(--ink-secondary)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer"
                        >
                          3-Q Check
                        </button>
                        <Link
                          href={`/archive/${topic.id}`}
                          className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[var(--accent-primary-text)] hover:underline"
                        >
                          Review Notes
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className="bento-card rounded-2xl py-14 px-6 text-center">
              <BookOpen className="w-7 h-7 text-[var(--ink-muted)] mx-auto mb-2" />
              <p className="text-[18px] font-bold mb-1">
                No matching topics found
              </p>
              <p className="text-[14px] text-[var(--ink-secondary)]">
                Try adjusting your search or selecting another category.
              </p>
            </div>
          )}
        </>
      )}

      {checkingTopic && (
        <MemoryCheckModal
          topic={checkingTopic}
          onClose={() => setCheckingTopic(null)}
          onCompleted={async () => {
            if (onMemoryCheckComplete) {
              await onMemoryCheckComplete();
            }
          }}
        />
      )}
    </div>
  );
}
