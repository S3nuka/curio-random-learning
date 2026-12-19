import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateAdaptiveExam } from "@/lib/gemini";

const StartExamSchema = z.object({
  topicId: z.string().uuid(),
});

export async function POST(request: Request) {
  try {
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
    const parsed = StartExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid topicId." }, { status: 400 });
    }

    const { topicId } = parsed.data;

    // Verify ownership and active status
    const { data: topic, error: topicError } = await supabase
      .from("topics")
      .select("*")
      .eq("id", topicId)
      .eq("user_id", user.id)
      .single();

    if (topicError || !topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    if (topic.status !== "active") {
      return NextResponse.json(
        { error: "Exams can only be started for your currently active topic." },
        { status: 400 }
      );
    }

    // Abandon any previous unsubmitted in-progress exams for this topic so an old exam can never be resumed
    await supabase
      .from("exams")
      .update({ submitted_at: new Date().toISOString() })
      .eq("topic_id", topicId)
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .is("submitted_at", null);

    // Load prior submitted attempts, ALL prior questions (including abandoned attempts!), and sources
    const [{ data: priorSubmittedExams }, { data: priorQuestions }, { data: sources }] =
      await Promise.all([
        supabase
          .from("exams")
          .select("id")
          .eq("topic_id", topicId)
          .eq("user_id", user.id)
          .eq("status", "submitted"),
        supabase
          .from("questions")
          .select("question_text, concept_tag")
          .eq("topic_id", topicId)
          .eq("user_id", user.id),
        supabase
          .from("sources")
          .select("title, description, channel_or_site")
          .eq("topic_id", topicId)
          .eq("user_id", user.id),
      ]);

    const attemptNumber = (priorSubmittedExams?.length ?? 0) + 1;

    const generatedQuestions = await generateAdaptiveExam({
      title: topic.title,
      category: topic.category,
      wikiExtract: topic.wiki_extract || topic.teaser,
      sourceSummaries: (sources ?? []).map(
        (s) => `- ${s.title} (${s.channel_or_site ?? "source"}): ${s.description ?? ""}`
      ),
      previousQuestions: (priorQuestions ?? []).map((q) => ({
        question_text: q.question_text as string,
        concept_tag: q.concept_tag as string,
      })),
      attemptNumber,
    });

    const { data: exam, error: examError } = await supabase
      .from("exams")
      .insert({
        topic_id: topicId,
        user_id: user.id,
        attempt_number: attemptNumber,
        status: "in_progress",
        total_questions: generatedQuestions.length,
      })
      .select("id")
      .single();

    if (examError || !exam) {
      return NextResponse.json(
        { error: examError?.message || "Failed to create exam record." },
        { status: 500 }
      );
    }

    const { error: questionsError } = await supabase.from("questions").insert(
      generatedQuestions.map((q, index) => ({
        exam_id: exam.id,
        topic_id: topicId,
        user_id: user.id,
        order_index: index,
        question_text: q.question_text,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
        concept_tag: q.concept_tag,
      }))
    );

    if (questionsError) {
      await supabase.from("exams").delete().eq("id", exam.id);
      return NextResponse.json(
        { error: questionsError.message || "Failed to save exam questions." },
        { status: 500 }
      );
    }

    return NextResponse.json({ examId: exam.id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to start exam.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
