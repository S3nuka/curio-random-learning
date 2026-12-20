import { GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import type {
  Flashcard,
  MemoryCheckQuestion,
  SourceType,
  StudyRoadmap,
} from "@/types/database";
import type { WikiExternalLink, WikiRelatedArticle } from "@/lib/wikipedia";

const MODEL_NAME = "gemini-3.5-flash-lite";

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export interface TopicPitchResult {
  category: string;
  teaser: string;
  learning_outcomes: string[];
  study_time: string;
}

export async function generateTopicPitch(
  title: string,
  wikiExtract: string,
  preferredCategory?: string
): Promise<TopicPitchResult> {
  const ai = getGeminiClient();

  if (!ai) {
    const sentences = wikiExtract.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
    return {
      category: preferredCategory || "General Knowledge",
      teaser: sentences || wikiExtract.slice(0, 260),
      learning_outcomes: [],
      study_time: "20–30 min",
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `You are a curriculum designer for a self-study app called Curio.
A learner just rolled this random Wikipedia topic and needs to decide in 5 seconds whether they want to study it.
Do NOT write a generic encyclopedia blurb about the topic. Instead, tell the learner CONCRETE, SPECIFIC things they will actually learn!

Produce JSON with:
1. "category": a crisp 1–2 word discipline label (e.g., "Ancient History", "Biology", "Philosophy", "World Religions", "Physics", "Psychology", "Art & Culture", "Economics", "Technology", "Linguistics").${
        preferredCategory ? ` Note: this topic was rolled in the "${preferredCategory}" discipline.` : ""
      }
2. "teaser": 1–2 direct sentences starting with or centered on what the learner will learn (e.g., "You'll learn how...", "Understand why..."), naming concrete mechanisms, events, or ideas rather than vague poetic praise.
3. "learning_outcomes": exactly 3 concise, specific bullet points (8–15 words each, no leading bullet symbols) stating concrete concepts, mechanisms, causes, or contrasts the learner will master under this topic.
4. "study_time": realistic focused self-study estimate such as "15–25 min", "20–30 min", or "25–40 min".

Title: ${title}
Summary: ${wikiExtract}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            teaser: { type: Type.STRING },
            learning_outcomes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            study_time: { type: Type.STRING },
          },
          required: ["category", "teaser", "learning_outcomes", "study_time"],
        },
        temperature: 0.4,
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as Partial<TopicPitchResult>;
    return {
      category: parsed.category?.trim() || preferredCategory || "General Knowledge",
      teaser: parsed.teaser?.trim() || wikiExtract.slice(0, 260),
      learning_outcomes: Array.isArray(parsed.learning_outcomes)
        ? parsed.learning_outcomes
            .map((s) => String(s).trim())
            .filter(Boolean)
            .slice(0, 3)
        : [],
      study_time: parsed.study_time?.trim() || "20–30 min",
    };
  } catch (err) {
    console.error("[Gemini generateTopicPitch error]:", err);
    const sentences = wikiExtract.split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
    return {
      category: preferredCategory || "General Knowledge",
      teaser: sentences || wikiExtract.slice(0, 260),
      learning_outcomes: [],
      study_time: "20–30 min",
    };
  }
}

export interface CuratedSourceInput {
  title: string;
  url: string;
  source_type: SourceType;
  description: string;
  channel_or_site: string;
  thumbnail_url: string | null;
  duration: string | null;
}

function extractYouTubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      return parsed.searchParams.get("v");
    }
  } catch {
    return null;
  }
  return null;
}

export async function curateStudySources(params: {
  title: string;
  category: string;
  wikiUrl: string;
  wikiExtract: string;
  externalLinks: WikiExternalLink[];
  relatedArticles: WikiRelatedArticle[];
  needVideos: boolean;
}): Promise<CuratedSourceInput[]> {
  const ai = getGeminiClient();
  const sources: CuratedSourceInput[] = [];

  const wikiYouTubeLinks = params.externalLinks.filter(
    (l) => l.domain.includes("youtube.com") || l.domain.includes("youtu.be")
  );
  const webExternalLinks = params.externalLinks.filter(
    (l) => !l.domain.includes("youtube.com") && !l.domain.includes("youtu.be")
  );

  const verifiedPool: Array<{
    url: string;
    domain: string;
    hint: string;
  }> = [
    ...webExternalLinks.map((l) => ({
      url: l.url,
      domain: l.domain,
      hint: `Live HTTPS web article on ${l.domain} — Page title: "${l.pageTitle || l.domain}" (${l.url})`,
    })),
    ...params.relatedArticles.map((r) => ({
      url: r.url,
      domain: "en.wikipedia.org",
      hint: `Related deep-dive article "${r.title}": ${r.description}`,
    })),
  ];

  if (ai && verifiedPool.length > 0) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `You are curating a practical 20–30 minute self-study kit for a learner studying "${params.title}" (Category: ${params.category}).
Below is a numbered list of REAL, live-verified HTTPS web pages and related Wikipedia deep-dive articles.
Choose up to 4 BEST items that are PRACTICAL to read in a single sitting (5–15 minute articles, essays, encyclopedia entries, or focused concept explainers).

STRICT QUALITY RULES:
- NEVER select full books, multi-chapter monographs, book-store pages, bibliography indexes, or empty search directories.
- Prefer concise, high-clarity articles and directly related sub-concept explainers that genuinely help the learner pass a conceptual exam on "${params.title}".
- If fewer than 4 external links are genuinely practical short reads, fill the remaining slots with the strongest related Wikipedia deep-dive articles from the list.

For each chosen item, return:
- "index": the integer index from the list below
- "title": a clear, accurate article title matching what the page actually covers
- "description": a crisp 1-sentence study note explaining what specific concept the learner will learn from reading it (max 150 chars)

${
  params.needVideos
    ? `Also provide "video_queries": 2 specific, high-signal YouTube search titles/queries for great educational explainer videos or lectures on "${params.title}".`
    : ""
}

Verified link pool:
${verifiedPool.map((item, idx) => `${idx}: ${item.hint}`).join("\n")}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              selected: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    index: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["index", "title", "description"],
                },
              },
              video_queries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    query: { type: Type.STRING },
                    description: { type: Type.STRING },
                  },
                  required: ["title", "query", "description"],
                },
              },
            },
            required: ["selected"],
          },
          temperature: 0.25,
        },
      });

      const parsed = JSON.parse(response.text ?? "{}") as {
        selected?: Array<{ index: number; title: string; description: string }>;
        video_queries?: Array<{
          title: string;
          query: string;
          description: string;
        }>;
      };

      const usedIndices = new Set<number>();
      for (const item of parsed.selected ?? []) {
        if (
          typeof item.index !== "number" ||
          item.index < 0 ||
          item.index >= verifiedPool.length ||
          usedIndices.has(item.index)
        ) {
          continue;
        }
        usedIndices.add(item.index);
        const target = verifiedPool[item.index];
        sources.push({
          title: item.title.trim(),
          url: target.url,
          source_type: "article",
          description: item.description.trim(),
          channel_or_site: target.domain,
          thumbnail_url: null,
          duration: null,
        });
        if (sources.length >= 4) break;
      }

      if (params.needVideos) {
        for (const yt of wikiYouTubeLinks.slice(0, 2)) {
          const ytId = extractYouTubeVideoId(yt.url);
          sources.push({
            title: `${params.title} — Reference Lecture`,
            url: yt.url,
            source_type: "video",
            description: `Video resource referenced on Wikipedia for ${params.title}.`,
            channel_or_site: "YouTube",
            thumbnail_url: ytId
              ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
              : null,
            duration: null,
          });
        }

        const existingVideoCount = sources.filter(
          (s) => s.source_type === "video"
        ).length;
        const remainingSlots = Math.max(0, 2 - existingVideoCount);

        for (const vq of (parsed.video_queries ?? []).slice(0, remainingSlots)) {
          sources.push({
            title: vq.title.trim(),
            url: `https://www.youtube.com/results?search_query=${encodeURIComponent(
              vq.query.trim()
            )}`,
            source_type: "video",
            description: vq.description.trim(),
            channel_or_site: "YouTube Search",
            thumbnail_url: null,
            duration: "Watch on YouTube",
          });
        }
      }
    } catch (err) {
      console.error("[Gemini curateStudySources error]:", err);
    }
  }

  if (sources.filter((s) => s.source_type === "article").length === 0) {
    for (const rel of params.relatedArticles.slice(0, 3)) {
      sources.push({
        title: rel.title,
        url: rel.url,
        source_type: "article",
        description:
          rel.description ||
          `Related concept to deepen your understanding of ${params.title}.`,
        channel_or_site: "en.wikipedia.org",
        thumbnail_url: null,
        duration: null,
      });
    }
  }

  return sources;
}

export interface StudyKitExtras {
  roadmap: StudyRoadmap;
  flashcards: Flashcard[];
}

export async function generateStudyKitExtras(params: {
  title: string;
  category: string;
  wikiExtract: string;
}): Promise<StudyKitExtras | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Create a high-clarity self-study kit for "${params.title}" (Category: ${params.category}) grounded in the reference text below.

Return JSON with:
1. "roadmap":
   - "key_concepts": exactly 5 core concepts a learner must understand to master this topic. Each has a crisp "title" (3–7 words) and a sharp 1–2 sentence "summary".
   - "core_terms": 5–6 essential vocabulary terms, figures, or principles with concise 1-sentence definitions.
   - "guiding_questions": 3 thought-provoking synthesis questions to reflect on while reading.
2. "flashcards": exactly 5 active-recall warm-up flashcards to prepare for a conceptual exam (not trivial trivia). Each has:
   - "front": concise conceptual question or prompt
   - "back": clear 1–2 sentence answer
   - "hint": short 4–8 word memory cue

Reference text:
${params.wikiExtract.slice(0, 6500)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            roadmap: {
              type: Type.OBJECT,
              properties: {
                key_concepts: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      summary: { type: Type.STRING },
                    },
                    required: ["title", "summary"],
                  },
                },
                core_terms: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      term: { type: Type.STRING },
                      definition: { type: Type.STRING },
                    },
                    required: ["term", "definition"],
                  },
                },
                guiding_questions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["key_concepts", "core_terms", "guiding_questions"],
            },
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  front: { type: Type.STRING },
                  back: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: ["front", "back", "hint"],
              },
            },
          },
          required: ["roadmap", "flashcards"],
        },
        temperature: 0.35,
      },
    });

    const parsed = JSON.parse(response.text ?? "{}") as StudyKitExtras;
    if (!parsed?.roadmap?.key_concepts?.length) return null;
    return parsed;
  } catch (err) {
    console.error("[Gemini generateStudyKitExtras error]:", err);
    return null;
  }
}

export async function answerTutorQuestion(params: {
  title: string;
  category: string;
  wikiExtract: string;
  question: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{ answer: string; followUps: string[] }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const historyText = params.history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Learner" : "Tutor"}: ${m.content}`)
    .join("\n");

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `You are a brilliant, warm Socratic study tutor helping a self-directed learner master "${params.title}" (${params.category}).
Answer the learner's question clearly, concisely (2–4 short sentences or a crisp analogy), and accurately based on the reference material and established knowledge. Do NOT use Markdown headers; plain clear prose or brief bullet points is great.
Also suggest 2 short, insightful follow-up questions the learner might ask next.

Reference context:
${params.wikiExtract.slice(0, 5000)}

${historyText ? `Recent conversation:\n${historyText}\n` : ""}
Learner's new question: ${params.question}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: { type: Type.STRING },
          followUps: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["answer", "followUps"],
      },
      temperature: 0.45,
    },
  });

  const parsed = JSON.parse(response.text ?? "{}") as {
    answer?: string;
    followUps?: string[];
  };

  return {
    answer:
      parsed.answer?.trim() ||
      "I couldn't formulate an answer just now — try phrasing your question slightly differently.",
    followUps: (parsed.followUps ?? []).slice(0, 2),
  };
}

const MemoryQuestionSchema = z.object({
  question_text: z.string().min(10),
  options: z.array(z.string().min(1)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().min(10),
});

const MemoryRefresherSchema = z.object({
  questions: z.array(MemoryQuestionSchema).length(3),
});

function shuffleFour<T extends { options: string[]; correct_index: number }>(q: T): T {
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correct_index,
  }));
  for (let i = indexed.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
  }
  return {
    ...q,
    options: indexed.map((i) => i.text),
    correct_index: indexed.findIndex((i) => i.isCorrect),
  };
}

export async function generateMemoryRefresher(params: {
  title: string;
  category: string;
  wikiExtract: string;
  notes: string;
}): Promise<MemoryCheckQuestion[]> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Generate a quick 3-question spaced-repetition memory check for a learner who previously mastered "${params.title}" (${params.category}).
Each question should test durable conceptual recall (why it matters, how it works, or a key distinction) with 4 plausible options and a crisp 1–2 sentence explanation.

Reference material:
${params.wikiExtract.slice(0, 4500)}
${params.notes ? `\nLearner's personal notes:\n${params.notes.slice(0, 1200)}` : ""}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question_text: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correct_index: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
              required: [
                "question_text",
                "options",
                "correct_index",
                "explanation",
              ],
            },
          },
        },
        required: ["questions"],
      },
      temperature: 0.55,
    },
  });

  const parsed = MemoryRefresherSchema.parse(JSON.parse(response.text ?? "{}"));
  return parsed.questions.map(shuffleFour);
}

const GeneratedQuestionSchema = z.object({
  question_text: z.string().min(12),
  options: z.array(z.string().min(1)).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: z.string().min(15),
  concept_tag: z.string().min(2).max(60),
});

const GeneratedExamSchema = z.object({
  questions: z.array(GeneratedQuestionSchema).length(10),
});

export type GeneratedQuestion = z.infer<typeof GeneratedQuestionSchema>;

export async function generateAdaptiveExam(params: {
  title: string;
  category: string;
  wikiExtract: string;
  sourceSummaries: string[];
  previousQuestions: Array<{ question_text: string; concept_tag: string }>;
  attemptNumber: number;
}): Promise<GeneratedQuestion[]> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add your Gemini API key in .env.local to generate mastery exams."
    );
  }

  const previousSection =
    params.previousQuestions.length > 0
      ? `
CRITICAL NON-REPETITION REQUIREMENT:
The learner has already seen the questions listed below from earlier or abandoned attempts on this topic.
You MUST NOT repeat, reuse, or closely paraphrase ANY of the previously asked questions below.
Explore fresh angles, mechanisms, comparisons, implications, and distinct sub-concepts instead.

Previously seen questions to AVOID completely:
${params.previousQuestions
  .map((q, idx) => `${idx + 1}. [${q.concept_tag}] ${q.question_text}`)
  .join("\n")}
`
      : "";

  const prompt = `You are an expert university-level exam writer creating a 10-question mastery exam on "${params.title}" (Category: ${params.category}).

DIFFICULTY CALIBRATION ("Pretty difficult, not impossible"):
- Target Bloom's Taxonomy levels 2–4: conceptual understanding, causal mechanisms, distinguishing closely related ideas, evaluating trade-offs or significance, and applying principles to concrete scenarios.
- AVOID trivial surface recall (e.g., "What year was X born?" or "Which country is Y in?").
- AVOID ultra-obscure PhD footnote trivia that an attentive self-learner studying general sources could not reasonably know.
- Every question must have 4 plausible, well-crafted answer choices of roughly similar length and tone. No joke distractors, no "All of the above" / "None of the above".
- Exactly ONE option must be indisputably correct.
- Provide a clear, concise 2-sentence explanation for why the right answer is correct (and why the main misconception is wrong).
- Provide a short 2–4 word "concept_tag" naming the sub-concept tested (e.g., "Causal Mechanism", "Historical Significance", "Key Distinction").
${previousSection}
REFERENCE MATERIAL FOR GROUNDING:
${params.wikiExtract.slice(0, 7500)}

${
  params.sourceSummaries.length > 0
    ? `Additional study sources the learner had access to:\n${params.sourceSummaries.join("\n")}`
    : ""
}

Generate exactly 10 high-quality, distinct multiple-choice questions.`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question_text: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                correct_index: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                concept_tag: { type: Type.STRING },
              },
              required: [
                "question_text",
                "options",
                "correct_index",
                "explanation",
                "concept_tag",
              ],
            },
          },
        },
        required: ["questions"],
      },
      temperature: params.previousQuestions.length > 0 ? 0.65 : 0.45,
    },
  });

  const rawJson = JSON.parse(response.text ?? "{}");
  const validated = GeneratedExamSchema.parse(rawJson);

  return validated.questions.map(shuffleFour);
}
