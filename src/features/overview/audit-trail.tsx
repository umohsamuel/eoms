"use client";

import { useMemo, useState } from "react";
import { RequestLink } from "@/components/domain/request-link";
import { RequestStatusBadge } from "@/components/domain/status";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";
import { Select } from "@/components/ui/select";
import { Timestamp } from "@/components/ui/timestamp";
import { REQUEST_STATUS_LABELS, REQUEST_STATUSES } from "@/constants/requests";
import { formatDay, formatDuration, formatExactClock } from "@/lib/format";
import type { Life } from "@/lib/request-life";
import type { RequestStatus } from "@/types/requests";
import { auditTrail, type Change } from "./insights";

const PAGE = 8;
const COLUMNS = ["Time", "Who", "Changed to", "Details", "Request"];

export function AuditTrail({ lives }: { lives: Life[] }) {
  const [status, setStatus] = useState<RequestStatus | "all">("all");
  const [shown, setShown] = useState(PAGE);
  const trail = useMemo(() => auditTrail(lives), [lives]);
  const matches = status === "all" ? trail : trail.filter((change) => change.status === status);
  const days = Map.groupBy(matches.slice(0, shown), ({ time }) => formatDay(time));

  return (
    <Panel
      title="Audit trail"
      note="Every change to a request: when, by whom, and to what."
      aside={
        <Select
          label="Show"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as RequestStatus | "all");
            setShown(PAGE);
          }}
        >
          <option value="all">All changes</option>
          {REQUEST_STATUSES.map((value) => (
            <option key={value} value={value}>
              {REQUEST_STATUS_LABELS[value]}
            </option>
          ))}
        </Select>
      }
    >
      {/* Explicit roles: rows become blocks on phones, which would drop the built-in ones. */}
      <table role="table" aria-label="Audit trail" className="audit">
        <thead role="rowgroup">
          <tr role="row">
            {COLUMNS.map((name) => (
              <th key={name} role="columnheader" scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        {[...days].map(([day, changes]) => (
          <tbody key={day} role="rowgroup">
            <tr role="row" className="audit-day">
              <th role="rowheader" scope="rowgroup" colSpan={COLUMNS.length}>
                {day}
              </th>
            </tr>
            {changes.map((change) => (
              <Row key={change.key} change={change} />
            ))}
          </tbody>
        ))}
      </table>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-soft tabular-nums">
          {Math.min(shown, matches.length)} of {matches.length} changes
        </p>
        {shown < matches.length && (
          <Button variant="secondary" onClick={() => setShown(shown + PAGE)}>
            Show more
          </Button>
        )}
      </div>
    </Panel>
  );
}

function Row({ change }: { change: Change }) {
  const { time, who, role, status, item } = change;
  return (
    <tr role="row" className="row-in">
      <td role="cell" data-column="time">
        <Timestamp at={time} format={formatExactClock} className="text-soft" />
      </td>
      <td role="cell" data-column="who">
        <span className="font-medium">{who}</span> <span className="text-sm text-soft">{role}</span>
      </td>
      <td role="cell" data-column="status">
        <RequestStatusBadge status={status} />
      </td>
      <td role="cell" data-column="details" className="text-soft">
        {describe(change)}
      </td>
      <td role="cell" data-column="request">
        <RequestLink id={item.id} />
      </td>
    </tr>
  );
}

function describe({ status, item, after }: Change): string {
  if (status === "pending") return item.service;
  return `${status === "completed" ? "Took" : "Waited"} ${formatDuration(after)}`;
}
