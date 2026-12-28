"use client";

import { Crash } from "@/components/ui/crash";

export default function RootError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="p-3">
      <Crash onRetry={retry} className="min-h-[calc(100dvh-1.5rem)]" />
    </main>
  );
}
