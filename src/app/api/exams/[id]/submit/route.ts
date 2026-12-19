import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SubmitExamSchema = z.object({
  answers: z.record(z.string().uuid(), z.number().int().min(0).max(3)),
});

const PASS_MARK_PERCENT = 80;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: examId } = await context.params;
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase is not configured yet." },
        { status: 503 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = SubmitExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please select an answer for every question before submitting." },
        { status: 400 }
      );
    }

    const { data: exam, error: examError } = await supabase
      .from("exams")
      .select("*")
      .eq("id", examId)
      .eq("user_id", user.id)
      .single();

    if (examError || !exam) {
      return NextResponse.json({ error: "Exam not found." }, { status: 404 });
    }

    const { data: questions, error: qError } = await supabase
      .from("questions")
      .select("*")
      .eq("exam_id", examId)
      .eq("user_id", user.id)
      .order("order_index", { ascending: true });

    if (qError || !questions || questions.length === 0) {
      return NextResponse.json(
        { error: "Exam questions not found." },
        { status: 404 }
      );
    }

    // If already submitted, return stored graded result idempotently
    if (exam.status === "submitted") {
      return NextResponse.json({ exam, questions });
    }

    // Reject if this exam was abandoned
    if (exam.submitted_at !== null) {
      return NextResponse.json(
        { error: "This exam attempt was ended. Please start a new exam with fresh questions." },
        { status: 409 }
      );
    }

    const answers = parsed.data.answers;
    let correctCount = 0;

    const gradedUpdates = questions.map((q) => {
      const selected = answers[q.id];
      const selectedIndex =
        typeof selected === "number" ? selected : null;
      const isCorrect = selectedIndex === q.correct_index;
      if (isCorrect) correctCount += 1;

      return {
        id: q.id as string,
        selected_index: selectedIndex,
        is_correct: isCorrect,
      };
    });

    const totalQuestions = questions.length;
    const scorePercent = Math.round((correctCount / totalQuestions) * 100);
    const passed = scorePercent >= PASS_MARK_PERCENT;
    const now = new Date().toISOString();

    // Update each question's selected_index & is_correct
    await Promise.all(
      gradedUpdates.map((u) =>
        supabase
          .from("questions")
          .update({
            selected_index: u.selected_index,
            is_correct: u.is_correct,
          })
          .eq("id", u.id)
          .eq("user_id", user.id)
      )
    );

    // Update exam summary
    const { data: updatedExam, error: updateExamError } = await supabase
      .from("exams")
      .update({
        status: "submitted",
        correct_count: correctCount,
        total_questions: totalQuestions,
        score_percent: scorePercent,
        passed,
        submitted_at: now,
      })
      .eq("id", examId)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateExamError || !updatedExam) {
      return NextResponse.json(
        { error: "Failed to save exam score." },
        { status: 500 }
      );
    }

    // Update topic best_score and transition to completed if passed >= 80%
    const { data: topic } = await supabase
      .from("topics")
      .select("best_score, status")
      .eq("id", exam.topic_id)
      .eq("user_id", user.id)
      .single();

    const nextBestScore = Math.max(topic?.best_score ?? 0, scorePercent);
    const topicUpdates: Record<string, unknown> = {
      best_score: nextBestScore,
    };

    if (passed && topic?.status === "active") {
      topicUpdates.status = "completed";
      topicUpdates.completed_at = now;
    }

    await supabase
      .from("topics")
      .update(topicUpdates)
      .eq("id", exam.topic_id)
      .eq("user_id", user.id);

    // Reload graded questions in order
    const { data: gradedQuestions } = await supabase
      .from("questions")
      .select("*")
      .eq("exam_id", examId)
      .eq("user_id", user.id)
      .order("order_index", { ascending: true });

    return NextResponse.json({
      exam: updatedExam,
      questions: gradedQuestions ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to submit exam.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
