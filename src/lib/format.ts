import { MINUTE, SECOND } from "@/constants/time";
import type { Coordinates } from "@/types/geo";

type Moment = string | number;

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
const fullDateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

export const formatDay = (at: Moment) => day.format(new Date(at));
export const formatClock = (at: Moment) => clock.format(new Date(at));
export const formatFullDateTime = (at: Moment) => fullDateTime.format(new Date(at));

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
