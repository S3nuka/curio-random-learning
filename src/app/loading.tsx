import { Sparkles } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--ink-primary)] p-6">
      <div className="flex flex-col items-center gap-4">
        <div className="relative flex items-center justify-center w-16 h-16">
          <div className="absolute inset-0 rounded-full border border-dashed border-[var(--accent-primary)]/50 animate-spin-slow" />
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>
        <p className="text-[13.5px] font-semibold text-[var(--ink-secondary)]">
          Loading your learning studio...
        </p>
      </div>
    </div>
  );
}
