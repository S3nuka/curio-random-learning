import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SaveTopicSchema = z.object({
  title: z.string().min(1).max(250),
  wiki_page_id: z.number().int().positive(),
  wiki_url: z.string().url(),
  wiki_extract: z.string().min(10),
  image_url: z.string().url().nullable().optional(),
  category: z.string().min(1).max(80),
  teaser: z.string().min(1).max(1000),
  study_time: z.string().min(1).max(60),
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
    const parsed = SaveTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid topic payload." }, { status: 400 });
    }

    const input = parsed.data;
    const { data, error } = await supabase
      .from("topics")
      .insert({
        user_id: user.id,
        title: input.title,
        wiki_page_id: input.wiki_page_id,
        wiki_url: input.wiki_url,
        wiki_extract: input.wiki_extract,
        image_url: input.image_url ?? null,
        category: input.category,
        teaser: input.teaser,
        study_time: input.study_time,
        status: "saved",
        notes: "",
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        {
          error:
            error.message.includes("topics_status_check") ||
            error.message.includes("column")
              ? "Please run supabase/upgrade_v2.sql in Supabase SQL Editor to enable Save for Later."
              : error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ topic: data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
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

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing topic id" }, { status: 400 });
    }

    await supabase
      .from("topics")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .eq("status", "saved");

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to remove saved topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
