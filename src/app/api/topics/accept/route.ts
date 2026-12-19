import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  fetchWikipediaFullExtract,
  fetchWikipediaStudyCandidates,
} from "@/lib/wikipedia";
import { searchYouTubeExplainers } from "@/lib/youtube";
import {
  curateStudySources,
  generateStudyKitExtras,
  type CuratedSourceInput,
} from "@/lib/gemini";

const CandidateSchema = z.object({
  title: z.string().min(1).max(250),
  wiki_page_id: z.number().int().positive(),
  wiki_url: z.string().url(),
  wiki_extract: z.string().min(10),
  image_url: z.string().url().nullable().optional(),
  category: z.string().min(1).max(80),
  teaser: z.string().min(1).max(1000),
  study_time: z.string().min(1).max(60),
});

const AcceptPayloadSchema = z.union([
  z.object({ savedTopicId: z.string().uuid() }),
  CandidateSchema,
]);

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
    const parsed = AcceptPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid topic payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Enforce one active topic at a time
    const { data: existingActive } = await supabase
      .from("topics")
      .select("id, title")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (existingActive) {
      return NextResponse.json(
        {
          error: `You already have an active topic ("${existingActive.title}"). Pass or drop it before starting a new one.`,
        },
        { status: 409 }
      );
    }

    let topicTitle: string;
    let topicCategory: string;
    let topicTeaser: string;
    let topicStudyTime: string;
    let topicWikiUrl: string;
    let topicWikiExtract: string;
    let topicWikiPageId: number | null;
    let topicImageUrl: string | null = null;
    let promotedSavedId: string | null = null;

    if ("savedTopicId" in parsed.data) {
      const { data: savedRow, error: savedErr } = await supabase
        .from("topics")
        .select("*")
        .eq("id", parsed.data.savedTopicId)
        .eq("user_id", user.id)
        .eq("status", "saved")
        .single();

      if (savedErr || !savedRow) {
        return NextResponse.json(
          { error: "Saved topic not found." },
          { status: 404 }
        );
      }

      promotedSavedId = savedRow.id;
      topicTitle = savedRow.title;
      topicCategory = savedRow.category;
      topicTeaser = savedRow.teaser;
      topicStudyTime = savedRow.study_time || "20–30 min";
      topicWikiUrl =
        savedRow.wiki_url ||
        `https://en.wikipedia.org/wiki/${encodeURIComponent(
          savedRow.title.replace(/ /g, "_")
        )}`;
      topicWikiExtract = savedRow.wiki_extract || savedRow.teaser;
      topicWikiPageId = savedRow.wiki_page_id;
      topicImageUrl = savedRow.image_url ?? null;
    } else {
      topicTitle = parsed.data.title;
      topicCategory = parsed.data.category;
      topicTeaser = parsed.data.teaser;
      topicStudyTime = parsed.data.study_time;
      topicWikiUrl = parsed.data.wiki_url;
      topicWikiExtract = parsed.data.wiki_extract;
      topicWikiPageId = parsed.data.wiki_page_id;
      topicImageUrl = parsed.data.image_url ?? null;
    }

    // Fetch deep Wikipedia extract, verified study links, and optional YouTube videos in parallel
    const [fullExtract, studyCandidates, ytVideos] = await Promise.all([
      fetchWikipediaFullExtract(topicTitle),
      fetchWikipediaStudyCandidates(topicTitle),
      searchYouTubeExplainers(topicTitle, topicCategory),
    ]);

    const richExtract = fullExtract || topicWikiExtract;

    // Run source curation AND AI Study Roadmap + 5 Warm-Up Flashcards in parallel!
    const [geminiSources, kitExtras] = await Promise.all([
      curateStudySources({
        title: topicTitle,
        category: topicCategory,
        wikiUrl: topicWikiUrl,
        wikiExtract: richExtract,
        externalLinks: studyCandidates.externalLinks,
        relatedArticles: studyCandidates.relatedArticles,
        needVideos: ytVideos.length === 0,
      }),
      generateStudyKitExtras({
        title: topicTitle,
        category: topicCategory,
        wikiExtract: richExtract,
      }),
    ]);

    let topic;
    if (promotedSavedId) {
      const updatePayload: Record<string, unknown> = {
        status: "active",
        wiki_extract: richExtract,
        study_roadmap: kitExtras?.roadmap ?? null,
        flashcards: kitExtras?.flashcards ?? null,
      };
      const { data: updated, error: updErr } = await supabase
        .from("topics")
        .update(updatePayload)
        .eq("id", promotedSavedId)
        .eq("user_id", user.id)
        .select("*")
        .single();

      if (updErr || !updated) {
        return NextResponse.json(
          { error: updErr?.message || "Failed to activate saved topic." },
          { status: 500 }
        );
      }
      topic = updated;
    } else {
      // Insert active topic (with graceful fallback if v2 columns haven't been added yet)
      let insertResult = await supabase
        .from("topics")
        .insert({
          user_id: user.id,
          title: topicTitle,
          wiki_page_id: topicWikiPageId,
          category: topicCategory,
          teaser: topicTeaser,
          study_time: topicStudyTime,
          wiki_url: topicWikiUrl,
          wiki_extract: richExtract,
          image_url: topicImageUrl,
          study_roadmap: kitExtras?.roadmap ?? null,
          flashcards: kitExtras?.flashcards ?? null,
          status: "active",
          notes: "",
        })
        .select("*")
        .single();

      if (insertResult.error && insertResult.error.message.includes("column")) {
        insertResult = await supabase
          .from("topics")
          .insert({
            user_id: user.id,
            title: topicTitle,
            wiki_page_id: topicWikiPageId,
            category: topicCategory,
            teaser: topicTeaser,
            study_time: topicStudyTime,
            wiki_url: topicWikiUrl,
            wiki_extract: richExtract,
            status: "active",
            notes: "",
          })
          .select("*")
          .single();
      }

      if (insertResult.error || !insertResult.data) {
        return NextResponse.json(
          {
            error:
              insertResult.error?.message || "Failed to save active topic.",
          },
          { status: 500 }
        );
      }
      topic = insertResult.data;
    }

    const allSources: CuratedSourceInput[] = [
      {
        title: topicTitle,
        url: topicWikiUrl,
        source_type: "wiki",
        description: topicWikiExtract.slice(0, 260),
        channel_or_site: "en.wikipedia.org",
        thumbnail_url: null,
        duration: "10–15 min read",
      },
      ...geminiSources.filter((s) => s.source_type === "article"),
      ...ytVideos.map((v) => ({
        title: v.title,
        url: v.url,
        source_type: "video" as const,
        description: v.description || `Video explainer on ${topicTitle}`,
        channel_or_site: v.channel_or_site,
        thumbnail_url: v.thumbnail_url,
        duration: v.duration,
      })),
      ...(ytVideos.length === 0
        ? geminiSources.filter((s) => s.source_type === "video")
        : []),
    ];

    const { data: savedSources } = await supabase
      .from("sources")
      .insert(
        allSources.map((src) => ({
          topic_id: topic.id,
          user_id: user.id,
          ...src,
        }))
      )
      .select("*");

    return NextResponse.json({
      topic,
      sources: savedSources ?? [],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to accept topic.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
