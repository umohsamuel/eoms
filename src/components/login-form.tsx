"use client";

import { useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api-client";

type Props = { returnTo: string; sessionExpired: boolean };

const inputClass =
  "mt-1.5 block h-11 w-full rounded-md border border-control bg-surface px-3 text-base";

export function LoginForm({ returnTo, sessionExpired }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Not a TanStack mutation: a 401 here means wrong password, not an ended session.
  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      await api.login(String(form.get("email")), String(form.get("password")));
      window.location.assign(returnTo);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Sign-in failed. Try again.");
      setSubmitting(false);
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit} className="mt-8 space-y-5">
      {sessionExpired && !error && (
        <p role="status" className="rounded-md bg-pending-soft px-3 py-2.5 text-sm text-pending">
          Your session expired. Sign in again to pick up where you left off.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md bg-danger-soft px-3 py-2.5 text-sm text-danger-strong">
          {error}
        </p>
      )}
      <label className="block text-sm font-medium">
        Email
        <input name="email" type="email" autoComplete="username" required className={inputClass} />
      </label>
      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </label>
      <Button type="submit" disabled={submitting} className="h-11 w-full">
        {submitting ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
