"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";
import { gsap, motionAllowed } from "@/lib/motion";

type Props = { returnTo: string; sessionExpired: boolean };

export function LoginForm({ returnTo, sessionExpired }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const curtain = useRef<HTMLDivElement>(null);

  // Not a TanStack mutation: a 401 here means wrong password, not an ended session.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      await api.login(String(form.get("email")), String(form.get("password")));
      await closeCurtain(curtain.current);
      window.location.assign(returnTo);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Sign-in failed. Try again.");
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="mt-10 space-y-6">
      {sessionExpired && !error && (
        <p role="status" className="block-lilac rounded-inner px-5 py-3.5 font-medium">
          Your session expired. Sign in again to pick up where you left off.
        </p>
      )}
      {error && (
        <p role="alert" className="rise block-tangerine rounded-inner px-5 py-3.5 font-medium">
          {error}
        </p>
      )}
      <label className="block font-medium">
        Email
        <input name="email" type="email" autoComplete="username" required className="field" />
      </label>
      <div className="relative">
        <label className="block font-medium">
          Password
          <input
            name="password"
            type={revealed ? "text" : "password"}
            autoComplete="current-password"
            required
            className="field pr-14"
          />
        </label>
        <button
          type="button"
          onClick={() => setRevealed(!revealed)}
          aria-label="Show characters"
          aria-pressed={revealed}
          className="icon-button absolute right-1.5 bottom-1.5"
        >
          {revealed ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
        </button>
      </div>
      <Button type="submit" disabled={submitting} className="min-h-14 w-full text-base">
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
      <div ref={curtain} aria-hidden className="curtain" />
    </form>
  );
}

/** Draws the board across the page. The page loader starts from the same picture, so the two join up. */
async function closeCurtain(curtain: HTMLElement | null): Promise<void> {
  try {
    sessionStorage.removeItem("booted");
  } catch {
    // Storage can be blocked. Only the loader depends on it.
  }
  if (!curtain || !motionAllowed()) return;
  curtain.style.visibility = "visible";
  await gsap.fromTo(
    curtain,
    { clipPath: "inset(0% 0% 0% 100%)" },
    { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power3.inOut" },
  );
}
