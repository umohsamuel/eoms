"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DotText } from "@/components/brand/dot-text";
import { RequestStatusBadge } from "@/components/domain/status";
import { ErrorState, QueryError } from "@/components/ui/error-state";
import { ROUTES } from "@/constants/routes";
import { useRequestDetail } from "@/hooks/use-requests";
import { useCurrentUser } from "@/hooks/use-session";
import { ApiError } from "@/services/api-error";
import type { User } from "@/types/auth";
import { CancelRequest } from "./cancel-request";
import { FactsSkeleton, SituationSkeleton } from "./details-skeleton";
import { RequestFacts } from "./request-facts";
import { Situation } from "./situation";
import { StatusHero } from "./status-hero";

export function RequestDetails({ id, user: initialUser }: { id: string; user: User }) {
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const query = useRequestDetail(id);
  const { data: request, error } = query;
  const missing = error instanceof ApiError && error.status === 404;

  if (missing || (error && !request)) {
    return (
      <>
        <BackLink />
        <h1 className="display mt-6 mb-8 text-5xl">{id}</h1>
        {missing ? (
          <ErrorState title="Request not found" message={error.message} />
        ) : (
          <QueryError query={query} subject="This request" />
        )}
      </>
    );
  }

  return (
    <div className="space-y-4 pt-1 sm:space-y-5">
      <QueryError query={query} subject="This request" />
      <StatusHero status={request?.status}>
        <BackLink />
        <h1 className="mt-6">
          <span className="sr-only">{id}</span>
          <DotText text={id} className="w-full max-w-[46rem]" />
        </h1>
        {request ? (
          <div className="mt-7 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <p role="status" className="hero-status">
                <RequestStatusBadge key={request.status} status={request.status} />
              </p>
              <Situation request={request} />
            </div>
            <CancelRequest request={request} role={user.role} />
          </div>
        ) : (
          <SituationSkeleton />
        )}
      </StatusHero>
      {request ? <RequestFacts request={request} /> : <FactsSkeleton />}
    </div>
  );
}

function BackLink() {
  return (
    <Link
      href={ROUTES.requests}
      className="group inline-flex min-h-11 items-center gap-2.5 rounded-full font-semibold"
    >
      <ArrowLeft
        aria-hidden
        className="size-4 transition-transform duration-200 group-hover:-translate-x-1"
      />
      All requests
    </Link>
  );
}
