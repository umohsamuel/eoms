"use client";

import clsx from "clsx";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { DotMap, MapCredit, MapMarker } from "@/components/dots/dot-map";
import { useConnection } from "@/components/realtime-provider";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/feedback";
import { ProviderStatusBadge } from "@/components/ui/status";
import { Words } from "@/components/ui/words";
import { useNow } from "@/hooks/use-now";
import { useProviders, useRequestDetail } from "@/hooks/use-operations";
import type { Coordinates, Provider, ServiceRequest } from "@/lib/contracts";
import { formatAge, formatCoordinates } from "@/lib/format";
import { SERVICE_AREA } from "@/lib/map/labels";
import type { MapScene } from "@/lib/map/scene";
import { isStale, locationAge } from "@/lib/realtime/staleness";
import { CourierPin } from "./courier-pin";
import { ProviderRowsSkeleton } from "./live-skeleton";
import { MapControls } from "./map-controls";

/** Simulated providers report every two seconds; pins travel for exactly that long. */
const REPORT_SECONDS = 2;
const LIST_BESIDE_MAP_FROM = 860;
/** Degrees shown either side of a courier without a job. */
const CLOSE_UP = { lat: 0.012, lng: 0.02 };

export function LivePage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [scene, setScene] = useState<MapScene | null>(null);
  const { data: providers, error, isFetching, refetch } = useProviders();
  const now = useNow();
  const selected = providers?.find(({ id }) => id === selectedId);
  const { data: job } = useRequestDetail(selected?.activeRequestId ?? null);

  const select = ({ id }: Provider) => setSelectedId(id === selectedId ? null : id);

  return (
    <div className="live-layout">
      <div className="live-map board">
        <DotMap
          className="absolute inset-0"
          labels
          interactive={{ label: "Map of provider locations", cooperative: false }}
          insets={mapInsets}
          subject={toSubject(selected, job)}
          route={job ? { from: job.pickup, to: job.destination, flows: true } : null}
          onScene={setScene}
        >
          {providers?.map((provider) => (
            <ProviderMarker
              key={provider.id}
              provider={provider}
              stale={isStale(provider.lastLocationAt, now)}
              selected={provider.id === selectedId}
              onSelect={() => select(provider)}
            />
          ))}
          {job && <JobEnds job={job} />}
        </DotMap>
        <h1 className="display corner-label pointer-events-none top-0 left-0 rounded-br-panel text-4xl sm:text-6xl">
          <Words text="Live map" />
        </h1>
        <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2 sm:bottom-5 sm:left-5">
          <MapControls scene={scene} />
          <PauseButton />
        </div>
        <MapCredit className="absolute top-4 right-5 lg:top-auto lg:right-[26rem] lg:bottom-9" />
      </div>

      <div className="live-list panel">
        {error && (
          <ErrorState
            title={providers ? "Providers could not be refreshed" : "Providers did not load"}
            message={error.message}
            onRetry={() => refetch()}
            retrying={isFetching}
            className="m-2.5"
          />
        )}
        {providers?.length === 0 && <EmptyState title="No providers are registered" />}
        {providers && providers.length > 0 && (
          <ul aria-label="Providers" className="p-2.5">
            {providers.map((provider, index) => (
              <ProviderRow
                key={provider.id}
                index={index}
                provider={provider}
                job={provider.id === selectedId ? job : undefined}
                now={now}
                selected={provider.id === selectedId}
                onSelect={() => select(provider)}
              />
            ))}
          </ul>
        )}
        {!providers && !error && <ProviderRowsSkeleton />}
        <FeedCounters />
      </div>
    </div>
  );
}

/** What the camera frames: the whole service area, or one courier and the job they are on. */
function toSubject(selected: Provider | undefined, job: ServiceRequest | undefined): Coordinates[] {
  if (!selected || (selected.activeRequestId && !job)) return SERVICE_AREA;
  // To about a kilometre, so the camera follows in occasional steps and not with every update.
  const lat = Math.round(selected.position.lat * 100) / 100;
  const lng = Math.round(selected.position.lng * 60) / 60;
  if (job) return [{ lat, lng }, job.pickup, job.destination];
  return [
    { lat: lat - CLOSE_UP.lat, lng: lng - CLOSE_UP.lng },
    { lat: lat + CLOSE_UP.lat, lng: lng + CLOSE_UP.lng },
  ];
}

function mapInsets(width: number) {
  const beside = width >= LIST_BESIDE_MAP_FROM;
  return beside
    ? { top: 96, right: 420, bottom: 84, left: 48 }
    : { top: 84, right: 28, bottom: 84, left: 28 };
}

function PauseButton() {
  const { status, pause, resume } = useConnection();
  const paused = status === "paused";
  const Icon = paused ? Play : Pause;
  return (
    <Button
      variant="quiet"
      onClick={paused ? resume : pause}
      className="min-h-[3.25rem] bg-well px-5"
    >
      <Icon aria-hidden className="size-4" />
      {paused ? "Resume updates" : "Pause updates"}
    </Button>
  );
}

function FeedCounters() {
  const { applied, duplicates, outdated } = useConnection();
  return (
    <p
      data-testid="feed-counters"
      className="mt-auto border-t border-line px-5 py-4 text-sm text-soft tabular-nums"
    >
      {applied} updates applied since this page opened. Ignored {duplicates} duplicate and{" "}
      {outdated} out-of-date.
    </p>
  );
}

type MarkerProps = {
  provider: Provider;
  stale: boolean;
  selected: boolean;
  onSelect: () => void;
};

function ProviderMarker({ provider, stale, selected, onSelect }: MarkerProps) {
  const { name, status } = provider;
  const outOfDate = stale && status !== "offline";
  return (
    <MapMarker
      position={provider.position}
      glide={REPORT_SECONDS}
      trail
      className={clsx(selected ? "z-20" : "hover:z-10", status !== "offline" && !selected && "z-1")}
    >
      <button
        type="button"
        data-testid="provider-marker"
        aria-pressed={selected}
        aria-label={`${name}, ${status}${outOfDate ? ", location out of date" : ""}`}
        onClick={onSelect}
        className="marker-button"
      >
        <CourierPin name={name} status={status} stale={outOfDate} selected={selected} />
        <span aria-hidden className="marker-name">
          {name}
        </span>
      </button>
    </MapMarker>
  );
}

function JobEnds({ job }: { job: ServiceRequest }) {
  return (
    <>
      <MapMarker position={job.pickup}>
        <span className="route-end">
          <span className="sr-only">Pickup: {job.pickup.label}</span>
        </span>
      </MapMarker>
      <MapMarker position={job.destination}>
        <span className="route-end" data-end>
          <span className="sr-only">Destination: {job.destination.label}</span>
        </span>
      </MapMarker>
    </>
  );
}

type RowProps = {
  provider: Provider;
  job: ServiceRequest | undefined;
  now: number;
  selected: boolean;
  index: number;
  onSelect: () => void;
};

function ProviderRow({ provider, job, now, selected, index, onSelect }: RowProps) {
  const { id, name, status, position, lastLocationAt, activeRequestId } = provider;
  const stale = isStale(lastLocationAt, now);
  return (
    <li
      data-testid={`provider-${id}`}
      data-selected={selected || undefined}
      className="provider-row rise"
      style={{ "--i": index } as CSSProperties}
    >
      <CourierPin name={name} status={status} stale={stale && status !== "offline"} className="mt-0.5" />
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          {/* The button's ::after covers the row, so the whole row is clickable. */}
          <button
            type="button"
            aria-pressed={selected}
            onClick={onSelect}
            className="truncate text-left font-semibold after:absolute after:inset-0 after:rounded-inner"
          >
            {name}
          </button>
          <span className="text-sm">
            <ProviderStatusBadge status={status} />
          </span>
        </div>
        <p className="text-sm text-soft tabular-nums">{formatCoordinates(position)}</p>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
          <p className={stale ? "font-medium" : "text-soft"}>
            {stale ? "Out of date, seen " : "Updated "}
            {formatAge(locationAge(lastLocationAt, now))}
          </p>
          {activeRequestId && (
            <Link
              href={`/requests/${activeRequestId}`}
              prefetch={false}
              className="relative z-10 font-semibold tabular-nums underline underline-offset-4"
            >
              {activeRequestId}
            </Link>
          )}
        </div>
        {job && (
          <p className="rise mt-2 border-t border-current/20 pt-2 text-sm">
            {job.service} for {job.customer}, {job.pickup.label} to {job.destination.label}
          </p>
        )}
      </div>
    </li>
  );
}
