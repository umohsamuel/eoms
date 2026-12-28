import { MINUTE, SECOND } from "@/constants/time";
import type { Coordinates } from "@/types/geo";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

const fullDateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

export const formatDay = (iso: string) => day.format(new Date(iso));
export const formatFullDateTime = (iso: string) => fullDateTime.format(new Date(iso));

export const formatCoordinates = ({ lat, lng }: Coordinates) =>
  `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export function formatAge(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / SECOND);
  if (seconds < 3) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

export const formatClock = (time: string | number) => clock.format(new Date(time));

export function formatDuration(milliseconds: number): string {
  const minutes = Math.floor(milliseconds / MINUTE);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;
