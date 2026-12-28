"use client";

import clsx from "clsx";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Coordinates } from "@/lib/contracts";
import { loadGeography } from "@/lib/map/geography";
import { attachGestures } from "@/lib/map/gestures";
import { MapScene, type Insets, type MapOptions } from "@/lib/map/scene";

const SceneContext = createContext<MapScene | null>(null);

type Props = Partial<MapOptions> & {
  subject: Coordinates[];
  route?: { from: Coordinates; to: Coordinates; flows: boolean } | null;
  className?: string;
  children?: ReactNode;
  interactive?: { label: string; cooperative: boolean };
  onScene?: (scene: MapScene) => void;
};

const EVEN_INSETS: Insets = { top: 28, right: 28, bottom: 28, left: 28 };

export function DotMap({
  subject,
  route = null,
  insets = () => EVEN_INSETS,
  pitch = 9,
  minScale = 1.6,
  maxScale = 16,
  labels = false,
  className,
  children,
  interactive,
  onScene,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const base = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const [scene] = useState(() => new MapScene({ pitch, insets, minScale, maxScale, labels }));

  const cooperative = interactive?.cooperative;

  const subjectKey = JSON.stringify(subject);
  const routeKey = JSON.stringify(route);

  useEffect(() => {
    if (!root.current || !base.current || !overlay.current) return;
    const unmount = scene.mount(root.current, base.current, overlay.current);
    let active = true;
    loadGeography().then(
      (geography) => active && scene.setGeography(geography),
      () => {},
    );
    return () => {
      active = false;
      unmount();
    };
  }, [scene]);

  useEffect(() => scene.setSubject(JSON.parse(subjectKey)), [scene, subjectKey]);
  useEffect(() => scene.setRoute(JSON.parse(routeKey)), [scene, routeKey]);
  useEffect(() => onScene?.(scene), [scene, onScene]);
  useEffect(() => {
    if (!root.current || cooperative === undefined) return;
    return attachGestures(root.current, scene, cooperative);
  }, [scene, cooperative]);

  return (
    <div
      ref={root}
      className={clsx("dot-map overflow-hidden", className)}
      {...(interactive && { role: "region", "aria-label": interactive.label, tabIndex: 0 })}
    >
      <canvas ref={base} aria-hidden className="absolute inset-0 size-full" />
      <canvas ref={overlay} aria-hidden className="absolute inset-0 size-full" />
      <SceneContext value={scene}>{children}</SceneContext>
    </div>
  );
}

type MarkerProps = {
  position: Coordinates;
  glide?: number;
  trail?: boolean;
  className?: string;
  children: ReactNode;
};

export function MapMarker({ position, glide = 0, trail = false, className, children }: MarkerProps) {
  const scene = useContext(SceneContext);
  const element = useRef<HTMLDivElement>(null);
  const { lat, lng } = position;

  useEffect(() => {
    if (!scene || !element.current) return;
    return scene.addMarker(element.current);
  }, [scene]);

  useEffect(() => {
    if (element.current) scene?.moveMarker(element.current, { lat, lng }, glide, trail);
  }, [scene, lat, lng, glide, trail]);

  return (
    <div ref={element} className={clsx("map-marker", className)}>
      <div className="absolute -translate-x-1/2 -translate-y-1/2">{children}</div>
    </div>
  );
}

export function MapCredit({ className }: { className?: string }) {
  return (
    <a
      href="https://www.openstreetmap.org/copyright"
      rel="noreferrer"
      className={clsx("map-credit", className)}
    >
      © OpenStreetMap
    </a>
  );
}
