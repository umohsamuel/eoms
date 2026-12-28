"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DotMap, MapCredit, MapMarker } from "@/components/dots/dot-map";
import { CourierPin } from "@/components/live/courier-pin";
import { ErrorState } from "@/components/ui/feedback";
import { useProviders } from "@/hooks/use-operations";
import { SERVICE_AREA } from "@/lib/map/labels";
import type { MapScene } from "@/lib/map/scene";
import { motionAllowed } from "@/lib/motion";
import { onCrossing } from "@/lib/scroll";
import type { ProviderStatus } from "@/lib/contracts";

const GROUPS: { status: ProviderStatus; label: string }[] = [
  { status: "busy", label: "on a job" },
  { status: "available", label: "free" },
  { status: "offline", label: "offline" },
];
const INSETS = { top: 90, right: 36, bottom: 44, left: 36 };
/** Pixels the river travels while the panel crosses the screen. */
const DRIFT = 70;

export function CrewPanel() {
  const { data: providers, error, isFetching, refetch } = useProviders();
  const section = useRef<HTMLElement>(null);
  const [scene, setScene] = useState<MapScene | null>(null);

  // Scrolling makes the Thames run through the dots.
  useEffect(() => {
    if (!scene || !section.current || !motionAllowed()) return;
    return onCrossing(section.current, (progress) => scene.drift((0.5 - progress) * 2 * DRIFT));
  }, [scene]);

  return (
    <section
      ref={section}
      aria-labelledby="crew-title"
      className="block-lilac relative min-h-[26rem] overflow-hidden rounded-panel"
    >
      <DotMap
        className="crew-map absolute inset-0"
        pitch={11}
        insets={() => INSETS}
        subject={SERVICE_AREA}
        onScene={setScene}
      >
        {providers?.map((provider) => (
          <MapMarker key={provider.id} position={provider.position} glide={2}>
            <CourierPin name={provider.name} status={provider.status} className="on-lilac" />
          </MapMarker>
        ))}
        <MapCredit className="absolute bottom-6 left-6 sm:left-7" />
      </DotMap>
      <div className="pointer-events-none relative flex flex-wrap items-start justify-between gap-x-6 gap-y-2 p-6 sm:p-7">
        <h2 id="crew-title" className="title crew-text">
          Where the crew is
        </h2>
        {providers && (
          <ul className="crew-text flex flex-wrap gap-x-5 font-semibold">
            {GROUPS.map(({ status, label }) => (
              <li key={status}>
                {providers.filter((provider) => provider.status === status).length} {label}
              </li>
            ))}
          </ul>
        )}
      </div>
      {error && !providers && (
        <div className="relative px-6 text-ink">
          <ErrorState
            title="Providers did not load"
            message={error.message}
            onRetry={() => refetch()}
            retrying={isFetching}
          />
        </div>
      )}
      <Link
        href="/live"
        className="absolute right-5 bottom-5 flex h-11 items-center gap-2 rounded-full bg-on-lilac px-5 font-semibold text-lilac-block transition-transform duration-200 hover:scale-[1.03]"
      >
        Open live map
        <ArrowUpRight aria-hidden className="size-4" />
      </Link>
    </section>
  );
}
