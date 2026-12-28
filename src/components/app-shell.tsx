"use client";

import clsx from "clsx";
import { LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ConnectionBanner, ConnectionIndicator } from "@/components/connection-status";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-operations";
import { api } from "@/lib/api-client";
import type { User } from "@/lib/contracts";
import { goToLogin } from "@/lib/navigation";

const NAV = [
  { href: "/dashboard", label: "Requests", match: ["/dashboard", "/requests"] },
  { href: "/live", label: "Live operations", match: ["/live"] },
];

export const ROLE_LABELS = { admin: "Operations Admin", viewer: "Read-only Viewer" };

export function AppShell({ user: initialUser, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  const { data: user = initialUser } = useCurrentUser(initialUser);

  return (
    <>
      <a
        href="#content"
        className="sr-only z-[1100] rounded-md bg-surface px-4 py-2 font-medium focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
          <nav aria-label="Main" className="order-last flex w-full gap-1 sm:order-none sm:w-auto">
            {NAV.map(({ href, label, match }) => {
              const active = match.some((path) => pathname.startsWith(path));
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex min-h-10 items-center rounded-md px-3 text-sm font-medium",
                    active ? "bg-brand-soft text-brand-strong" : "text-muted hover:text-ink",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
          <ConnectionIndicator />
          <div className="ml-auto flex items-center gap-4">
            <div className="text-right text-sm leading-tight">
              <p className="font-medium">{user.name}</p>
              <p className="text-muted">{ROLE_LABELS[user.role]}</p>
            </div>
            <SignOutButton />
          </div>
        </div>
      </header>
      <ConnectionBanner />
      <main id="content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </>
  );
}

function SignOutButton() {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function signOut() {
    setState("busy");
    try {
      await api.logout();
      goToLogin();
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <Button
        variant="secondary"
        onClick={signOut}
        disabled={state === "busy"}
        className="max-sm:px-3"
      >
        <LogOut aria-hidden className="size-4" />
        <span className="max-sm:sr-only">Sign out</span>
      </Button>
      {state === "failed" && (
        <p role="alert" className="text-sm text-danger">
          Sign-out failed. Try again.
        </p>
      )}
    </>
  );
}
