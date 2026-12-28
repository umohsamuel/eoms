"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { goToLogin } from "@/lib/navigation";
import { createQueryClient } from "@/lib/query-client";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createQueryClient(() => goToLogin("expired")));
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
