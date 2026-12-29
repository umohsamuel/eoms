"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Notice } from "@/components/ui/notice";
import { goToLogin } from "@/lib/navigation";
import { authService } from "@/services/auth-service";
import { ActionRow } from "./action-row";

export function SignOut() {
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
      <ActionRow
        icon={LogOut}
        label={busy ? "Signing out…" : "Sign out"}
        onClick={signOut}
        disabled={busy}
      />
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
