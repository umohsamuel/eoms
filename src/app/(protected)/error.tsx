"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Crash } from "@/components/ui/crash";

/** A page that breaks takes only itself down: the sidebar and the top bar keep working. */
export default function PageError({ retry }: { error: unknown; retry: () => void }) {
  const queryClient = useQueryClient();
  return (
    <Crash
      className="min-h-[calc(100dvh-11rem)] md:min-h-[calc(100dvh-7rem)]"
      onRetry={() => {
        // The data may be what broke it. Nothing on screen uses it any more, so load it afresh.
        queryClient.removeQueries({ type: "inactive" });
        retry();
      }}
    />
  );
}
