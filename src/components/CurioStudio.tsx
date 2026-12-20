"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FullWorkspaceData } from "@/lib/queries";
import type { RolledCandidate } from "@/types/database";
import { Sidebar, type StudioTab } from "./Sidebar";
import { DiscoverBento } from "./DiscoverBento";
import { StudyWorkspace } from "./StudyWorkspace";
import { SavedQueueView } from "./SavedQueueView";
import { ArchiveClient } from "./ArchiveClient";

interface CurioStudioProps {
  initialData: FullWorkspaceData;
  initialTab?: StudioTab;
}

const TAB_TO_PATH: Record<StudioTab, string> = {
  discover: "/",
  saved: "/saved",
  archive: "/archive",
};

const STORAGE_KEY = "curio-last-rolled-v2";

export function CurioStudio({
  initialData,
  initialTab = "discover",
}: CurioStudioProps) {
  const [data, setData] = useState<FullWorkspaceData>(initialData);
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);

  // Lifted Discover roller state so switching tabs OR refreshing preserves your rolled topic
  const [selectedCategory, setSelectedCategory] = useState("random");
  const [candidate, setCandidate] = useState<RolledCandidate | null>(null);
  const [rolling, setRolling] = useState<boolean>(!initialData.activeBundle);
  const [rollError, setRollError] = useState<string | null>(null);

  const rollAbortRef = useRef<AbortController | null>(null);
  const rollSeqRef = useRef(0);
  const initializedRollRef = useRef(false);

  const persistCandidate = useCallback(
    (nextCandidate: RolledCandidate | null, categoryId: string) => {
      try {
        if (nextCandidate) {
          sessionStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ candidate: nextCandidate, category: categoryId })
          );
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
        }
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const rollTopic = useCallback(
    async (categoryId: string) => {
      // Cancel any in-flight roll request so double-renders never overwrite the winner
      rollAbortRef.current?.abort();
      const controller = new AbortController();
      rollAbortRef.current = controller;
      const seq = ++rollSeqRef.current;

      setRolling(true);
      setRollError(null);

      try {
        const res = await fetch("/api/topics/roll", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ category: categoryId }),
          signal: controller.signal,
        });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload.error || "Could not roll a topic.");
        }
        if (seq !== rollSeqRef.current) return;

        setCandidate(payload.candidate);
        persistCandidate(payload.candidate, categoryId);
      } catch (err) {
        if (controller.signal.aborted || seq !== rollSeqRef.current) return;
        setRollError(
          err instanceof Error ? err.message : "Could not load a random topic."
        );
      } finally {
        if (seq === rollSeqRef.current) {
          setRolling(false);
        }
      }
    },
    [persistCandidate]
  );

  // Hydrate previously rolled topic from sessionStorage on initial mount, or roll ONCE
  useEffect(() => {
    if (data.activeBundle) {
      setRolling(false);
      return;
    }
    if (initializedRollRef.current) return;
    initializedRollRef.current = true;

    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          candidate?: RolledCandidate;
          category?: string;
        };
        if (parsed?.candidate?.title && parsed?.candidate?.wiki_page_id) {
          setSelectedCategory(parsed.category || "random");
          setCandidate(parsed.candidate);
          setRolling(false);
          return;
        }
      }
    } catch {
      // Ignore malformed sessionStorage
    }

    void rollTopic("random");
  }, [data.activeBundle, rollTopic]);

  const handleSelectCategory = useCallback(
    (categoryId: string) => {
      if (categoryId === selectedCategory && candidate && !rolling) return;
      setSelectedCategory(categoryId);
      void rollTopic(categoryId);
    },
    [selectedCategory, candidate, rolling, rollTopic]
  );

  // 0ms instant navigation between Discover / Study Studio, Saved Queue, and Mastery Archive
  const handleSelectTab = useCallback((tab: StudioTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const targetPath = TAB_TO_PATH[tab];
      if (window.location.pathname !== targetPath) {
        window.history.replaceState(null, "", targetPath);
      }
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (res.ok) {
        const fresh = (await res.json()) as FullWorkspaceData;
        setData(fresh);
        if (!fresh.activeBundle && !candidate) {
          initializedRollRef.current = false;
        }
      }
    } catch {
      // Keep current hydrated state if offline
    }
  }, [candidate]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hasActiveTopic={Boolean(data.activeBundle)}
        userEmail={data.userEmail}
        stats={data.stats}
      />

      <main className="flex-1 min-w-0">
        {activeTab === "discover" &&
          (data.activeBundle ? (
            <StudyWorkspace
              key={data.activeBundle.topic.id}
              bundle={data.activeBundle}
              onSourcesRefreshed={refreshWorkspace}
              onTopicDropped={async () => {
                persistCandidate(null, selectedCategory);
                setCandidate(null);
                await refreshWorkspace();
                void rollTopic(selectedCategory);
              }}
            />
          ) : (
            <DiscoverBento
              stats={data.stats}
              selectedCategory={selectedCategory}
              candidate={candidate}
              rolling={rolling}
              rollError={rollError}
              onSelectCategory={handleSelectCategory}
              onRollAgain={() => void rollTopic(selectedCategory)}
              onTopicAccepted={async () => {
                persistCandidate(null, selectedCategory);
                setCandidate(null);
                await refreshWorkspace();
              }}
              onTopicSaved={async () => {
                await refreshWorkspace();
                await rollTopic(selectedCategory);
              }}
              onJumpToArchive={() => handleSelectTab("archive")}
            />
          ))}

        {activeTab === "saved" && (
          <SavedQueueView
            savedTopics={data.savedTopics}
            hasActiveTopic={Boolean(data.activeBundle)}
            onPromoted={async () => {
              persistCandidate(null, selectedCategory);
              setCandidate(null);
              await refreshWorkspace();
              handleSelectTab("discover");
            }}
            onRemoved={async () => {
              await refreshWorkspace();
            }}
            onGoToDiscover={() => handleSelectTab("discover")}
          />
        )}

        {activeTab === "archive" && (
          <ArchiveClient
            topics={data.archiveTopics}
            stats={data.stats}
            onGoToDiscover={() => handleSelectTab("discover")}
            onMemoryCheckComplete={refreshWorkspace}
          />
        )}
      </main>
    </div>
  );
}
