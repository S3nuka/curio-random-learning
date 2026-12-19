"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Edit3, Loader2 } from "lucide-react";

interface ArchiveTopicNotesProps {
  topicId: string;
  initialNotes: string;
}

export function ArchiveTopicNotes({
  topicId,
  initialNotes,
}: ArchiveTopicNotesProps) {
  const [notes, setNotes] = useState(initialNotes);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    setSaveState("saving");
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/topics/${topicId}`, {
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
  }, [notes, topicId]);

  return (
    <div className="editorial-card rounded-2xl p-6">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-[var(--ink-secondary)]" />
          <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
            Saved Study Notes
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--ink-muted)]">
          {saveState === "saving" ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              Saving...
            </>
          ) : saveState === "error" ? (
            <span className="text-[var(--accent-error)]">Save failed</span>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Synced
            </>
          )}
        </span>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        rows={8}
        placeholder="Add or refine your notes on this topic anytime..."
        className="w-full rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3.5 text-[14px] leading-[22px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] resize-y transition-all"
      />
    </div>
  );
}
