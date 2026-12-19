import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const UpdateTopicSchema = z.object({
  notes: z.string().max(25000).optional(),
  action: z.enum(["drop"]).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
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
    const parsed = UpdateTopicSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update payload." }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof parsed.data.notes === "string") {
      updates.notes = parsed.data.notes;
    }
    if (parsed.data.action === "drop") {
      updates.status = "dropped";
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("topics")
      .update(updates)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Failed to update topic." },
        { status: 500 }
      );
    }

    return NextResponse.json({ topic: data });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
