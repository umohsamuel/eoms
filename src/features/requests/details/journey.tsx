"use client";

import clsx from "clsx";
import type { CSSProperties } from "react";
import { RequestGlyph } from "@/components/domain/status";
import { Timestamp } from "@/components/ui/timestamp";
import { MINUTE, SECOND } from "@/constants/time";
import { useNow } from "@/hooks/use-now";
import { formatDuration, formatFullDateTime } from "@/lib/format";
import type { RequestStatus, ServiceRequest } from "@/types/requests";

/** The line between two steps is as long as the time between them, within reason. */
const MINUTES_DRAWN = { min: 4, max: 26 };

type Step = { status: RequestStatus; label: string; at: string | null };

export function Journey({ request }: { request: ServiceRequest }) {
  const now = useNow(5 * SECOND);
  const steps = toSteps(request);

  return (
    <ol className="mt-6 mb-8">
      {steps.map((step, index) => {
        const next = steps[index + 1];
        const until = next?.at ? Date.parse(next.at) : now;
        const waited = step.at && next ? until - Date.parse(step.at) : null;
        return (
          <li
            key={step.label}
            className={clsx("rise", waited === null && "not-last:pb-6")}
            style={{ "--i": index * 2 } as CSSProperties}
          >
            <Milestone step={step} />
            {waited !== null && (
              <Wait duration={waited} status={next.at ? undefined : step.status} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Milestone({ step }: { step: Step }) {
  return (
    <div className="flex items-start gap-4">
      {step.at ? (
        <RequestGlyph key={step.status} status={step.status} className="flip-in mt-0.5 !size-5" />
      ) : (
        <span aria-hidden className="mt-0.5 size-5 rounded-full border-2 border-dashed border-edge" />
      )}
      <div className={step.at ? undefined : "text-soft"}>
        <p className="font-semibold">{step.label}</p>
        {step.at && <Timestamp at={step.at} format={formatFullDateTime} className="text-soft" />}
      </div>
    </div>
  );
}

/** `status` is set while the wait is still going on. */
function Wait({ duration, status }: { duration: number; status?: RequestStatus }) {
  const { min, max } = MINUTES_DRAWN;
  const minutes = Math.min(max, Math.max(min, Math.round(duration / MINUTE)));
  return (
    <div className="my-2 flex items-center gap-4">
      <span
        aria-hidden
        className="journey-line"
        data-open={status}
        style={{ "--minutes": minutes } as CSSProperties}
      />
      <span className="text-soft">
        {formatDuration(duration)}
        {status && " so far"}
      </span>
    </div>
  );
}

function toSteps({
  status,
  createdAt,
  acceptedAt,
  closedAt,
  cancelledBy,
  provider,
}: ServiceRequest): Step[] {
  const requested: Step = { status: "pending", label: "Requested", at: createdAt };
  if (status === "cancelled") {
    const label = cancelledBy ? `Cancelled by ${cancelledBy}` : "Cancelled";
    return [requested, { status, label, at: closedAt }];
  }
  return [
    requested,
    {
      status: "accepted",
      label: provider ? `Accepted by ${provider.name}` : "Accepted",
      at: acceptedAt,
    },
    { status: "completed", label: "Completed", at: closedAt },
  ];
}
