import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  DomainProgress,
  Exam,
  HeatmapDay,
  StudySource,
  Topic,
  UserStats,
} from "@/types/database";

const MEMORY_CHECK_DAYS = 7;

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isMemoryCheckDue(topic: Topic): boolean {
  if (topic.status !== "completed") return false;
  const anchor = topic.last_reviewed_at || topic.completed_at;
  if (!anchor) return false;
  const days = (Date.now() - new Date(anchor).getTime()) / (1000 * 60 * 60 * 24);
  return days >= MEMORY_CHECK_DAYS;
}

export function getDaysSinceReview(topic: Topic): number {
  const anchor = topic.last_reviewed_at || topic.completed_at;
  if (!anchor) return 0;
  return Math.max(
    0,
    Math.floor((Date.now() - new Date(anchor).getTime()) / (1000 * 60 * 60 * 24))
  );
}

function computeActivityMetrics(activityDates: string[]): {
  currentStreak: number;
  bestStreak: number;
  weekDaysActive: boolean[];
  heatmap: HeatmapDay[];
} {
  const countsByDay = new Map<string, number>();
  for (const iso of activityDates) {
    if (!iso) continue;
    const key = iso.slice(0, 10);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  // Last 56 days (8 weeks) heatmap
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const heatmap: HeatmapDay[] = [];
  for (let i = 55; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const key = toDateKey(d);
    heatmap.push({ date: key, count: countsByDay.get(key) ?? 0 });
  }

  // Current week Mon..Sun dots
  const dayOfWeek = (today.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(today);
  monday.setUTCDate(today.getUTCDate() - dayOfWeek);
  const weekDaysActive: boolean[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    weekDaysActive.push((countsByDay.get(toDateKey(d)) ?? 0) > 0);
  }

  // Current streak (consecutive days up to today or yesterday)
  let currentStreak = 0;
  const cursor = new Date(today);
  if ((countsByDay.get(toDateKey(cursor)) ?? 0) === 0) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  while ((countsByDay.get(toDateKey(cursor)) ?? 0) > 0) {
    currentStreak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  // Best streak across recorded activity days
  const sortedDays = Array.from(countsByDay.keys()).sort();
  let bestStreak = currentStreak;
  let running = 0;
  let prevTime: number | null = null;
  for (const day of sortedDays) {
    const t = new Date(`${day}T00:00:00Z`).getTime();
    if (prevTime !== null && t - prevTime === 86400000) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevTime = t;
  }

  return { currentStreak, bestStreak, weekDaysActive, heatmap };
}

export interface ActiveTopicBundle {
  topic: Topic;
  sources: StudySource[];
  exams: Exam[];
  missedConcepts: string[];
}

export interface ArchiveTopicItem extends Topic {
  attempt_count: number;
  memory_due: boolean;
  days_since_review: number;
}

export interface FullWorkspaceData {
  userEmail: string | null;
  activeBundle: ActiveTopicBundle | null;
  savedTopics: Topic[];
  archiveTopics: ArchiveTopicItem[];
  stats: UserStats;
}

/**
 * Loads the user's complete studio workspace in a single parallel batch
 * so switching between Discover / Study Hub / Saved Queue / Archive is instant.
 */
export async function getFullWorkspaceData(
  supabase: SupabaseClient,
  userId: string,
  userEmail: string | null
): Promise<FullWorkspaceData> {
  const [{ data: allTopics }, { data: submittedExams }] = await Promise.all([
    supabase
      .from("topics")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["active", "completed", "saved"])
      .order("updated_at", { ascending: false }),
    supabase
      .from("exams")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "submitted")
      .order("attempt_number", { ascending: false }),
  ]);

  const topicList = (allTopics ?? []) as Topic[];
  const examList = (submittedExams ?? []) as Exam[];

  const activeTopic = topicList.find((t) => t.status === "active") ?? null;
  const savedTopics = topicList.filter((t) => t.status === "saved");
  const completedTopics = topicList
    .filter((t) => t.status === "completed")
    .sort((a, b) =>
      (b.completed_at || b.updated_at).localeCompare(a.completed_at || a.updated_at)
    );

  // Build Active Topic Bundle if present
  let activeBundle: ActiveTopicBundle | null = null;
  if (activeTopic) {
    const activeExams = examList.filter((e) => e.topic_id === activeTopic.id);
    const latestSubmitted = activeExams[0] ?? null;

    const [{ data: sources }, missedResult] = await Promise.all([
      supabase
        .from("sources")
        .select("*")
        .eq("topic_id", activeTopic.id)
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      latestSubmitted && !latestSubmitted.passed
        ? supabase
            .from("questions")
            .select("concept_tag")
            .eq("exam_id", latestSubmitted.id)
            .eq("is_correct", false)
        : Promise.resolve({ data: [] as Array<{ concept_tag: string }> }),
    ]);

    const missedConcepts = Array.from(
      new Set(
        (missedResult.data ?? [])
          .map((row) => row.concept_tag as string)
          .filter(Boolean)
      )
    ).slice(0, 4);

    activeBundle = {
      topic: activeTopic,
      sources: (sources ?? []) as StudySource[],
      exams: activeExams,
      missedConcepts,
    };
  }

  // Attempt counts per topic
  const attemptCounts = new Map<string, number>();
  for (const exam of examList) {
    attemptCounts.set(exam.topic_id, (attemptCounts.get(exam.topic_id) ?? 0) + 1);
  }

  const archiveTopics: ArchiveTopicItem[] = completedTopics.map((t) => ({
    ...t,
    attempt_count: attemptCounts.get(t.id) ?? 1,
    memory_due: isMemoryCheckDue(t),
    days_since_review: getDaysSinceReview(t),
  }));

  // Domain mastery breakdown
  const domainMap = new Map<string, { count: number; scoreSum: number }>();
  for (const t of completedTopics) {
    const prev = domainMap.get(t.category) ?? { count: 0, scoreSum: 0 };
    domainMap.set(t.category, {
      count: prev.count + 1,
      scoreSum: prev.scoreSum + (t.best_score ?? 80),
    });
  }
  const domainProgress: DomainProgress[] = Array.from(domainMap.entries())
    .map(([category, info]) => ({
      category,
      count: info.count,
      avgScore: Math.round(info.scoreSum / info.count),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Overall stats + streaks + heatmap
  const scores = completedTopics
    .map((t) => t.best_score)
    .filter((s): s is number => typeof s === "number");

  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((sum, val) => sum + val, 0) / scores.length)
      : null;

  const passedFirstTryTopicIds = new Set(
    examList
      .filter((e) => e.passed && e.attempt_number === 1)
      .map((e) => e.topic_id)
  );

  const firstTryPassRate =
    completedTopics.length > 0
      ? Math.round((passedFirstTryTopicIds.size / completedTopics.length) * 100)
      : null;

  // Combine activity timestamps from topic starts, completions, reviews, and exams
  const activityDates: string[] = [
    ...topicList.map((t) => t.created_at),
    ...completedTopics.map((t) => t.completed_at || t.updated_at),
    ...completedTopics
      .map((t) => t.last_reviewed_at)
      .filter((d): d is string => Boolean(d)),
    ...examList
      .map((e) => e.submitted_at || e.created_at)
      .filter((d): d is string => Boolean(d)),
  ];

  const { currentStreak, bestStreak, weekDaysActive, heatmap } =
    computeActivityMetrics(activityDates);

  const memoryDueCount = archiveTopics.filter((t) => t.memory_due).length;

  return {
    userEmail,
    activeBundle,
    savedTopics,
    archiveTopics,
    stats: {
      topicsMastered: completedTopics.length,
      avgScore,
      firstTryPassRate,
      totalExams: examList.length,
      savedCount: savedTopics.length,
      currentStreak,
      bestStreak,
      weekDaysActive,
      heatmap,
      domainProgress,
      memoryDueCount,
    },
  };
}
