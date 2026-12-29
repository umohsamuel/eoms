"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CourierMarker } from "@/components/domain/courier-marker";
import { CourierPin } from "@/components/domain/courier-pin";
import { StreetMap } from "@/components/map/street-map";
import { QueryError } from "@/components/ui/error-state";
import { Panel } from "@/components/ui/panel";
import { SERVICE_AREA } from "@/constants/map";
import { liveProviderRoute, ROUTES } from "@/constants/routes";
import { useProviders } from "@/hooks/use-providers";
import { activityOf } from "@/lib/activity";
import type { ProviderStatus } from "@/types/providers";

const GROUPS: { status: ProviderStatus; label: string }[] = [
  { status: "busy", label: "busy" },
  { status: "available", label: "available" },
  { status: "offline", label: "offline" },
];

/** The whole map leads to the live map, and each provider on it to their own place there. */
export function CrewPanel() {
  const query = useProviders();
  const { data: providers } = query;

  return (
    <Panel
      title="Where providers are"
      note={
        providers && (
          <ul className="flex flex-wrap gap-x-4">
            {GROUPS.map(({ status, label }) => (
              <li key={status}>
                <span className="font-semibold text-ink">
                  {providers.filter((provider) => provider.status === status).length}
                </span>{" "}
                {label}
              </li>
            ))}
          </ul>
        )
      }
      className="flex flex-col"
    >
      <QueryError query={query} subject="Providers" className="mt-4" />
      <StreetMap
        className="mt-4 h-96 rounded-inner"
        label="Map of where every provider is"
        gestures="none"
        subject={SERVICE_AREA}
      >
        {providers?.map((provider) => (
          <CourierMarker key={provider.id} provider={provider} crew={providers}>
            <Link
              href={liveProviderRoute(provider.id)}
              prefetch={false}
              title={`${provider.name}, ${activityOf(provider)}`}
              aria-label={`${provider.name}, ${activityOf(provider)}. Show on the live map`}
              className="marker-button"
            >
              <CourierPin name={provider.name} status={provider.status} />
            </Link>
          </CourierMarker>
        ))}
        <Link href={ROUTES.live} className="map-link">
          <span className="map-link-label">
            Open live map
            <ArrowRight aria-hidden className="size-4" />
          </span>
        </Link>
      </StreetMap>
    </Panel>
  );
}
