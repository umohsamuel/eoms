"use client";

import { useMemo, useRef, useState, type PointerEvent } from "react";
import { loadMap } from "@/components/map/load-map";
import { EmptyState } from "@/components/ui/empty-state";
import { QueryError } from "@/components/ui/error-state";
import { PageHeading } from "@/components/ui/page-heading";
import { EASE } from "@/constants/motion";
import { useProviders } from "@/hooks/use-providers";
import { useBoard } from "@/hooks/use-requests";
import { motionAllowed } from "@/lib/motion";
import { toLife } from "@/lib/request-life";
import { Porthole } from "./porthole";
import { providerRecords, type ProviderRecord } from "./provider-records";
import { RosterSkeleton } from "./providers-skeleton";
import { RosterRow } from "./roster-row";

const NO_RECORD: ProviderRecord = { completed: 0, medianMinutes: 0 };
/** The round map trails a little behind the mouse. */
const TRAIL = `transform 500ms ${EASE.out}`;

export function ProvidersPage() {
  const query = useProviders();
  const { data: providers, error } = query;
  const { data: board } = useBoard();
  const records = useMemo(() => providerRecords((board ?? []).map(toLife)), [board]);
  const porthole = useRef<HTMLDivElement>(null);
  const [pointedId, setPointedId] = useState<string | null>(null);
  const [lastPointedId, setLastPointedId] = useState<string | null>(null);
  const pointed = providers?.find(({ id }) => id === lastPointedId);

  const follow = (cell: HTMLElement, y: number) => {
    const { right } = cell.querySelector("h2 > span")!.getBoundingClientRect();
    Object.assign(porthole.current!.style, {
      transition: pointedId === null || !motionAllowed() ? "none" : TRAIL,
      transform: `translate(${right}px, ${y}px)`,
    });
  };

  const point = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const cell = (event.target as Element).closest<HTMLElement>("[data-provider]");
    const id = cell?.dataset.provider ?? null;
    if (cell) follow(cell, event.clientY);
    if (id === pointedId) return;
    setPointedId(id);
    if (id) setLastPointedId(id);
  };

  /** The mouse is on its way to a name, and the round map should not be empty when it gets there. */
  const prepare = (event: PointerEvent) => {
    if (event.pointerType === "mouse" && porthole.current?.checkVisibility()) void loadMap();
  };

  return (
    <div
      onPointerEnter={prepare}
      onPointerOver={point}
      onPointerMove={point}
      onPointerLeave={() => setPointedId(null)}
    >
      <PageHeading>Providers</PageHeading>
      <QueryError query={query} subject="Providers" className="mb-4" />
      {!providers && !error && <RosterSkeleton />}
      {providers?.length === 0 && <EmptyState title="No providers are registered" />}
      <ul className="panel p-1 empty:hidden sm:p-3">
        {providers?.map((provider, index) => (
          <RosterRow
            key={provider.id}
            provider={provider}
            record={records.get(provider.id) ?? NO_RECORD}
            index={index}
          />
        ))}
      </ul>

      <Porthole ref={porthole} provider={pointed} open={pointedId !== null} />
    </div>
  );
}
