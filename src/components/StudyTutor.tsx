"use client";

import { useRef, useState } from "react";
import { Loader2, Send, Sparkles } from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  followUps?: string[];
}

interface StudyTutorProps {
  topicId: string;
  topicTitle: string;
}

export function StudyTutor({ topicId, topicTitle }: StudyTutorProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const starterPrompts = [
    `Explain ${topicTitle} in simple terms`,
    `What are the most common misconceptions about ${topicTitle}?`,
    `Why is ${topicTitle} still significant today?`,
  ];

  const askQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/topics/${topicId}/tutor`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: trimmed,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Tutor could not answer right now.");
      }
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: data.answer,
          followUps: data.followUps ?? [],
        },
      ]);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          top: scrollRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach tutor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bento-card rounded-2xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 bg-[var(--bg-subtle)]/60">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-[14px] font-bold text-[var(--ink-primary)] leading-tight">
              AI Study Tutor
            </h3>
            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
              Ask anything while studying • Locked during exams
            </p>
          </div>
        </div>
      </div>

      {/* Conversation Area */}
      <div
        ref={scrollRef}
        className="p-4 space-y-3.5 max-h-[380px] min-h-[220px] overflow-y-auto"
      >
        {messages.length === 0 ? (
          <div className="space-y-3">
            <p className="text-[13px] leading-[20px] text-[var(--ink-secondary)]">
              Stuck on a concept, term, or mechanism in{" "}
              <span className="font-semibold text-[var(--ink-primary)]">
                {topicTitle}
              </span>
              ? Ask me anything or try a quick prompt:
            </p>
            <div className="flex flex-col gap-2">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void askQuestion(prompt)}
                  className="text-left px-3.5 py-2.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-hairline)] text-[12.5px] font-medium text-[var(--ink-primary)] transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className="space-y-2">
              <div
                className={`rounded-xl px-3.5 py-2.5 text-[13px] leading-[20px] ${
                  msg.role === "user"
                    ? "bg-[var(--accent-primary)] text-white ml-6 font-medium"
                    : "bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] mr-2 whitespace-pre-line"
                }`}
              >
                {msg.content}
              </div>

              {msg.role === "assistant" &&
                idx === messages.length - 1 &&
                msg.followUps &&
                msg.followUps.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {msg.followUps.map((fu) => (
                      <button
                        key={fu}
                        type="button"
                        disabled={loading}
                        onClick={() => void askQuestion(fu)}
                        className="text-left px-2.5 py-1.5 rounded-lg bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] hover:opacity-85 text-[11.5px] font-semibold transition-opacity cursor-pointer"
                      >
                        {fu}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          ))
        )}

        {loading && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--bg-subtle)] text-[12.5px] text-[var(--ink-secondary)]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
            Thinking...
          </div>
        )}

        {error && (
          <div className="rounded-xl px-3 py-2 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[12px]">
            {error}
          </div>
        )}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void askQuestion(input);
        }}
        className="p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-card)] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a confusing concept..."
          disabled={loading}
          className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send question"
          className="p-2.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-45 text-white transition-colors cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </section>
  );
}
