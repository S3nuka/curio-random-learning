"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Loader2,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { Exam, ExamQuestion, Topic } from "@/types/database";
import { ThemeToggle } from "./ThemeToggle";
import { TransitionScreen } from "./TransitionScreen";

const OPTION_LETTERS = ["A", "B", "C", "D"];

interface ExamResultsProps {
  exam: Exam;
  topic: Topic;
  questions: ExamQuestion[];
}

export function ExamResults({ exam, topic, questions }: ExamResultsProps) {
  const router = useRouter();
  const [retaking, setRetaking] = useState(false);
  const [retakeError, setRetakeError] = useState<string | null>(null);

  const passed = Boolean(exam.passed);
  const scorePercent = exam.score_percent ?? 0;
  const correctCount = exam.correct_count ?? 0;
  const totalQuestions = exam.total_questions || questions.length;

  const handleRetake = async () => {
    setRetaking(true);
    setRetakeError(null);
    try {
      const res = await fetch("/api/exams/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId: topic.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start retake.");
      }
      router.push(`/exam/${data.examId}`);
    } catch (err) {
      setRetakeError(
        err instanceof Error ? err.message : "Could not generate a retake."
      );
      setRetaking(false);
    }
  };

  if (retaking) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center">
        <TransitionScreen variant="exam" topicTitle={topic.title} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <main className="w-full max-w-[760px] mx-auto px-5 sm:px-6 py-10 pb-20">
        {/* Top Row */}
        <div className="flex items-center justify-between mb-7">
          <Link
            href={passed ? `/archive/${topic.id}` : "/"}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--accent-primary-text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{passed ? "View in Archive" : "Back to Study Hub"}</span>
          </Link>
          <ThemeToggle />
        </div>

        {/* Result Summary Card */}
        <section className="editorial-card rounded-2xl p-7 sm:p-9 mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-semibold tracking-[0.04em] uppercase ${
                passed
                  ? "bg-[var(--accent-success-soft)] text-[var(--accent-success)]"
                  : "bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)]"
              }`}
            >
              {passed ? (
                <>
                  <Award className="w-3.5 h-3.5" />
                  Mastered • Passed (≥ 80%)
                </>
              ) : (
                <>
                  <BookOpen className="w-3.5 h-3.5" />
                  Not Passed Yet • 80% Required
                </>
              )}
            </span>
            <span className="text-[12px] font-medium text-[var(--ink-muted)]">
              Attempt #{exam.attempt_number} • {topic.category}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-6">
            <div>
              <h1 className="font-editorial text-[32px] sm:text-[38px] leading-[1.18] font-medium tracking-[-0.02em] mb-2">
                {topic.title}
              </h1>
              <p className="text-[15px] leading-[24px] text-[var(--ink-secondary)] max-w-lg">
                {passed
                  ? "Great work — you demonstrated strong conceptual command of this topic. It has been saved permanently to your Mastery Archive."
                  : "Review the explanations below, brush up on the missed concepts in your Study Hub, and retake with 10 brand-new questions whenever you're ready."}
              </p>
            </div>

            <div className="shrink-0 sm:text-right">
              <div
                className={`font-editorial text-[48px] leading-none font-medium ${
                  passed
                    ? "text-[var(--accent-success)]"
                    : "text-[var(--accent-amber)]"
                }`}
              >
                {scorePercent}%
              </div>
              <p className="text-[13px] text-[var(--ink-secondary)] mt-1">
                {correctCount} of {totalQuestions} correct
              </p>
            </div>
          </div>

          {retakeError && (
            <div className="mb-5 rounded-lg px-4 py-3 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[13px]">
              {retakeError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-hairline)]">
            {passed ? (
              <>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-[13px] font-semibold transition-colors"
                >
                  Roll a New Random Topic
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href={`/archive/${topic.id}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] text-[13px] font-semibold transition-colors"
                >
                  View Saved Topic &amp; Notes
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-[13px] font-semibold transition-colors"
                >
                  <BookOpen className="w-4 h-4" />
                  Study More First
                </Link>
                {topic.status === "active" && (
                  <button
                    type="button"
                    disabled={retaking}
                    onClick={handleRetake}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--border-strong)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-55 text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    {retaking ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating 10 fresh questions...
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        Retake Now (New Questions)
                      </>
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        {/* Detailed Question Breakdown */}
        <section className="space-y-4">
          <h2 className="font-editorial text-[24px] font-medium mb-2">
            Question-by-Question Review
          </h2>

          {questions.map((q, idx) => {
            const isCorrect = Boolean(q.is_correct);
            return (
              <article
                key={q.id}
                className="editorial-card rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold text-[var(--ink-muted)]">
                      Q{idx + 1}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--ink-secondary)]">
                      {q.concept_tag}
                    </span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[12px] font-semibold ${
                      isCorrect
                        ? "text-[var(--accent-success)]"
                        : "text-[var(--accent-error)]"
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        Incorrect
                      </>
                    )}
                  </span>
                </div>

                <h3 className="font-editorial text-[20px] leading-[28px] font-medium text-[var(--ink-primary)]">
                  {q.question_text}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isRightOption = optIdx === q.correct_index;
                    const isUserChoice = optIdx === q.selected_index;

                    let cardStyle =
                      "border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 text-[var(--ink-secondary)]";
                    if (isRightOption) {
                      cardStyle =
                        "border-[var(--accent-success)] bg-[var(--accent-success-soft)] text-[var(--ink-primary)]";
                    } else if (isUserChoice && !isRightOption) {
                      cardStyle =
                        "border-[var(--accent-error)] bg-[var(--accent-error-soft)] text-[var(--ink-primary)]";
                    }

                    return (
                      <div
                        key={optIdx}
                        className={`flex items-start gap-3 p-3.5 rounded-xl border text-[14px] leading-[21px] ${cardStyle}`}
                      >
                        <span className="w-6 h-6 rounded-md shrink-0 flex items-center justify-center text-[12px] font-semibold bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--ink-primary)]">
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <span className="flex-1 pt-0.5">{opt}</span>
                        {isRightOption && (
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-success)] shrink-0 pt-1">
                            Correct
                          </span>
                        )}
                        {isUserChoice && !isRightOption && (
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--accent-error)] shrink-0 pt-1">
                            Your answer
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {q.explanation && (
                  <div className="rounded-xl p-4 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] leading-[21px] text-[var(--ink-secondary)]">
                    <span className="font-semibold text-[var(--ink-primary)] mr-1.5">
                      Explanation:
                    </span>
                    {q.explanation}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
