"use client";

import { useEffect, useState } from "react";
import { Check, Compass, GraduationCap, Sparkles } from "lucide-react";

type TransitionVariant = "rolling" | "building" | "exam";

interface TransitionScreenProps {
  variant: TransitionVariant;
  topicTitle?: string;
  categoryLabel?: string;
  compact?: boolean;
}

const CYCLING_DISCIPLINES = [
  "Ancient History",
  "Evolutionary Biology",
  "Continental Philosophy",
  "Astrophysics & Cosmology",
  "World Religions",
  "Behavioral Psychology",
  "Art & Architecture",
  "Political Economics",
  "Mathematical Logic",
];

const STUDY_TIPS = [
  "Testing yourself right after studying doubles long-term retention compared to re-reading.",
  "Explaining a concept out loud in plain words quickly exposes hidden gaps in understanding.",
  "Connecting a new idea to something you already know makes it 3x easier to recall weeks later.",
  "Active recall via flashcards primes your brain to recognize cause-and-effect on exams.",
];

const STEPS_BY_VARIANT: Record<TransitionVariant, string[]> = {
  rolling: [
    "Scanning Wikipedia for a deep, non-stub article",
    "Filtering out topics you've already seen or mastered",
    "Crafting your discipline tag & editorial hook",
  ],
  building: [
    "Extracting deep background reference from Wikipedia",
    "Generating 5 key concepts, core terms & guiding questions",
    "Verifying authoritative study readings & explainer videos",
    "Crafting 5 pre-exam warm-up flashcards for active recall",
  ],
  exam: [
    "Analyzing your topic & reference material",
    "Cross-checking previously seen questions to prevent repeats",
    "Writing 10 upper-intermediate conceptual challenges",
  ],
};

export function TransitionScreen({
  variant,
  topicTitle,
  categoryLabel,
  compact = false,
}: TransitionScreenProps) {
  const steps = STEPS_BY_VARIANT[variant];
  const [activeStep, setActiveStep] = useState(0);
  const [disciplineIdx, setDisciplineIdx] = useState(0);
  const [tipIdx] = useState(() => Math.floor(Math.random() * STUDY_TIPS.length));

  useEffect(() => {
    setActiveStep(0);
    const intervalMs = variant === "rolling" ? 900 : variant === "building" ? 1350 : 1800;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev < steps.length - 1 ? prev + 1 : prev));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [variant, steps.length]);

  useEffect(() => {
    if (variant !== "rolling") return;
    const timer = setInterval(() => {
      setDisciplineIdx((i) => (i + 1) % CYCLING_DISCIPLINES.length);
    }, 550);
    return () => clearInterval(timer);
  }, [variant]);

  const progress = Math.min(
    94,
    Math.round(((activeStep + 0.7) / steps.length) * 100)
  );

  const Icon =
    variant === "exam"
      ? GraduationCap
      : variant === "building"
        ? Sparkles
        : Compass;

  const heading =
    variant === "rolling"
      ? categoryLabel && categoryLabel !== "Completely Random"
        ? `Discovering a ${categoryLabel} gem...`
        : "Shuffling human knowledge..."
      : variant === "building"
        ? `Building your study studio${topicTitle ? ` for ${topicTitle}` : ""}`
        : `Crafting your mastery exam${topicTitle ? ` on ${topicTitle}` : ""}`;

  const subtitle =
    variant === "rolling"
      ? "Hand-picking a rich, genuinely fascinating article worth studying."
      : variant === "building"
        ? "Curating verified readings, an AI roadmap, and warm-up flashcards — just a moment."
        : "Generating 10 brand-new conceptual questions (80% required to pass).";

  return (
    <div
      className={`relative w-full flex flex-col items-center justify-center overflow-hidden ${
        compact ? "py-10 px-4" : "min-h-[70vh] py-12 px-5"
      }`}
    >
      {/* Subtle Ambient Aura */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className="w-[460px] h-[460px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(79,70,229,0.22) 0%, rgba(245,158,11,0.12) 55%, transparent 75%)",
          }}
        />
      </div>

      <section className="relative z-10 w-full max-w-[600px] bento-card rounded-2xl p-7 sm:p-9">
        {/* Top Kinetic Emblem */}
        <div className="flex justify-center mb-6">
          <div className="relative flex items-center justify-center w-20 h-20">
            <div
              className="absolute inset-0 rounded-full blur-xl opacity-75 animate-pulse-ring"
              style={{
                background:
                  "radial-gradient(circle, rgba(99,102,241,0.36) 0%, rgba(245,158,11,0.24) 60%, transparent 100%)",
              }}
            />
            <div className="absolute inset-1 rounded-full border border-dashed border-[var(--accent-primary)]/50 animate-spin-slow" />
            <div className="relative w-12 h-12 rounded-2xl bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-lg animate-float-slow">
              <Icon className="w-6 h-6" strokeWidth={1.85} />
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center mb-6">
          {variant === "rolling" && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] text-[12px] font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {categoryLabel && categoryLabel !== "Completely Random"
                  ? categoryLabel
                  : CYCLING_DISCIPLINES[disciplineIdx]}
              </span>
            </div>
          )}

          <h2 className="text-[22px] sm:text-[26px] leading-[1.25] font-bold tracking-[-0.02em] text-[var(--ink-primary)] mb-2">
            {heading}
          </h2>
          <p className="text-[14px] leading-[22px] text-[var(--ink-secondary)] max-w-md mx-auto">
            {subtitle}
          </p>
        </div>

        {/* Live Stepped Checklist */}
        <div className="space-y-3 mb-6">
          {steps.map((label, idx) => {
            const isDone = idx < activeStep;
            const isCurrent = idx === activeStep;
            return (
              <div
                key={label}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl border transition-all duration-300 ${
                  isCurrent
                    ? "bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]/35 text-[var(--ink-primary)]"
                    : isDone
                      ? "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--ink-primary)]"
                      : "bg-transparent border-transparent text-[var(--ink-muted)]"
                }`}
              >
                <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center">
                  {isDone ? (
                    <span className="w-6 h-6 rounded-full bg-[var(--accent-success)] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                    </span>
                  ) : isCurrent ? (
                    <span className="relative flex h-3.5 w-3.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75" />
                      <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-[var(--accent-primary)]" />
                    </span>
                  ) : (
                    <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]" />
                  )}
                </span>
                <span
                  className={`text-[13.5px] ${
                    isCurrent
                      ? "font-semibold"
                      : isDone
                        ? "font-medium"
                        : "font-normal"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Shimmer Progress Bar */}
        <div className="mb-5">
          <div className="w-full h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden relative">
            <div
              className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500 relative overflow-hidden"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-y-0 w-1/2 bg-white/35 blur-[2px] animate-shimmer" />
            </div>
          </div>
        </div>

        {/* Scholarly Micro-Tip */}
        <div className="rounded-xl px-4 py-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[12.5px] leading-[19px] text-[var(--ink-secondary)] text-center">
          <span className="font-semibold text-[var(--accent-amber-text)] mr-1.5">
            Study tip:
          </span>
          {STUDY_TIPS[tipIdx]}
        </div>
      </section>
    </div>
  );
}
