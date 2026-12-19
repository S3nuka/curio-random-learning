"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import type { Exam, ExamQuestion, Topic } from "@/types/database";
import { ThemeToggle } from "./ThemeToggle";
import { ExamResults } from "./ExamResults";

const OPTION_LETTERS = ["A", "B", "C", "D"];

interface ExamRunnerProps {
  initialExam: Exam;
  topic: Topic;
  initialQuestions: ExamQuestion[];
}

export function ExamRunner({
  initialExam,
  topic,
  initialQuestions,
}: ExamRunnerProps) {
  const router = useRouter();
  const [exam, setExam] = useState<Exam>(initialExam);
  const [questions, setQuestions] = useState<ExamQuestion[]>(initialQuestions);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmExit, setConfirmExit] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    for (const q of initialQuestions) {
      if (typeof q.selected_index === "number") {
        initial[q.id] = q.selected_index;
      }
    }
    return initial;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (exam.status === "submitted") {
    return <ExamResults exam={exam} topic={topic} questions={questions} />;
  }

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === questions.length;
  const progressPercent = Math.round(((currentIdx + 1) / questions.length) * 100);

  const handleSelectOption = (optionIndex: number) => {
    setError(null);
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleSubmitExam = async () => {
    if (!allAnswered) {
      const firstUnanswered = questions.findIndex(
        (q) => typeof answers[q.id] !== "number"
      );
      if (firstUnanswered >= 0) {
        setCurrentIdx(firstUnanswered);
      }
      setError(
        `Please answer all ${questions.length} questions before submitting (${
          questions.length - answeredCount
        } remaining).`
      );
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/exams/${exam.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to grade exam.");
      }
      setExam(data.exam);
      setQuestions(data.questions);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit exam.");
      setSubmitting(false);
    }
  };

  const handleLeaveExam = async () => {
    setExiting(true);
    try {
      await fetch(`/api/exams/${exam.id}/abandon`, { method: "POST" });
    } catch {
      // Even if network hiccups, starting a new exam also abandons stale attempts server-side
    }
    router.push("/");
    router.refresh();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <main className="w-full max-w-[720px] mx-auto px-5 sm:px-6 py-8 sm:py-12 flex-1 flex flex-col justify-center">
        {/* Top Minimal Exam Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            {!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--accent-primary-text)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Study</span>
              </button>
            ) : (
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--accent-amber-soft)] border border-[var(--accent-amber-border)]">
                <span className="text-[12px] font-semibold text-[var(--accent-amber-text)]">
                  Leaving ends this exam (next time generates 10 new questions).
                </span>
                <button
                  type="button"
                  disabled={exiting}
                  onClick={handleLeaveExam}
                  className="px-2.5 py-1 rounded bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] text-[12px] font-semibold hover:opacity-90 cursor-pointer"
                >
                  {exiting ? "Leaving..." : "Leave Exam"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  className="px-2 py-1 rounded text-[12px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  Stay
                </button>
              </div>
            )}
            <ThemeToggle />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 mb-4">
            <h1 className="font-editorial text-[22px] leading-[28px] font-medium text-[var(--ink-primary)]">
              {topic.title} — Attempt #{exam.attempt_number}
              {exam.attempt_number > 1 ? (
                <span className="ml-2 text-[12px] font-sans font-semibold px-2 py-0.5 rounded-md bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)] align-middle">
                  Fresh Questions
                </span>
              ) : null}
            </h1>
            <p className="text-[13px] text-[var(--ink-secondary)] whitespace-nowrap">
              Question {currentIdx + 1} of {questions.length} • 80% to pass
            </p>
          </div>

          {/* 4px Mastery Progress Bar */}
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            className="w-full h-1 bg-[var(--bg-muted)] rounded-full overflow-hidden"
          >
            <div
              className="h-full bg-[var(--accent-primary)] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </header>

        {/* Main Elevated Question Card */}
        <section className="editorial-card rounded-2xl p-6 sm:p-8 mb-7">
          <div className="mb-4">
            <span className="inline-block bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--ink-secondary)] text-[11px] font-semibold tracking-[0.04em] uppercase px-3 py-1 rounded-lg">
              {currentQuestion.concept_tag}
            </span>
          </div>

          <h2 className="font-editorial text-[23px] sm:text-[26px] leading-[1.35] font-medium tracking-[-0.01em] text-[var(--ink-primary)] mb-7">
            {currentQuestion.question_text}
          </h2>

          <div
            role="radiogroup"
            aria-label="Answer choices"
            className="space-y-3"
          >
            {currentQuestion.options.map((option, optIdx) => {
              const isSelected = answers[currentQuestion.id] === optIdx;
              return (
                <button
                  key={optIdx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleSelectOption(optIdx)}
                  className={`w-full text-left flex items-start gap-4 p-4 rounded-xl transition-all duration-150 cursor-pointer group ${
                    isSelected
                      ? "border-2 border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  <span
                    className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-[13px] font-semibold transition-colors ${
                      isSelected
                        ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]"
                        : "bg-[var(--bg-muted)] text-[var(--ink-secondary)] group-hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    {OPTION_LETTERS[optIdx]}
                  </span>
                  <span className="text-[15px] leading-[23px] text-[var(--ink-primary)] pt-0.5">
                    {option}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div className="mb-5 rounded-xl px-4 py-3 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[13px]">
            {error}
          </div>
        )}

        {/* Bottom Navigation Bar */}
        <footer className="flex flex-col sm:flex-row items-center justify-between gap-5 pt-1">
          <nav
            aria-label="Question navigation"
            className="flex flex-wrap items-center justify-center gap-1.5"
          >
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIdx;
              const isAnswered = typeof answers[q.id] === "number";
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  aria-label={`Question ${idx + 1}${isAnswered ? " (answered)" : ""}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold transition-all cursor-pointer ${
                    isCurrent
                      ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] ring-2 ring-[var(--accent-primary-soft)]"
                      : isAnswered
                        ? "bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]"
                        : "bg-[var(--bg-muted)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
                  }`}
                >
                  {isAnswered && !isCurrent ? (
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  ) : (
                    idx + 1
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="px-4 py-2.5 rounded-lg border border-[var(--border-strong)] bg-transparent text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Previous
            </button>

            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))
                }
                className="px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--accent-primary-fg)] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                Next Question
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitExam}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 text-[var(--accent-primary-fg)] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Grading...
                  </>
                ) : (
                  <span>Submit Exam ({answeredCount}/{questions.length})</span>
                )}
              </button>
            )}
          </div>
        </footer>
      </main>
    </div>
  );
}
