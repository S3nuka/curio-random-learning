"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Clock,
  Trash2,
} from "lucide-react";
import type { Topic } from "@/types/database";
import { TransitionScreen } from "./TransitionScreen";
import { TopicArtworkBanner } from "./TopicArtworkBanner";

interface SavedQueueViewProps {
  savedTopics: Topic[];
  hasActiveTopic: boolean;
  onPromoted: () => Promise<void>;
  onRemoved: () => Promise<void>;
  onGoToDiscover: () => void;
}

export function SavedQueueView({
  savedTopics,
  hasActiveTopic,
  onPromoted,
  onRemoved,
  onGoToDiscover,
}: SavedQueueViewProps) {
  const [activatingTopic, setActivatingTopic] = useState<Topic | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleStartSaved = async (topic: Topic) => {
    if (hasActiveTopic) {
      setError(
        "Finish or drop your current Active Focus topic before starting a saved one."
      );
      return;
    }

    setActivatingTopic(topic);
    setError(null);
    try {
      const res = await fetch("/api/topics/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ savedTopicId: topic.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not start this saved topic.");
      }
      await onPromoted();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start saved topic."
      );
      setActivatingTopic(null);
    }
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    setError(null);
    try {
      await fetch(`/api/topics/save?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      await onRemoved();
    } finally {
      setRemovingId(null);
    }
  };

  if (activatingTopic) {
    return (
      <TransitionScreen
        variant="building"
        topicTitle={activatingTopic.title}
      />
    );
  }

  return (
    <div className="w-full max-w-[1220px] mx-auto px-4 sm:px-7 py-6 sm:py-8 space-y-6 pb-20">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.025em] text-[var(--ink-primary)]">
            Saved Queue
          </h1>
          <p className="text-[14.5px] text-[var(--ink-secondary)] mt-1">
            Interesting topics you bookmarked while rolling — jump into any of them whenever your focus slot is open.
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[12.5px] font-bold text-[var(--ink-secondary)]">
          {savedTopics.length} {savedTopics.length === 1 ? "Topic" : "Topics"} Saved
        </span>
      </section>

      {error && (
        <div className="rounded-xl px-4 py-3 bg-[var(--accent-amber-soft)] border border-[var(--accent-amber-border)] text-[var(--accent-amber-text)] text-[13.5px] font-semibold">
          {error}
        </div>
      )}

      {savedTopics.length === 0 ? (
        <div className="bento-card rounded-2xl py-16 px-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-amber-soft)] text-[var(--accent-amber)] flex items-center justify-center mx-auto">
            <Bookmark className="w-6 h-6" />
          </div>
          <h2 className="text-[20px] font-bold">Your Saved Queue is empty</h2>
          <p className="text-[14px] text-[var(--ink-secondary)] max-w-md mx-auto">
            Next time you roll a fascinating topic you want to learn later, click <strong>Save for Later</strong> on Discover and it will wait safely right here.
          </p>
          <button
            type="button"
            onClick={onGoToDiscover}
            className="tactile-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13.5px] font-bold cursor-pointer"
          >
            Explore Discover
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {savedTopics.map((topic) => {
            return (
              <article
                key={topic.id}
                className="bento-card bento-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <TopicArtworkBanner
                    title={topic.title}
                    category={topic.category}
                    imageUrl={topic.image_url}
                    compact
                    className="h-[130px]"
                  >
                    <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[10.5px] font-bold uppercase tracking-wide">
                        {topic.category}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 text-white/90 text-[11px] font-semibold">
                        <Clock className="w-3 h-3" />
                        {topic.study_time}
                      </span>
                    </div>
                  </TopicArtworkBanner>

                  <div className="p-5 space-y-2">
                    <h2 className="font-editorial text-[25px] leading-[1.18] text-[var(--ink-primary)]">
                      {topic.title}
                    </h2>
                    <p className="text-[13.5px] leading-[20px] text-[var(--ink-secondary)] line-clamp-3">
                      {topic.teaser}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void handleStartSaved(topic)}
                    className="tactile-primary flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white text-[13px] font-bold cursor-pointer"
                  >
                    <span>Study Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={removingId === topic.id}
                    onClick={() => void handleRemove(topic.id)}
                    aria-label={`Remove ${topic.title}`}
                    title="Remove from Saved Queue"
                    className="p-2.5 rounded-xl border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:text-[var(--accent-error)] hover:bg-[var(--accent-error-soft)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
