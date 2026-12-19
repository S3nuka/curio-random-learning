import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  Play,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TopNav } from "@/components/TopNav";
import { ArchiveTopicNotes } from "@/components/ArchiveTopicNotes";
import type { Exam, StudySource, Topic } from "@/types/database";

export const dynamic = "force-dynamic";

function formatDate(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export default async function ArchiveTopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  const supabase = await createClient();
  if (!supabase) {
    redirect("/");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: topic } = await supabase
    .from("topics")
    .select("*")
    .eq("id", topicId)
    .eq("user_id", user.id)
    .single<Topic>();

  if (!topic) {
    notFound();
  }

  const [{ data: sources }, { data: exams }] = await Promise.all([
    supabase
      .from("sources")
      .select("*")
      .eq("topic_id", topic.id)
      .eq("user_id", user.id)
      .order("created_at", { ascending: true }),
    supabase
      .from("exams")
      .select("*")
      .eq("topic_id", topic.id)
      .eq("user_id", user.id)
      .eq("status", "submitted")
      .order("attempt_number", { ascending: false }),
  ]);

  const sourceList = (sources ?? []) as StudySource[];
  const examList = (exams ?? []) as Exam[];

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav userEmail={user.email} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 pb-20">
        <div className="mb-6">
          <Link
            href="/archive"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--accent-primary-text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Mastery Archive</span>
          </Link>
        </div>

        {/* Header */}
        <section className="mb-9">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent-success-soft)] text-[var(--accent-success)] text-[11px] font-semibold tracking-[0.04em] uppercase">
              <Award className="w-3.5 h-3.5" />
              Mastered • {topic.best_score ?? 80}%
            </span>
            <span className="px-3 py-1 rounded-lg bg-[var(--bg-muted)] text-[var(--ink-secondary)] text-[11px] font-semibold tracking-[0.04em] uppercase">
              {topic.category}
            </span>
            {topic.completed_at && (
              <span className="text-[12px] text-[var(--ink-muted)] ml-1">
                Completed {formatDate(topic.completed_at)}
              </span>
            )}
          </div>

          <h1 className="font-editorial text-[34px] sm:text-[44px] leading-[1.16] font-medium tracking-[-0.02em] mb-3">
            {topic.title}
          </h1>
          <p className="text-[16px] sm:text-[17px] leading-[1.68] text-[var(--ink-secondary)] max-w-3xl">
            {topic.teaser}
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Study Notes & Saved Sources */}
          <div className="lg:col-span-7 space-y-7">
            <ArchiveTopicNotes
              topicId={topic.id}
              initialNotes={topic.notes || ""}
            />

            <section>
              <h2 className="font-editorial text-[22px] font-medium mb-3.5">
                Study Sources
              </h2>
              <div className="editorial-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
                {sourceList.map((src) => (
                  <a
                    key={src.id}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-4 p-4 hover:bg-[var(--bg-subtle)] transition-colors group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-muted)] text-[var(--ink-secondary)] text-[10px] font-semibold uppercase tracking-wide">
                          {src.source_type === "video" ? (
                            <Play className="w-3 h-3" />
                          ) : (
                            <BookOpen className="w-3 h-3" />
                          )}
                          {src.source_type}
                        </span>
                        <span className="text-[12px] text-[var(--ink-muted)] truncate">
                          {src.channel_or_site}
                        </span>
                      </div>
                      <h3 className="text-[14px] font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors">
                        {src.title}
                      </h3>
                    </div>
                    <ArrowUpRight className="w-4 h-4 shrink-0 text-[var(--ink-muted)] group-hover:text-[var(--accent-primary-text)] mt-1" />
                  </a>
                ))}
              </div>
            </section>
          </div>

          {/* Right: Exam Attempt History */}
          <aside className="lg:col-span-5">
            <h2 className="font-editorial text-[22px] font-medium mb-3.5">
              Exam History ({examList.length}{" "}
              {examList.length === 1 ? "Attempt" : "Attempts"})
            </h2>
            <div className="editorial-card rounded-2xl divide-y divide-[var(--border-hairline)] overflow-hidden">
              {examList.map((exam) => (
                <Link
                  key={exam.id}
                  href={`/exam/${exam.id}`}
                  className="flex items-center justify-between gap-4 p-5 hover:bg-[var(--bg-subtle)] transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    {exam.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)] shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-[var(--accent-amber)] shrink-0" />
                    )}
                    <div>
                      <p className="text-[14px] font-semibold text-[var(--ink-primary)]">
                        Attempt #{exam.attempt_number} — {exam.score_percent}%
                      </p>
                      <p className="text-[12px] text-[var(--ink-secondary)]">
                        {exam.correct_count}/{exam.total_questions} correct •{" "}
                        {formatDate(exam.submitted_at)}
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-primary-text)]">
                    Review
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
