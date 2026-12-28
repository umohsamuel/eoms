import clsx from "clsx";
import type { ReactNode } from "react";
import type { ProviderStatus } from "@/types/providers";
import type { RequestStatus } from "@/types/requests";

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  completed: "Completed",
  cancelled: "Cancelled",
};

const PROVIDER_STATUS_LABELS: Record<ProviderStatus, string> = {
  available: "Available",
  busy: "Busy",
  offline: "Offline",
};

type Shape = "waiting" | "moving" | "settled" | "void";

const REQUEST_SHAPES: Record<RequestStatus, Shape> = {
  pending: "waiting",
  accepted: "moving",
  completed: "settled",
  cancelled: "void",
};

const PROVIDER_SHAPES: Record<ProviderStatus, Shape> = {
  available: "settled",
  busy: "moving",
  offline: "void",
};

/** Every state has its own shape as well as its own colour, so neither is needed alone. */
function Glyph({ shape, className }: { shape: Shape; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={clsx("size-4 shrink-0", className)}>
      {shape === "waiting" && (
        <g className="fill-tangerine stroke-tangerine">
          <circle cx={8} cy={8} r={6.5} fill="none" strokeWidth={2} />
          <circle cx={8} cy={8} r={3} stroke="none" />
        </g>
      )}
      {shape === "moving" && (
        <g className="fill-lilac stroke-lilac">
          <circle cx={8} cy={8} r={6.5} fill="none" strokeWidth={2} />
          <path d="M8 3.5a4.5 4.5 0 0 1 0 9Z" stroke="none" />
        </g>
      )}
      {shape === "settled" && <circle cx={8} cy={8} r={7.5} className="fill-green" />}
      {shape === "void" && (
        <g className="fill-none stroke-edge" strokeWidth={1.5}>
          <circle cx={8} cy={8} r={6.75} />
          <path d="m3.4 12.6 9.2-9.2" />
        </g>
      )}
    </svg>
  );
}

export function RequestGlyph({ status, className }: { status: RequestStatus; className?: string }) {
  return <Glyph shape={REQUEST_SHAPES[status]} className={className} />;
}

function ProviderGlyph({
  status,
  stale,
  className,
}: {
  status: ProviderStatus;
  stale?: boolean;
  className?: string;
}) {
  return <Glyph shape={stale ? "waiting" : PROVIDER_SHAPES[status]} className={className} />;
}

function Status({ glyph, children }: { glyph: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-medium whitespace-nowrap">
      {glyph}
      {children}
    </span>
  );
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Status glyph={<RequestGlyph status={status} className="flip-in" />}>
      {REQUEST_STATUS_LABELS[status]}
    </Status>
  );
}

export function ProviderStatusBadge({ status }: { status: ProviderStatus }) {
  return (
    <Status glyph={<ProviderGlyph status={status} />}>{PROVIDER_STATUS_LABELS[status]}</Status>
  );
}
