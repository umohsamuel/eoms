"use client";

import clsx from "clsx";
import type { CSSProperties } from "react";
import { RequestGlyph } from "@/components/ui/status";
import { useNow } from "@/hooks/use-now";
import type { RequestStatus, ServiceRequest } from "@/lib/contracts";
import { formatDuration, formatFullDateTime } from "@/lib/format";

const MINUTE = 60_000;
const MAX_DOTS = 26;

type Step = { status: RequestStatus; label: string; at: string | null };

/** What has happened so far. The gaps are to scale: one dot is one minute. */
export function Journey({ request }: { request: ServiceRequest }) {
  const now = useNow(5_000);
  const steps = toSteps(request);

  return (
    <ol className="mb-8">
      {steps.map((step, index) => {
        const next = steps[index + 1];
        const until = next?.at ? Date.parse(next.at) : now;
        const waited = step.at && next ? until - Date.parse(step.at) : null;
        const open = waited !== null && !next?.at;
        return (
          <li
            key={step.label}
            className={clsx("rise", waited === null && "not-last:pb-6")}
            style={{ "--i": index * 2 } as CSSProperties}
          >
            <div className="flex items-start gap-4">
              {step.at ? (
                <RequestGlyph key={step.status} status={step.status} className="flip-in mt-0.5 !size-5" />
              ) : (
                <span aria-hidden className="mt-0.5 size-5 rounded-full border-2 border-dotted border-edge" />
              )}
              <div className={step.at ? undefined : "text-soft"}>
                <p className="font-semibold">{step.label}</p>
                {step.at && (
                  <time dateTime={step.at} className="text-soft tabular-nums">
                    {formatFullDateTime(step.at)}
                  </time>
                )}
              </div>
            </div>
            {waited !== null && (
              <div className="my-2 flex items-center gap-4">
                <span
                  aria-hidden
                  className="journey-gap"
                  data-open={open ? step.status : undefined}
                  style={
                    {
                      "--minutes": Math.min(MAX_DOTS, Math.max(2, Math.round(waited / MINUTE))),
                    } as CSSProperties
                  }
                />
                <span className="text-soft">
                  {formatDuration(waited)}
                  {open && " so far"}
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function toSteps({ status, createdAt, acceptedAt, closedAt, provider }: ServiceRequest): Step[] {
  const requested: Step = { status: "pending", label: "Requested", at: createdAt };
  if (status === "cancelled") {
    return [requested, { status, label: "Cancelled", at: closedAt }];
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
