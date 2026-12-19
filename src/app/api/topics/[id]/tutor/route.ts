import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { answerTutorQuestion } from "@/lib/gemini";

const TutorRequestSchema = z.object({
  question: z.string().min(2).max(600),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1500),
      })
    )
    .max(12)
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: topicId } = await context.params;
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json({ error: "Not configured" }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = TutorRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a question (2–600 characters)." },
        { status: 400 }
      );
    }

    const { data: topic } = await supabase
      .from("topics")
      .select("title, category, wiki_extract, teaser, status")
      .eq("id", topicId)
      .eq("user_id", user.id)
      .single();

    if (!topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    const result = await answerTutorQuestion({
      title: topic.title,
      category: topic.category,
      wikiExtract: topic.wiki_extract || topic.teaser,
      question: parsed.data.question,
      history: parsed.data.history ?? [],
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Tutor could not respond.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
