"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Coordinates } from "@/types/geo";
import { useMap, type MapEngine, type MarkerAnchor } from "./map-engine";

type Props = {
  position: Coordinates;
  /** The part of the marker that points at the position. */
  anchor?: MarkerAnchor;
  /** How long the marker takes to slide to a new position. */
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
  glideSeconds = 0,
  children,
}: Props & { map: MapEngine }) {
  const [marker] = useState(() => map.createMarker(position, anchor));
  const { lat, lng } = position;

  useEffect(() => {
    marker.show();
    return marker.hide;
  }, [marker]);

  useEffect(() => marker.moveTo({ lat, lng }, glideSeconds), [marker, lat, lng, glideSeconds]);

  return createPortal(children, marker.content);
}
