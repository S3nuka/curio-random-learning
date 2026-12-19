"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { Flashcard } from "@/types/database";

interface FlashcardDeckProps {
  cards: Flashcard[];
  onReadyForExam: () => void;
}

export function FlashcardDeck({ cards, onReadyForExam }: FlashcardDeckProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());

  if (!cards || cards.length === 0) {
    return (
      <div className="bento-card rounded-2xl p-8 text-center text-[14px] text-[var(--ink-secondary)]">
        Warm-up flashcards will appear automatically for newly accepted topics.
      </div>
    );
  }

  const card = cards[index];
  const allKnown = known.size === cards.length;
  const pct = Math.round((known.size / cards.length) * 100);

  const goNext = (markKnown: boolean) => {
    const nextKnown = new Set(known);
    if (markKnown) {
      nextKnown.add(index);
    } else {
      nextKnown.delete(index);
    }
    setKnown(nextKnown);
    setFlipped(false);
    setShowHint(false);
    setIndex((i) => (i + 1) % cards.length);
  };

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-bold text-[var(--ink-primary)]">
            Pre-Exam Warm-Up Deck
          </h3>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            Test active recall before entering the 10-question mastery exam.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] text-[12px] font-bold">
          {known.size} / {cards.length} Mastered
        </span>
      </div>

      <div className="w-full h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--accent-success)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      {allKnown ? (
        <div className="bento-card rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-success-soft)] text-[var(--accent-success)] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-[20px] font-bold">Warm-up complete!</h4>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto">
            You marked all {cards.length} warm-up cards as known. Feeling confident for the 10-question mastery exam?
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onReadyForExam}
              className="tactile-primary px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
            >
              Take Mastery Exam →
            </button>
            <button
              type="button"
              onClick={() => {
                setKnown(new Set());
                setIndex(0);
                setFlipped(false);
                setShowHint(false);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-[13px] font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Practice Again
            </button>
          </div>
        </div>
      ) : (
        <div className="bento-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--ink-muted)]">
            <span>
              Card {index + 1} of {cards.length}
            </span>
            <span className="uppercase tracking-wider">
              {flipped ? "Answer" : "Prompt"}
            </span>
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[160px] flex flex-col items-center justify-center text-center px-3 py-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] cursor-pointer hover:border-[var(--accent-primary)]/40 transition-colors"
          >
            {!flipped ? (
              <p className="font-editorial text-[26px] sm:text-[30px] leading-[1.28] text-[var(--ink-primary)] max-w-xl">
                {card.front}
              </p>
            ) : (
              <p className="text-[16px] leading-[26px] text-[var(--ink-primary)] max-w-xl font-medium">
                {card.back}
              </p>
            )}
          </div>

          {!flipped ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)] text-[12.5px] font-semibold cursor-pointer"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                {showHint ? card.hint : "Show Hint"}
              </button>

              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                Reveal Answer
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => goNext(false)}
                className="px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-[13px] font-semibold text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Review Again Later
              </button>
              <button
                type="button"
                onClick={() => goNext(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-success)] hover:opacity-90 text-white text-[13.5px] font-bold cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Got It!
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
