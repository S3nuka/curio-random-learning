import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ExamRunner } from "@/components/ExamRunner";
import type { Exam, ExamQuestion, Topic } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const { examId } = await params;
  const supabase = await createClient();
  if (!supabase) {
    redirect("/");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login");
  }

  const { data: exam } = await supabase
    .from("exams")
    .select("*")
    .eq("id", examId)
    .eq("user_id", user.id)
    .single<Exam>();

  if (!exam) {
    notFound();
  }

  // Abandoned exam attempts cannot be resumed — send user back to Study Hub to start a fresh exam
  if (exam.status === "in_progress" && exam.submitted_at !== null) {
    redirect("/");
  }

  const [{ data: topic }, { data: rawQuestions }] = await Promise.all([
    supabase
      .from("topics")
      .select("*")
      .eq("id", exam.topic_id)
      .eq("user_id", user.id)
      .single<Topic>(),
    supabase
      .from("questions")
      .select("*")
      .eq("exam_id", examId)
      .eq("user_id", user.id)
      .order("order_index", { ascending: true }),
  ]);

  if (!topic || !rawQuestions) {
    notFound();
  }

  // Strip answer key & explanations while exam is still in progress
  const safeQuestions: ExamQuestion[] = rawQuestions.map((q) => {
    const base: ExamQuestion = {
      id: q.id,
      exam_id: q.exam_id,
      topic_id: q.topic_id,
      user_id: q.user_id,
      order_index: q.order_index,
      question_text: q.question_text,
      options: q.options as string[],
      selected_index: q.selected_index,
      concept_tag: q.concept_tag,
      is_correct: q.is_correct,
    };

    if (exam.status === "submitted") {
      base.correct_index = q.correct_index;
      base.explanation = q.explanation;
    }

    return base;
  });

  return (
    <ExamRunner
      initialExam={exam}
      topic={topic}
      initialQuestions={safeQuestions}
    />
  );
}
