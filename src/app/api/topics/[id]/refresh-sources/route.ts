import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { fetchWikipediaStudyCandidates } from "@/lib/wikipedia";
import { searchYouTubeExplainers } from "@/lib/youtube";
import { curateStudySources, type CuratedSourceInput } from "@/lib/gemini";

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
      .select("*")
      .eq("id", topicId)
      .eq("user_id", user.id)
      .single();

    if (!topic) {
      return NextResponse.json({ error: "Topic not found." }, { status: 404 });
    }

    const wikiUrl =
      topic.wiki_url ||
      `https://en.wikipedia.org/wiki/${encodeURIComponent(
        topic.title.replace(/ /g, "_")
      )}`;

    const [studyCandidates, ytVideos] = await Promise.all([
      fetchWikipediaStudyCandidates(topic.title),
      searchYouTubeExplainers(topic.title, topic.category),
    ]);

    const geminiSources = await curateStudySources({
      title: topic.title,
      category: topic.category,
      wikiUrl,
      wikiExtract: topic.wiki_extract || topic.teaser,
      externalLinks: studyCandidates.externalLinks,
      relatedArticles: studyCandidates.relatedArticles,
      needVideos: ytVideos.length === 0,
    });

    const allSources: CuratedSourceInput[] = [
      {
        title: topic.title,
        url: wikiUrl,
        source_type: "wiki",
        description: (topic.wiki_extract || topic.teaser).slice(0, 260),
        channel_or_site: "en.wikipedia.org",
        thumbnail_url: null,
        duration: "10–15 min read",
      },
      ...geminiSources.filter((s) => s.source_type === "article"),
      ...ytVideos.map((v) => ({
        title: v.title,
        url: v.url,
        source_type: "video" as const,
        description: v.description || `Video explainer on ${topic.title}`,
        channel_or_site: v.channel_or_site,
        thumbnail_url: v.thumbnail_url,
        duration: v.duration,
      })),
      ...(ytVideos.length === 0
        ? geminiSources.filter((s) => s.source_type === "video")
        : []),
    ];

    // Replace old unverified sources with freshly live-verified HTTPS sources
    await supabase
      .from("sources")
      .delete()
      .eq("topic_id", topicId)
      .eq("user_id", user.id);

    const { data: savedSources, error } = await supabase
      .from("sources")
      .insert(
        allSources.map((src) => ({
          topic_id: topicId,
          user_id: user.id,
          ...src,
        }))
      )
      .select("*");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ sources: savedSources ?? [] });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to refresh sources.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
