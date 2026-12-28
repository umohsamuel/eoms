"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Crash } from "@/components/ui/crash";

export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  const queryClient = useQueryClient();
  return (
    <Crash
      className="min-h-[calc(100dvh-10rem)] md:min-h-[calc(100dvh-6rem)]"
      onRetry={() => {
        // The cached data may be what broke the page, so load it afresh.
        queryClient.removeQueries({ type: "inactive" });
        retry();
      }}
    />
  );
}
