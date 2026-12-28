"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/constants/query-keys";
import { MINUTE } from "@/constants/time";
import { authService } from "@/services/auth-service";
import type { SessionInfo, User } from "@/types/auth";

export function useCurrentUser(initialUser?: User) {
  return useQuery({
    queryKey: QUERY_KEYS.me,
    queryFn: ({ signal }) => authService.me(signal),
    initialData: initialUser && ({ user: initialUser, expiresAt: "" } satisfies SessionInfo),
    staleTime: MINUTE,
    refetchInterval: MINUTE,
    select: (session) => session.user,
  });
}
