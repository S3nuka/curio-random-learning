"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Sparkles,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ThemeToggle";

function GoogleIcon() {
  return (
    <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "auth_callback_failed") {
      setError(
        "Google sign-in could not be completed. Double-check that Google provider and redirect URLs are enabled in Supabase."
      );
    }
  }, []);

  const handleGoogleSignIn = async () => {
    setError(null);
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setGoogleLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
        setGoogleLoading(false);
      }
    } catch {
      setError("Could not start Google sign-in. Please try again.");
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const supabase = createClient();
    if (!supabase) {
      setError("Supabase environment variables are not configured yet.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(signInError.message);
        } else {
          router.push("/");
          router.refresh();
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
        } else if (data.session) {
          router.push("/");
          router.refresh();
        } else {
          setMessage(
            "Check your inbox to confirm your email address, then sign in here."
          );
        }
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
        <span className="font-editorial text-[22px] font-medium tracking-[-0.01em] text-[var(--accent-primary-text)]">
          Curio
        </span>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[440px]">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent-amber-soft)] text-[var(--accent-amber-text)] text-[11px] font-semibold tracking-[0.04em] uppercase mb-4">
              <Sparkles className="w-3.5 h-3.5" />
              Cross-Device Synced Learning
            </div>
            <h1 className="font-editorial text-[36px] leading-[44px] font-medium tracking-[-0.02em] mb-2">
              {mode === "signin" ? "Welcome back" : "Start your archive"}
            </h1>
            <p className="text-[15px] leading-[24px] text-[var(--ink-secondary)]">
              Sign in to keep your active topic, notes, and mastery exams synced across all your laptops.
            </p>
          </div>

          <div className="editorial-card rounded-2xl p-7 sm:p-8">
            {!configured && (
              <div className="mb-6 rounded-xl p-4 bg-[var(--accent-amber-soft)] border border-[var(--accent-amber-border)] text-[13px] leading-[20px] text-[var(--accent-amber-text)]">
                <p className="font-semibold mb-1">Supabase keys not connected yet</p>
                <p>
                  Add <code className="font-mono text-[12px]">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                  <code className="font-mono text-[12px]">NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{" "}
                  <code className="font-mono text-[12px]">.env.local</code> to enable sign-in and syncing.
                </p>
              </div>
            )}

            {/* One-Click Google Sign-In / Sign-Up */}
            <button
              type="button"
              disabled={googleLoading || loading || !configured}
              onClick={handleGoogleSignIn}
              className="w-full py-2.5 px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)] disabled:opacity-50 text-[var(--ink-primary)] text-[14px] font-semibold flex items-center justify-center gap-2.5 transition-colors duration-200 cursor-pointer"
            >
              {googleLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Redirecting to Google...</span>
                </>
              ) : (
                <>
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            {/* Divider */}
            <div className="relative my-6 flex items-center justify-center">
              <div className="w-full border-t border-[var(--border-hairline)]" />
              <span className="absolute px-3 bg-[var(--bg-card)] text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--ink-muted)]">
                or with email
              </span>
            </div>

            <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                  setMessage(null);
                }}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
                  mode === "signin"
                    ? "bg-[var(--bg-card)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                  setMessage(null);
                }}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-all cursor-pointer ${
                  mode === "signup"
                    ? "bg-[var(--bg-card)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-[12px] font-semibold tracking-[0.02em] text-[var(--ink-secondary)] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] transition-all"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-[12px] font-semibold tracking-[0.02em] text-[var(--ink-secondary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete={
                      mode === "signin" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-primary-soft)] transition-all"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg px-3.5 py-2.5 bg-[var(--accent-error-soft)] text-[var(--accent-error)] text-[13px] leading-[19px]">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-lg px-3.5 py-2.5 bg-[var(--accent-success-soft)] text-[var(--accent-success)] text-[13px] leading-[19px] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{message}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || googleLoading || !configured}
                className="w-full py-2.5 px-4 rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50 text-[var(--accent-primary-fg)] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer"
              >
                {loading
                  ? mode === "signin"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "signin"
                    ? "Sign In"
                    : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-[12px] text-[var(--ink-muted)]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Roll a random topic • Study real sources • Pass at 80%</span>
          </div>
        </div>
      </main>
    </div>
  );
}
