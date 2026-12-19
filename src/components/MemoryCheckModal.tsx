"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import type { MemoryCheckQuestion } from "@/types/database";
import type { ArchiveTopicItem } from "@/lib/queries";

const LETTERS = ["A", "B", "C", "D"];

interface MemoryCheckModalProps {
  topic: ArchiveTopicItem;
  onClose: () => void;
  onCompleted: () => Promise<void>;
}

export function MemoryCheckModal({
  topic,
  onClose,
  onCompleted,
}: MemoryCheckModalProps) {
  const [questions, setQuestions] = useState<MemoryCheckQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    setCurrent(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);

    try {
      const res = await fetch(`/api/topics/${topic.id}/memory-check`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load memory check.");
      }
      setQuestions(data.questions ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load memory check."
      );
    } finally {
      setLoading(false);
    }
  }, [topic.id]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleSelect = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    if (idx === questions[current].correct_index) {
      setCorrectCount((c) => c + 1);
    }
  };

  const passedCheck =
    questions.length > 0 && correctCount / questions.length >= 2 / 3;

  const handleNext = async () => {
    if (current < questions.length - 1) {
      setCurrent((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      if (passedCheck) {
        try {
          await fetch(`/api/topics/${topic.id}/memory-check`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              correctCount,
              totalQuestions: questions.length,
            }),
          });
          await onCompleted();
        } catch {
          // Non-blocking
        }
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[580px] bento-card rounded-2xl p-6 sm:p-7 relative max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary-text)]">
                Spaced-Repetition Check (Need 2/3)
              </p>
              <h2 className="text-[17px] font-bold text-[var(--ink-primary)]">
                {topic.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory check"
            className="p-2 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center space-y-3">
            <Loader2 className="w-7 h-7 animate-spin text-[var(--accent-primary)] mx-auto" />
            <p className="text-[14px] font-semibold text-[var(--ink-secondary)]">
              Crafting 3 quick recall questions...
            </p>
          </div>
        ) : error ? (
          <div className="py-8 text-center space-y-4">
            <p className="text-[14px] text-[var(--accent-error)]">{error}</p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--bg-subtle)] text-[13px] font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : finished ? (
          passedCheck ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-success-soft)] text-[var(--accent-success)] flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-[22px] font-extrabold">
                Memory Shield Refreshed!
              </h3>
              <p className="text-[15px] text-[var(--ink-secondary)]">
                You recalled{" "}
                <strong className="text-[var(--ink-primary)]">
                  {correctCount} of {questions.length}
                </strong>{" "}
                key concepts from <strong>{topic.title}</strong>. Your shield is back to Strong Memory!
              </p>
              <button
                type="button"
                onClick={onClose}
                className="tactile-primary px-6 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
              >
                Back to Archive
              </button>
            </div>
          ) : (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="text-[22px] font-extrabold">
                Needs a Quick Brush-Up
              </h3>
              <p className="text-[15px] text-[var(--ink-secondary)]">
                You got{" "}
                <strong className="text-[var(--ink-primary)]">
                  {correctCount} of {questions.length}
                </strong>{" "}
                (at least 2 of 3 required to refresh your Memory Shield). Skim your saved notes on <strong>{topic.title}</strong> and try again!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href={`/archive/${topic.id}`}
                  onClick={onClose}
                  className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold"
                >
                  <BookOpen className="w-4 h-4" />
                  Review Saved Notes
                </Link>
                <button
                  type="button"
                  onClick={() => void loadQuestions()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry (3 New Qs)
                </button>
              </div>
            </div>
          )
        ) : questions[current] ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--ink-muted)]">
              <span>
                Question {current + 1} of {questions.length}
              </span>
              <span>{correctCount} correct so far</span>
            </div>

            <div className="w-full h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-300"
                style={{
                  width: `${Math.round(((current + 1) / questions.length) * 100)}%`,
                }}
              />
            </div>

            <h3 className="font-editorial text-[24px] leading-[1.3] text-[var(--ink-primary)]">
              {questions[current].question_text}
            </h3>

            <div className="space-y-2.5">
              {questions[current].options.map((opt, idx) => {
                const isRevealed = selected !== null;
                const isRight = idx === questions[current].correct_index;
                const isChosen = idx === selected;

                let style =
                  "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]";
                if (isRevealed) {
                  if (isRight) {
                    style =
                      "border-[var(--accent-success)] bg-[var(--accent-success-soft)]";
                  } else if (isChosen) {
                    style =
                      "border-[var(--accent-error)] bg-[var(--accent-error-soft)]";
                  } else {
                    style = "border-[var(--border-hairline)] opacity-60";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isRevealed}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${style}`}
                  >
                    <span className="w-6 h-6 rounded-md shrink-0 bg-[var(--bg-card)] border border-[var(--border-hairline)] flex items-center justify-center text-[12px] font-bold">
                      {LETTERS[idx]}
                    </span>
                    <span className="text-[14px] leading-[21px] flex-1">
                      {opt}
                    </span>
                    {isRevealed && isRight && (
                      <CheckCircle2 className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />
                    )}
                    {isRevealed && isChosen && !isRight && (
                      <XCircle className="w-4 h-4 text-[var(--accent-error)] shrink-0 mt-0.5" />
                    )}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="space-y-4">
                <div className="rounded-xl p-3.5 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] leading-[20px] text-[var(--ink-secondary)]">
                  <strong className="text-[var(--ink-primary)] mr-1">
                    Takeaway:
                  </strong>
                  {questions[current].explanation}
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleNext()}
                    className="tactile-primary px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
                  >
                    {current < questions.length - 1
                      ? "Next Question →"
                      : "Finish Check →"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
