export type TopicStatus = "active" | "completed" | "skipped" | "dropped" | "saved";

export type SourceType = "wiki" | "article" | "video";

export interface RoadmapConcept {
  title: string;
  summary: string;
}

export interface RoadmapTerm {
  term: string;
  definition: string;
}

export interface StudyRoadmap {
  key_concepts: RoadmapConcept[];
  core_terms: RoadmapTerm[];
  guiding_questions: string[];
}

export interface Flashcard {
  front: string;
  back: string;
  hint: string;
}

export interface Topic {
  id: string;
  user_id: string;
  title: string;
  wiki_page_id: number | null;
  category: string;
  teaser: string;
  study_time: string;
  wiki_url: string | null;
  wiki_extract: string | null;
  image_url?: string | null;
  study_roadmap?: StudyRoadmap | null;
  flashcards?: Flashcard[] | null;
  status: TopicStatus;
  notes: string;
  best_score: number | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  last_reviewed_at?: string | null;
}

export interface StudySource {
  id: string;
  topic_id: string;
  user_id: string;
  title: string;
  url: string;
  source_type: SourceType;
  description: string | null;
  channel_or_site: string | null;
  thumbnail_url: string | null;
  duration: string | null;
  created_at: string;
}

export interface Exam {
  id: string;
  topic_id: string;
  user_id: string;
  attempt_number: number;
  status: "in_progress" | "submitted";
  correct_count: number | null;
  total_questions: number;
  score_percent: number | null;
  passed: boolean | null;
  created_at: string;
  submitted_at: string | null;
}

export interface ExamQuestion {
  id: string;
  exam_id: string;
  topic_id: string;
  user_id: string;
  order_index: number;
  question_text: string;
  options: string[];
  correct_index?: number;
  selected_index: number | null;
  explanation?: string;
  concept_tag: string;
  is_correct: boolean | null;
}

export interface RolledCandidate {
  title: string;
  wiki_page_id: number;
  wiki_url: string;
  wiki_extract: string;
  image_url: string | null;
  category: string;
  teaser: string;
  learning_outcomes?: string[];
  study_time: string;
}

export interface HeatmapDay {
  date: string; // YYYY-MM-DD
  count: number;
}

export interface DomainProgress {
  category: string;
  count: number;
  avgScore: number;
}

export interface UserStats {
  topicsMastered: number;
  avgScore: number | null;
  firstTryPassRate: number | null;
  totalExams: number;
  savedCount: number;
  currentStreak: number;
  bestStreak: number;
  weekDaysActive: boolean[]; // Mon..Sun of current week
  heatmap: HeatmapDay[]; // Last 56 days (8 weeks)
  domainProgress: DomainProgress[];
  memoryDueCount: number;
}

export interface MemoryCheckQuestion {
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
}
