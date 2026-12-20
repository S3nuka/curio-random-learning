import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchQualityRandomTopic } from "@/lib/wikipedia";
import { generateTopicPitch } from "@/lib/gemini";
import { CATEGORY_OPTIONS } from "@/lib/categories";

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

    let categoryId = "random";
    try {
      const body = (await request.json()) as { category?: string };
      if (typeof body?.category === "string" && body.category.trim()) {
        categoryId = body.category.trim();
      }
    } catch {
      // Empty body defaults to random
    }

    const categoryMeta = CATEGORY_OPTIONS.find((c) => c.id === categoryId);

    // Load previously seen Wikipedia page IDs so we never repeat accepted, saved, completed, or skipped topics
    const { data: seenRows } = await supabase
      .from("topics")
      .select("wiki_page_id")
      .eq("user_id", user.id)
      .not("wiki_page_id", "is", null);

    const excludeIds = new Set<number>(
      (seenRows ?? [])
        .map((row) => Number(row.wiki_page_id))
        .filter((n) => Number.isFinite(n))
    );

    const candidate = await fetchQualityRandomTopic(excludeIds, categoryId);
    const pitch = await generateTopicPitch(
      candidate.title,
      candidate.extract,
      categoryId !== "random" ? categoryMeta?.shortLabel : undefined
    );

    return NextResponse.json({
      candidate: {
        title: candidate.title,
        wiki_page_id: candidate.pageid,
        wiki_url: candidate.url,
        wiki_extract: candidate.extract,
        image_url: candidate.imageUrl,
        category: pitch.category,
        teaser: pitch.teaser,
        learning_outcomes: pitch.learning_outcomes,
        study_time: pitch.study_time,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to roll a random topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
