import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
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

    // Mark an unsubmitted in-progress exam as abandoned via submitted_at
    // Its questions stay stored so future exams never repeat them.
    await supabase
      .from("exams")
      .update({ submitted_at: new Date().toISOString() })
      .eq("id", examId)
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .is("submitted_at", null);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to end exam attempt.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
