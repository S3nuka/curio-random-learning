export interface YouTubeVideoResult {
  title: string;
  url: string;
  channel_or_site: string;
  description: string;
  thumbnail_url: string | null;
  duration: string | null;
}

function parseIsoDuration(iso: string | undefined): { formatted: string | null; seconds: number } {
  if (!iso) return { formatted: null, seconds: 0 };
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return { formatted: null, seconds: 0 };

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;

  if (totalSeconds === 0) return { formatted: null, seconds: 0 };

  const pad = (n: number) => String(n).padStart(2, "0");
  const formatted =
    hours > 0
      ? `${hours}:${pad(minutes)}:${pad(seconds)}`
      : `${minutes}:${pad(seconds)}`;

  return { formatted, seconds: totalSeconds };
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export async function searchYouTubeExplainers(
  topicTitle: string,
  category: string
): Promise<YouTubeVideoResult[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return [];

  try {
    const query = `${topicTitle} ${category} explained OR lecture OR documentary`;
    const searchParams = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "5",
      relevanceLanguage: "en",
      videoEmbeddable: "true",
      safeSearch: "moderate",
      q: query,
      key: apiKey,
    });

    const searchRes = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${searchParams.toString()}`,
      { cache: "no-store" }
    );
    if (!searchRes.ok) return [];

    const searchData = await searchRes.json();
    const items: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        channelTitle?: string;
        description?: string;
        thumbnails?: {
          high?: { url?: string };
          medium?: { url?: string };
        };
      };
    }> = searchData?.items ?? [];

    const videoIds = items
      .map((item) => item.id?.videoId)
      .filter((id): id is string => Boolean(id));

    if (videoIds.length === 0) return [];

    const detailsParams = new URLSearchParams({
      part: "contentDetails",
      id: videoIds.join(","),
      key: apiKey,
    });
    const detailsRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?${detailsParams.toString()}`,
      { cache: "no-store" }
    );

    const durationsById = new Map<string, { formatted: string | null; seconds: number }>();
    if (detailsRes.ok) {
      const detailsData = await detailsRes.json();
      for (const detail of detailsData?.items ?? []) {
        if (detail.id) {
          durationsById.set(detail.id, parseIsoDuration(detail.contentDetails?.duration));
        }
      }
    }

    const videos: YouTubeVideoResult[] = [];
    for (const item of items) {
      const videoId = item.id?.videoId;
      if (!videoId || !item.snippet?.title) continue;
      const dur = durationsById.get(videoId);
      // Skip ultra-short clips (< 90s) when duration metadata is present
      if (dur && dur.seconds > 0 && dur.seconds < 90) continue;

      videos.push({
        title: decodeHtmlEntities(item.snippet.title),
        url: `https://www.youtube.com/watch?v=${videoId}`,
        channel_or_site: item.snippet.channelTitle ?? "YouTube",
        description: decodeHtmlEntities(item.snippet.description ?? "").slice(0, 180),
        thumbnail_url:
          item.snippet.thumbnails?.high?.url ??
          item.snippet.thumbnails?.medium?.url ??
          `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: dur?.formatted ?? null,
      });

      if (videos.length >= 2) break;
    }

    return videos;
  } catch {
    return [];
  }
}
