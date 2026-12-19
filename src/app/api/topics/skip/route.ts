import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SkipTopicSchema = z.object({
  title: z.string().min(1).max(250),
  wiki_page_id: z.number().int().positive(),
  wiki_url: z.string().url().optional(),
  category: z.string().max(80).optional(),
  teaser: z.string().max(1000).optional(),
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
    const parsed = SkipTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid skip payload." }, { status: 400 });
    }

    await supabase.from("topics").insert({
      user_id: user.id,
      title: parsed.data.title,
      wiki_page_id: parsed.data.wiki_page_id,
      wiki_url: parsed.data.wiki_url ?? null,
      category: parsed.data.category ?? "General Knowledge",
      teaser: parsed.data.teaser ?? "",
      status: "skipped",
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to skip topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
