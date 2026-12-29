"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { preconnect } from "react-dom";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TILE_HOST } from "@/constants/map";
import { useTheme } from "@/hooks/use-theme";
import { onceInView } from "@/lib/scroll";
import type { Coordinates, RouteParts } from "@/types/geo";
import { loadMap } from "./load-map";
import {
  MapContext,
  type Gestures,
  type MapEngine,
  type Padding,
  type StreetsState,
} from "./map-engine";
import { FullScreenContext, useFullScreen } from "./use-full-screen";

/** Start loading shortly before the map scrolls into view. */
const LOAD_AHEAD = "400px";
const EVEN_PADDING: Padding = { top: 48, right: 48, bottom: 48, left: 48 };
const evenPadding = () => EVEN_PADDING;

type Props = {
  /** What the map shows, for people who cannot see it. */
  label: string;
  /** The places to keep in view. `null` leaves the view as it is. */
  subject: Coordinates[] | null;
  route?: RouteParts | null;
  /** Room to leave for whatever lies on top of the map. Must be the same function on every render. */
  padding?: (width: number) => Padding;
  gestures?: Gestures;
  className?: string;
  children?: ReactNode;
};

/** A street map. The library behind it is large, so it loads on its own, once it is needed. */
export function StreetMap({
  label,
  subject,
  route = null,
  padding = evenPadding,
  gestures = "free",
  className,
  children,
}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const fullScreen = useFullScreen(frame);
  const [map, setMap] = useState<MapEngine | null>(null);
  const [streets, setStreets] = useState<StreetsState>("loading");
  const theme = useTheme();
  const subjectKey = JSON.stringify(subject);
  const routeKey = JSON.stringify(route);
  preconnect(TILE_HOST, { crossOrigin: "anonymous" });

  useEffect(() => {
    const element = container.current!;
    let opened: MapEngine | undefined;
    let closed = false;
    const open = async () => {
      try {
        const { openMap } = await loadMap();
        if (closed) return;
        opened = openMap(element, { label, gestures, padding, onStreets: setStreets });
        setMap(opened);
      } catch {
        // The library did not load, or this browser has no WebGL 2.
        if (!closed) setStreets("failed");
      }
    };
    const stopWaiting = onceInView(element, open, LOAD_AHEAD);
    return () => {
      closed = true;
      stopWaiting();
      opened?.remove();
    };
  }, [label, gestures, padding]);

  useEffect(() => {
    const places = JSON.parse(subjectKey);
    if (places) map?.setSubject(places);
  }, [map, subjectKey]);
  useEffect(() => map?.setRoute(JSON.parse(routeKey)), [map, routeKey]);
  useEffect(() => map?.setTheme(theme), [map, theme]);
  // With no page around the map, there is no scrolling to leave to it.
  const cooperative = gestures === "cooperative" && !fullScreen.on;
  useEffect(() => map?.setCooperative(cooperative), [map, cooperative]);

  return (
    <div
      ref={frame}
      className={clsx("street-map", !fullScreen.on && className)}
      data-streets={streets}
      data-full-screen={fullScreen.on || undefined}
    >
      <div ref={container} className="size-full" />
      <FullScreenContext value={fullScreen}>
        <MapContext value={map}>{children}</MapContext>
      </FullScreenContext>
      {streets === "failed" && (
        <Notice tone="info" role="status" className="map-notice">
          <p>
            {map
              ? "The streets did not load. The markers are still in the right place."
              : "The map could not start in this browser."}
          </p>
          {map && (
            <Button variant="secondary" onClick={map.reload}>
              Try again
            </Button>
          )}
        </Notice>
      )}
    </div>
  );
}
