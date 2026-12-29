"use client";

import { useMap } from "@/components/map/map-engine";
import { useMapZoom } from "@/components/map/use-map-zoom";
import { MAP_ZOOM } from "@/constants/map";
import { groupOverlapping } from "@/lib/cluster";
import type { Provider } from "@/types/providers";
import { ProviderCluster } from "./provider-cluster";
import { ProviderMarker } from "./provider-marker";

/** Closer than this, the marker of a group covers the one next to it. */
const OVERLAP_PIXELS = 42;

type Props = {
  providers: Provider[];
  selectedId: string | null;
  onSelect: (provider: Provider) => void;
};

/** One marker for each provider, or for each group of them while the map is zoomed out. */
export function ProviderMarkers({ providers, selectedId, onSelect }: Props) {
  const map = useMap();
  const zoom = useMapZoom(map);
  if (!map || zoom === null) return null;

  // The selected provider always keeps a marker of their own.
  const selected = providers.filter(({ id }) => id === selectedId);
  const others = providers.filter(({ id }) => id !== selectedId);
  const groups = [
    ...selected.map((provider) => [provider]),
    ...(zoom < MAP_ZOOM.separate
      ? groupOverlapping(others, zoom, OVERLAP_PIXELS)
      : others.map((provider) => [provider])),
  ];
  const leaders = groups.map(([first]) => first);

  return groups.map((members) => {
    const [first] = members;
    return members.length > 1 ? (
      <ProviderCluster
        key={`group-${first.id}`}
        members={members}
        crew={leaders}
        onOpen={() => map.show(members.map(({ position }) => position))}
      />
    ) : (
      <ProviderMarker
        key={first.id}
        provider={first}
        crew={leaders}
        selected={first.id === selectedId}
        onSelect={() => onSelect(first)}
      />
    );
  });
}
