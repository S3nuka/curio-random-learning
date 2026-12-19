import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateMemoryRefresher } from "@/lib/gemini";

export async function POST(
  _request: Request,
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

    const { data: topic } = await supabase
      .from("topics")
      .select("title, category, wiki_extract, teaser, notes")
      .eq("id", topicId)
      .eq("user_id", user.id)
      .eq("status", "completed")
      .single();

    if (!topic) {
      return NextResponse.json(
        { error: "Mastered topic not found." },
        { status: 404 }
      );
    }

    const questions = await generateMemoryRefresher({
      title: topic.title,
      category: topic.category,
      wikiExtract: topic.wiki_extract || topic.teaser,
      notes: topic.notes || "",
    });

    return NextResponse.json({ questions });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not generate memory check.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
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

    let correctCount = 0;
    let totalQuestions = 3;
    try {
      const body = (await request.json()) as {
        correctCount?: number;
        totalQuestions?: number;
      };
      if (typeof body.correctCount === "number") correctCount = body.correctCount;
      if (typeof body.totalQuestions === "number" && body.totalQuestions > 0) {
        totalQuestions = body.totalQuestions;
      }
    } catch {
      return NextResponse.json({ error: "Missing score payload." }, { status: 400 });
    }

    // Require at least 2/3 (67%) to refresh the Memory Shield
    const passed = correctCount / totalQuestions >= 2 / 3;
    if (!passed) {
      return NextResponse.json({ ok: true, refreshed: false });
    }

    const now = new Date().toISOString();
    await supabase
      .from("topics")
      .update({ last_reviewed_at: now })
      .eq("id", topicId)
      .eq("user_id", user.id);

    return NextResponse.json({ ok: true, refreshed: true, last_reviewed_at: now });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save memory check.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
