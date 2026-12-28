"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { RequestStatusBadge } from "@/components/domain/status";
import { DotText } from "@/components/dots/dot-text";
import { ErrorState } from "@/components/ui/feedback";
import { ROUTES } from "@/constants/routes";
import { SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { useRequestDetail } from "@/hooks/use-requests";
import { useCurrentUser } from "@/hooks/use-session";
import { formatDuration, formatFullDateTime } from "@/lib/format";
import { ApiError } from "@/services/api-error";
import type { User } from "@/types/auth";
import type { ServiceRequest } from "@/types/requests";
import { CancelRequest } from "./cancel-request";
import { FactsSkeleton, SituationSkeleton } from "./details-skeleton";
import { Journey } from "./journey";
import { RouteMap } from "./route-map";
import { StatusHero } from "./status-hero";

export function RequestDetails({ id, user: initialUser }: { id: string; user: User }) {
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const { data: request, error, isFetching, refetch } = useRequestDetail(id);
  const missing = error instanceof ApiError && error.status === 404;

  if (missing || (error && !request)) {
    return (
      <>
        <BackLink />
        <h1 className="display mt-6 mb-8 text-5xl">{id}</h1>
        <ErrorState
          title={missing ? "Request not found" : "This request did not load"}
          message={error.message}
          onRetry={missing ? undefined : () => refetch()}
          retrying={isFetching}
        />
      </>
    );
  }

  return (
    <div className="space-y-4 pt-1 sm:space-y-5">
      {error && (
        <ErrorState
          title="This request could not be refreshed"
          message={`${error.message} You are seeing the last version that loaded.`}
          onRetry={() => refetch()}
          retrying={isFetching}
        />
      )}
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
              <p className="wide mt-2 max-w-2xl text-[clamp(1.375rem,2.4vw,2rem)] leading-tight font-semibold tracking-tight text-balance">
                <Situation request={request} />
              </p>
            </div>
            <CancelRequest request={request} role={user.role} />
          </div>
        ) : (
          <SituationSkeleton />
        )}
      </StatusHero>
      {request ? <Facts request={request} /> : <FactsSkeleton />}
    </div>
  );
}

function Facts({ request }: { request: ServiceRequest }) {
  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-[7fr_5fr]">
      <RouteMap request={request} />
      <section aria-labelledby="journey-title" className="panel flex flex-col p-6 sm:p-7">
        <h2 id="journey-title" className="title mb-6">
          Journey
        </h2>
        <Journey request={request} />
        <dl className="mt-auto grid gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-2">
          <Field label="Customer">{request.customer}</Field>
          <Field label="Service">{request.service}</Field>
          <Field label="Assigned provider">
            {request.provider ? `${request.provider.name}, ${request.provider.id}` : "Unassigned"}
          </Field>
          <Field label="Last updated">
            <time dateTime={request.updatedAt} className="tabular-nums">
              {formatFullDateTime(request.updatedAt)}
            </time>
          </Field>
        </dl>
      </section>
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

function Situation({ request }: { request: ServiceRequest }) {
  const now = useNow(5 * SECOND);
  const { customer, provider, status } = request;
  const created = Date.parse(request.createdAt);
  const accepted = Date.parse(request.acceptedAt ?? request.updatedAt);
  const closed = Date.parse(request.closedAt ?? request.updatedAt);
  const courier = provider?.name ?? "A provider";
  switch (status) {
    case "pending":
      return `${customer} has been waiting ${formatDuration(now - created)} for a provider.`;
    case "accepted":
      return `${courier} has been on it for ${formatDuration(now - accepted)}.`;
    case "completed":
      return `${courier} finished in ${formatDuration(closed - accepted)}.`;
    case "cancelled":
      return `${customer} waited ${formatDuration(closed - created)} before this was cancelled.`;
  }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-soft">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
