"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { Notice } from "@/components/ui/notice";
import { goToLogin } from "@/lib/navigation";
import { authService } from "@/services/auth-service";

export function SignOut({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const busy = state === "busy";

  async function signOut() {
    setState("busy");
    try {
      await authService.logout();
      goToLogin();
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      {compact ? (
        <IconButton label="Sign out" onClick={signOut} disabled={busy}>
          <LogOut aria-hidden className="size-5" />
        </IconButton>
      ) : (
        <button
          type="button"
          onClick={signOut}
          disabled={busy}
          title="Sign out"
          className="flex h-12 w-full items-center gap-4 rounded-full px-[1.125rem] font-medium text-soft transition-colors hover:text-ink disabled:opacity-50"
        >
          <LogOut aria-hidden className="size-5 shrink-0" />
          <span className="rail-label">{busy ? "Signing out…" : "Sign out"}</span>
        </button>
      )}
      {state === "failed" && (
        <Notice
          tone="attention"
          role="alert"
          className="fixed inset-x-4 bottom-24 z-50 sm:right-auto sm:bottom-6 sm:max-w-sm"
        >
          Sign-out failed. You are still signed in. Try again.
        </Notice>
      )}
    </>
  );
}
