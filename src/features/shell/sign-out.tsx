"use client";

import clsx from "clsx";
import { LogOut } from "lucide-react";
import { useState } from "react";
import { goToLogin } from "@/lib/navigation";
import { authService } from "@/services/auth-service";

export function SignOut({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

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
      <button
        type="button"
        onClick={signOut}
        disabled={state === "busy"}
        title="Sign out"
        className={clsx(
          "flex items-center gap-4 rounded-full font-medium text-soft transition-colors hover:text-ink disabled:opacity-50",
          compact ? "size-11 justify-center" : "h-12 w-full px-[1.125rem]",
        )}
      >
        <LogOut aria-hidden className="size-5 shrink-0" />
        <span className={compact ? "sr-only" : "rail-label"}>
          {state === "busy" ? "Signing out…" : "Sign out"}
        </span>
      </button>
      {state === "failed" && (
        <p
          role="alert"
          className="rise block-tangerine fixed inset-x-4 bottom-24 z-50 rounded-inner px-5 py-3 font-medium sm:right-auto sm:bottom-6 sm:max-w-sm"
        >
          Sign-out failed. You are still signed in. Try again.
        </p>
      )}
    </>
  );
}
