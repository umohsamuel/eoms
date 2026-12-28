import { MINUTE, SECOND } from "@/constants/time";
import type { Coordinates } from "@/types/geo";

type Moment = string | number;

/** A formatter takes a few milliseconds to make, so each one waits until something needs it. */
function dateFormat(options: Intl.DateTimeFormatOptions) {
  let formatter: Intl.DateTimeFormat | undefined;
  return (at: Moment) => {
    formatter ??= new Intl.DateTimeFormat("en-GB", options);
    return formatter.format(new Date(at));
  };
}

export const formatDay = dateFormat({ day: "numeric", month: "short" });
export const formatClock = dateFormat({ hour: "2-digit", minute: "2-digit" });
export const formatExactClock = dateFormat({ hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const formatFullDateTime = dateFormat({ dateStyle: "medium", timeStyle: "medium" });

export const formatCoordinates = ({ lat, lng }: Coordinates) =>
  `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export const formatKilometers = (meters: number) => `${(meters / 1000).toFixed(1)} km`;

export function formatAge(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / SECOND);
  if (seconds < 3) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

export function formatDuration(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / MINUTE);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2);
