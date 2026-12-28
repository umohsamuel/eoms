"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CancelRequest } from "@/components/cancel-request";
import { LazyMap } from "@/components/map";
import { ErrorState, Skeleton } from "@/components/ui/feedback";
import { RequestStatusBadge } from "@/components/ui/status-badge";
import { useCurrentUser, useRequestDetail } from "@/hooks/use-operations";
import { ApiError } from "@/lib/api-client";
import type { Place, ServiceRequest, User } from "@/lib/contracts";
import { formatCoordinates, formatFullDateTime } from "@/lib/format";

export function RequestDetails({ id, user: initialUser }: { id: string; user: User }) {
  const { data: user = initialUser } = useCurrentUser(initialUser);
  const { data: request, error, isFetching, refetch } = useRequestDetail(id);
  const missing = error instanceof ApiError && error.status === 404;

  return (
    <>
      <Link
        href="/dashboard"
        className="inline-flex min-h-8 items-center gap-1 text-sm font-medium text-brand"
      >
        <ChevronLeft aria-hidden className="size-4" />
        All requests
      </Link>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
        <h1 className="font-mono text-2xl font-semibold tracking-tight">{id}</h1>
        {request && !missing && (
          <span role="status">
            <RequestStatusBadge status={request.status} />
          </span>
        )}
      </div>
      {request && !missing && <CancelRequest request={request} role={user.role} />}
      <div className="mt-6">
        {missing ? (
          <ErrorState title="Request not found" message={error.message} />
        ) : request ? (
          <>
            {error && (
              <div className="mb-4">
                <ErrorState
                  title="This request could not be refreshed"
                  message={`${error.message} You are seeing the last version that loaded.`}
                  onRetry={() => refetch()}
                  retrying={isFetching}
                />
              </div>
            )}
            <Details request={request} />
          </>
        ) : error ? (
          <ErrorState
            title="This request did not load"
            message={error.message}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        ) : (
          <div role="status" className="grid gap-6 lg:grid-cols-2">
            <span className="sr-only">Loading request…</span>
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        )}
      </div>
    </>
  );
}

function Details({ request }: { request: ServiceRequest }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <dl className="divide-y divide-line self-start rounded-lg border border-line bg-surface px-5">
        <Field label="Customer">{request.customer}</Field>
        <Field label="Service">{request.service}</Field>
        <Field label="Assigned provider">
          {request.provider ? (
            <>
              {request.provider.name}{" "}
              <span className="font-mono text-muted">{request.provider.id}</span>
            </>
          ) : (
            <span className="text-muted">Unassigned</span>
          )}
        </Field>
        <Field label="Pickup">
          <PlaceText place={request.pickup} />
        </Field>
        <Field label="Destination">
          <PlaceText place={request.destination} />
        </Field>
        <Field label="Created">
          <time dateTime={request.createdAt}>{formatFullDateTime(request.createdAt)}</time>
        </Field>
        <Field label="Last updated">
          <time dateTime={request.updatedAt}>{formatFullDateTime(request.updatedAt)}</time>
        </Field>
      </dl>
      <div className="h-80 overflow-hidden rounded-lg border border-line lg:h-auto lg:min-h-96">
        <LazyMap
          label="Map of pickup and destination"
          markers={[
            {
              id: "pickup",
              short: "P",
              tone: "pickup",
              label: `Pickup: ${request.pickup.label}`,
              position: request.pickup,
            },
            {
              id: "destination",
              short: "D",
              tone: "destination",
              label: `Destination: ${request.destination.label}`,
              position: request.destination,
            },
          ]}
        />
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-3 text-sm sm:grid-cols-[9rem_1fr]">
      <dt className="text-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function PlaceText({ place }: { place: Place }) {
  return (
    <>
      <span className="block">{place.label}</span>
      <span className="block font-mono text-muted">{formatCoordinates(place)}</span>
    </>
  );
}
