"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { EASE } from "@/constants/motion";
import { STORAGE_KEYS } from "@/constants/storage";
import { motionAllowed } from "@/lib/motion";
import { save } from "@/lib/storage";
import { ApiError } from "@/services/api-error";
import { authService } from "@/services/auth-service";

type Props = { returnTo: string; sessionExpired: boolean };

export function LoginForm({ returnTo, sessionExpired }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const curtain = useRef<HTMLDivElement>(null);
  const Icon = revealed ? EyeOff : Eye;

  // Not a TanStack mutation: a 401 here means wrong password, not an ended session.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      await authService.login(String(form.get("email")), String(form.get("password")));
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
        <Notice tone="info" role="status">
          Your session expired. Sign in again to pick up where you left off.
        </Notice>
      )}
      {error && (
        <Notice tone="attention" role="alert">
          {error}
        </Notice>
      )}
      <TextField label="Email" name="email" type="email" autoComplete="username" />
      <TextField
        label="Password"
        name="password"
        type={revealed ? "text" : "password"}
        autoComplete="current-password"
        trailing={
          <IconButton
            label="Show characters"
            aria-pressed={revealed}
            onClick={() => setRevealed(!revealed)}
          >
            <Icon aria-hidden className="size-5" />
          </IconButton>
        }
      />
      <Button type="submit" disabled={submitting} className="min-h-14 w-full text-base">
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
      <div ref={curtain} aria-hidden className="curtain" />
    </form>
  );
}

/** Covers the page the way the loader on the next one starts, so the two read as one move. */
async function closeCurtain(curtain: HTMLElement | null): Promise<void> {
  save("sessionStorage", STORAGE_KEYS.booted, null);
  if (!curtain || !motionAllowed()) return;
  curtain.style.visibility = "visible";
  await curtain.animate(
    { clipPath: ["inset(0% 0% 0% 100%)", "inset(0% 0% 0% 0%)"] },
    { duration: 550, easing: EASE.flip },
  ).finished;
}
