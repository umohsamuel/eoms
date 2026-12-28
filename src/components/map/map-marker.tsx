"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Coordinates } from "@/types/geo";
import { useMap, type MapEngine, type MarkerAnchor } from "./map-engine";

type Props = {
  position: Coordinates;
  /** The part of the marker that points at the position. */
  anchor?: MarkerAnchor;
  /** The way to `position` from the one before, for a marker that moves. */
  trail?: Coordinates[];
  /** How long the marker takes for the trail. */
  glideSeconds?: number;
  children: ReactNode;
};

export function MapMarker(props: Props) {
  const map = useMap();
  return map && <PlacedMarker map={map} {...props} />;
}

function PlacedMarker({
  map,
  position,
  anchor = "center",
  trail,
  glideSeconds = 0,
  children,
}: Props & { map: MapEngine }) {
  const [marker] = useState(() => map.createMarker(position, anchor));

  useEffect(() => {
    marker.show();
    return marker.hide;
  }, [marker]);

  useEffect(
    () => marker.moveAlong(trail ?? [position], glideSeconds),
    [marker, trail, position, glideSeconds],
  );

  return createPortal(children, marker.content);
}
