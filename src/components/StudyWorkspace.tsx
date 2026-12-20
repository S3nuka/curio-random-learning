"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Clock,
  Edit3,
  GraduationCap,
  HelpCircle,
  History,
  Layers,
  Loader2,
  Map as MapIcon,
  Play,
  RefreshCw,
  X,
} from "lucide-react";
import { getCategoryColorClasses } from "@/lib/categories";
import type { ActiveTopicBundle } from "@/lib/queries";
import { TransitionScreen } from "./TransitionScreen";
import { StudyTutor } from "./StudyTutor";
import { FlashcardDeck } from "./FlashcardDeck";
import { TopicArtworkBanner } from "./TopicArtworkBanner";

type WorkspaceTab = "roadmap" | "sources" | "flashcards" | "notes";

interface StudyWorkspaceProps {
  bundle: ActiveTopicBundle;
  onTopicDropped: () => Promise<void>;
  onSourcesRefreshed?: () => Promise<void>;
}

export function StudyWorkspace({
  bundle,
  onTopicDropped,
  onSourcesRefreshed,
}: StudyWorkspaceProps) {
  const router = useRouter();
  const { topic, sources: initialSources, exams, missedConcepts } = bundle;
  const [sources, setSources] = useState(initialSources);
  const [refreshingSources, setRefreshingSources] = useState(false);

  const hasRoadmap = Boolean(topic.study_roadmap?.key_concepts?.length);
  const hasFlashcards = Boolean(topic.flashcards?.length);

  const [tab, setTab] = useState<WorkspaceTab>(
    hasRoadmap ? "roadmap" : "sources"
  );
  const [checkedConcepts, setCheckedConcepts] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState(topic.notes || "");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [confirmDrop, setConfirmDrop] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [startingExam, setStartingExam] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);

  const isFirstRender = useRef(true);

  const wikiSource = sources.find((s) => s.source_type === "wiki");
  const articleSources = sources.filter((s) => s.source_type === "article");
  const videoSources = sources.filter((s) => s.source_type === "video");

  const submittedExams = exams.filter((e) => e.status === "submitted");
  const latestSubmitted = submittedExams[0] ?? null;

  const catColors = getCategoryColorClasses(topic.category);

  // Sync notes across laptops with 700ms debounce
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    setSaveState("saving");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/topics/${topic.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ notes }),
        });
        if (!res.ok) throw new Error("Failed");
        setSaveState("saved");
      } catch {
        setSaveState("error");
      }
    }, 700);

    return () => clearTimeout(timer);
  }, [notes, topic.id]);

  const handleDropTopic = async () => {
    setDropping(true);
    try {
      const res = await fetch(`/api/topics/${topic.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "drop" }),
      });
      if (!res.ok) throw new Error("Could not drop topic");
      await onTopicDropped();
    } catch {
      setDropping(false);
      setConfirmDrop(false);
    }
  };

  const handleRefreshSources = async () => {
    setRefreshingSources(true);
    try {
      const res = await fetch(`/api/topics/${topic.id}/refresh-sources`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.sources)) {
        setSources(data.sources);
        if (onSourcesRefreshed) {
          await onSourcesRefreshed();
        }
      }
    } finally {
      setRefreshingSources(false);
    }
  };

  const handleStartExam = async () => {
    setStartingExam(true);
    setExamError(null);
    try {
      const res = await fetch("/api/exams/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId: topic.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate exam.");
      }
      router.push(`/exam/${data.examId}`);
    } catch (err) {
      setExamError(
        err instanceof Error ? err.message : "Failed to start exam."
      );
      setStartingExam(false);
    }
  };

  const toggleConcept = (idx: number) => {
    setCheckedConcepts((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  // Show gorgeous Stitch transition screen while generating 10 fresh exam questions!
  if (startingExam) {
    return <TransitionScreen variant="exam" topicTitle={topic.title} />;
  }

  const totalSourcesCount =
    (wikiSource ? 1 : 0) + articleSources.length + videoSources.length;

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: typeof MapIcon;
    count?: number;
  }> = [
    { id: "roadmap", label: "Study Roadmap", icon: MapIcon },
    {
      id: "sources",
      label: "Sources & Videos",
      icon: BookOpen,
      count: totalSourcesCount,
    },
    {
      id: "flashcards",
      label: "Warm-Up Flashcards",
      icon: Layers,
      count: topic.flashcards?.length ?? 0,
    },
    { id: "notes", label: "My Notes", icon: Edit3 },
  ];

  return (
    <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-7 py-6 sm:py-8 space-y-6 pb-20">
      {/* Top Hero Topic Banner Bento Card */}
      <section className="bento-card rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Thumbnail / Bespoke Discipline Artwork */}
          <TopicArtworkBanner
            title={topic.title}
            category={topic.category}
            imageUrl={topic.image_url}
            compact
            className="md:col-span-3 min-h-[140px] md:min-h-[190px]"
          >
            <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500 text-white text-[11px] font-bold uppercase tracking-wide shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              Active Focus
            </span>
          </TopicArtworkBanner>

          {/* Topic Details & Primary Exam CTA */}
          <div className="md:col-span-9 p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-lg border text-[11px] font-bold uppercase tracking-wide ${catColors.badge}`}
                  >
                    {topic.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-muted)]">
                    <Clock className="w-3.5 h-3.5" />
                    {topic.study_time}
                  </span>
                </div>
                <h1 className="font-editorial text-[32px] sm:text-[40px] leading-[1.1] tracking-[-0.015em] text-[var(--ink-primary)]">
                  {topic.title}
                </h1>
                <p className="text-[14.5px] leading-[22px] text-[var(--ink-secondary)]">
                  {topic.teaser}
                </p>
              </div>

              {/* Action Controls */}
              <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleStartExam}
                  className="tactile-primary inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>
                    {submittedExams.length > 0
                      ? "Retake Exam (New Qs)"
                      : "Take Mastery Exam"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-[11.5px] text-[var(--ink-muted)] sm:text-right">
                  10 conceptual Qs • 80% to pass
                </span>

                {!confirmDrop ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDrop(true)}
                    className="inline-flex items-center justify-center sm:justify-end gap-1 text-[12px] font-semibold text-[var(--ink-muted)] hover:text-[var(--accent-error)] transition-colors cursor-pointer pt-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Drop Topic
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--accent-error-soft)] border border-[var(--accent-error)]/30">
                    <span className="text-[11.5px] font-semibold text-[var(--accent-error)]">
                      Abandon?
                    </span>
                    <button
                      type="button"
                      disabled={dropping}
                      onClick={handleDropTopic}
                      className="px-2 py-0.5 rounded bg-[var(--accent-error)] text-white text-[11.5px] font-bold cursor-pointer"
                    >
                      {dropping ? "..." : "Yes"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDrop(false)}
                      className="text-[11.5px] font-semibold text-[var(--ink-secondary)] cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                )}
              </div>
            </div>

            {examError && (
              <div className="rounded-xl px-4 py-2.5 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[13px] font-medium">
                {examError}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Segmented Study Workspace Tabs */}
      <div
        role="tablist"
        aria-label="Study workspace sections"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const isActive = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setTab(t.id)}
              className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13.5px] font-semibold transition-all cursor-pointer ${
                isActive
                  ? "bg-[var(--accent-primary)] text-white shadow-sm"
                  : "bg-[var(--bg-card)] text-[var(--ink-secondary)] border border-[var(--border-hairline)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
              {typeof t.count === "number" && t.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[var(--bg-muted)] text-[var(--ink-secondary)]"
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Bento Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Main Content (8 cols) */}
        <div className="xl:col-span-8 space-y-6">
          {/* TAB 1: AI STUDY ROADMAP */}
          {tab === "roadmap" && (
            <>
              {topic.study_roadmap ? (
                <>
                  {/* 5 Key Concepts Checklist */}
                  <section className="bento-card rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-[18px] font-bold text-[var(--ink-primary)]">
                          5 Key Concepts to Master
                        </h2>
                        <p className="text-[13px] text-[var(--ink-secondary)]">
                          Check off each pillar as you understand it from your sources.
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] text-[12px] font-bold">
                        {checkedConcepts.size} /{" "}
                        {topic.study_roadmap.key_concepts.length} Done
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {topic.study_roadmap.key_concepts.map((concept, idx) => {
                        const checked = checkedConcepts.has(idx);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleConcept(idx)}
                            className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
                              checked
                                ? "bg-[var(--accent-success-soft)]/70 border-[var(--accent-success)]/35"
                                : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                            }`}
                          >
                            <span
                              className={`shrink-0 mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center text-[12px] font-bold transition-colors ${
                                checked
                                  ? "bg-[var(--accent-success)] text-white"
                                  : "bg-[var(--bg-card)] border border-[var(--border-strong)] text-[var(--ink-secondary)]"
                              }`}
                            >
                              {checked ? (
                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                              ) : (
                                idx + 1
                              )}
                            </span>
                            <div>
                              <h3
                                className={`text-[14.5px] font-bold mb-0.5 ${
                                  checked
                                    ? "line-through text-[var(--ink-secondary)]"
                                    : "text-[var(--ink-primary)]"
                                }`}
                              >
                                {concept.title}
                              </h3>
                              <p className="text-[13.5px] leading-[21px] text-[var(--ink-secondary)]">
                                {concept.summary}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Core Terms Grid */}
                  <section className="bento-card rounded-2xl p-6 space-y-4">
                    <h2 className="text-[17px] font-bold text-[var(--ink-primary)]">
                      Core Terms &amp; Vocabulary
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {topic.study_roadmap.core_terms.map((item, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)]"
                        >
                          <p className="text-[13.5px] font-bold text-[var(--accent-primary-text)] mb-1">
                            {item.term}
                          </p>
                          <p className="text-[12.5px] leading-[19px] text-[var(--ink-secondary)]">
                            {item.definition}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 3 Guiding Questions */}
                  <section className="bento-card rounded-2xl p-6 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-[var(--accent-amber)]" />
                      <h2 className="text-[17px] font-bold text-[var(--ink-primary)]">
                        Guiding Questions While You Read
                      </h2>
                    </div>
                    <ul className="space-y-2.5">
                      {topic.study_roadmap.guiding_questions.map((q, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--accent-amber-soft)]/55 border border-[var(--accent-amber-border)] text-[13.5px] leading-[21px] text-[var(--ink-primary)] font-medium"
                        >
                          <span className="font-bold text-[var(--accent-amber-text)]">
                            0{idx + 1}
                          </span>
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                </>
              ) : (
                <div className="bento-card rounded-2xl p-8 text-center space-y-3">
                  <p className="text-[16px] font-bold">
                    No AI Study Roadmap generated for this earlier topic
                  </p>
                  <p className="text-[13.5px] text-[var(--ink-secondary)] max-w-md mx-auto">
                    Jump into the Sources &amp; Videos tab or use the AI Study Tutor on the right. Every new topic you accept will include a full roadmap and 5 warm-up flashcards!
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab("sources")}
                    className="px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-[13px] font-semibold cursor-pointer"
                  >
                    Open Sources &amp; Videos
                  </button>
                </div>
              )}
            </>
          )}

          {/* TAB 2: SOURCES & VIDEOS */}
          {tab === "sources" && (
            <div className="space-y-6">
              {(wikiSource || topic.wiki_url) && (
                <section className="bento-card bento-card-interactive rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[11px] font-bold uppercase tracking-wide text-[var(--ink-secondary)]">
                      <BookOpen className="w-3.5 h-3.5" />
                      Wikipedia Deep-Dive
                    </span>
                    <span className="text-[12px] font-medium text-[var(--ink-muted)]">
                      {wikiSource?.duration || "Core Reference"}
                    </span>
                  </div>
                  <h2 className="text-[20px] font-bold text-[var(--ink-primary)] mb-2">
                    {wikiSource?.title || topic.title}
                  </h2>
                  <p className="text-[14.5px] leading-[23px] text-[var(--ink-secondary)] mb-5 line-clamp-3">
                    {wikiSource?.description ||
                      topic.wiki_extract?.slice(0, 280)}
                  </p>
                  <a
                    href={wikiSource?.url || topic.wiki_url || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[13px] font-bold text-[var(--accent-primary-text)] transition-colors"
                  >
                    Read Full Wikipedia Article
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                </section>
              )}

              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[18px] font-bold">
                      Curated Articles &amp; Deep-Dives
                    </h2>
                    <span className="text-[12px] font-semibold text-[var(--ink-muted)]">
                      {articleSources.length} Live-Verified HTTPS
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={refreshingSources}
                    onClick={() => void handleRefreshSources()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] text-[12px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshingSources ? "animate-spin" : ""}`}
                    />
                    <span>
                      {refreshingSources ? "Verifying links..." : "Refresh Sources"}
                    </span>
                  </button>
                </div>
                {articleSources.length > 0 ? (
                  <div className="bento-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                    {articleSources.map((article) => (
                      <a
                        key={article.id}
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-5 hover:bg-[var(--bg-subtle)] transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-4 mb-1.5">
                          <span className="px-2.5 py-0.5 rounded-md bg-[var(--bg-muted)] text-[var(--ink-secondary)] text-[11px] font-bold">
                            {article.channel_or_site || "Web Article"}
                          </span>
                          <ArrowUpRight className="w-4 h-4 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary-text)] transition-colors" />
                        </div>
                        <h3 className="text-[15px] font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors mb-1">
                          {article.title}
                        </h3>
                        {article.description && (
                          <p className="text-[13.5px] leading-[20px] text-[var(--ink-secondary)]">
                            {article.description}
                          </p>
                        )}
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="bento-card rounded-2xl p-6 text-[14px] text-[var(--ink-secondary)]">
                    Use the Wikipedia deep-dive above alongside the AI Study Tutor on the right.
                  </div>
                )}
              </section>

              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[18px] font-bold">Explainer Videos</h2>
                  <span className="text-[12px] font-semibold text-[var(--ink-muted)]">
                    {videoSources.length} Curated
                  </span>
                </div>
                {videoSources.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {videoSources.map((video) => (
                      <a
                        key={video.id}
                        href={video.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bento-card bento-card-interactive rounded-2xl overflow-hidden group block"
                      >
                        <div className="relative aspect-video bg-[var(--bg-muted)] overflow-hidden">
                          {video.thumbnail_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={video.thumbnail_url}
                              alt={video.title}
                              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          ) : (
                            <div
                              className={`w-full h-full bg-gradient-to-br ${catColors.gradient} opacity-80`}
                            />
                          )}
                          <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                            <span className="w-11 h-11 rounded-full bg-white/95 text-[var(--accent-primary)] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                              <Play className="w-5 h-5 fill-current ml-0.5" />
                            </span>
                          </div>
                          {video.duration && (
                            <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/75 text-white text-[11px] font-bold">
                              {video.duration}
                            </span>
                          )}
                        </div>
                        <div className="p-4">
                          <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors line-clamp-2 mb-1">
                            {video.title}
                          </h3>
                          <p className="text-[12.5px] text-[var(--ink-secondary)]">
                            {video.channel_or_site || "YouTube"}
                          </p>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="bento-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[14px] text-[var(--ink-secondary)]">
                      Watch visual lectures on {topic.title}:
                    </p>
                    <a
                      href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                        `${topic.title} explained`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-[13px] font-bold text-[var(--accent-primary-text)] hover:bg-[var(--bg-subtle)]"
                    >
                      Search YouTube Explainers
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: PRE-EXAM WARM-UP FLASHCARDS */}
          {tab === "flashcards" && (
            <FlashcardDeck
              cards={hasFlashcards ? topic.flashcards! : []}
              onReadyForExam={handleStartExam}
            />
          )}

          {/* TAB 4: SYNCED STUDY NOTES */}
          {tab === "notes" && (
            <section className="bento-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[18px] font-bold text-[var(--ink-primary)]">
                    Personal Study Notes
                  </h2>
                  <p className="text-[13px] text-[var(--ink-secondary)]">
                    Auto-saved to your cloud account — pick up seamlessly on your other laptop.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[11.5px] font-bold text-[var(--ink-secondary)]">
                  {saveState === "saving" ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
                      Saving...
                    </>
                  ) : saveState === "error" ? (
                    <span className="text-[var(--accent-error)]">Save failed</span>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                      Synced
                    </>
                  )}
                </span>
              </div>

              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={14}
                placeholder="Write key mechanisms, timelines, arguments, or analogies in your own words..."
                className="w-full rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-4 text-[14.5px] leading-[24px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] resize-y transition-all"
              />
            </section>
          )}
        </div>

        {/* Right Sticky Column (4 cols): Failed Attempt Alert + AI Study Tutor */}
        <aside className="xl:col-span-4 xl:sticky xl:top-6 space-y-5">
          {latestSubmitted && !latestSubmitted.passed && (
            <div className="rounded-2xl bg-[var(--accent-amber-soft)] border border-[var(--accent-amber-border)] p-4">
              <div className="flex items-start gap-2.5">
                <History className="w-4 h-4 text-[var(--accent-amber)] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-[var(--accent-amber-text)] mb-1">
                    Attempt #{latestSubmitted.attempt_number}:{" "}
                    {latestSubmitted.score_percent}% (Need 80%)
                  </p>
                  {missedConcepts.length > 0 && (
                    <p className="text-[12.5px] leading-[18px] text-[var(--ink-secondary)] mb-2">
                      Focus areas: {missedConcepts.join(", ")}
                    </p>
                  )}
                  <Link
                    href={`/exam/${latestSubmitted.id}`}
                    className="inline-flex items-center gap-1 text-[12.5px] font-bold text-[var(--accent-amber-text)] hover:underline"
                  >
                    Review last attempt answers
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <StudyTutor topicId={topic.id} topicTitle={topic.title} />
        </aside>
      </div>
    </div>
  );
}
