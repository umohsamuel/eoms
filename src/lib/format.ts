import type { Coordinates } from "./contracts";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const fullDateTime = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "medium",
});

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatFullDateTime = (iso: string) => fullDateTime.format(new Date(iso));

export const formatCoordinates = ({ lat, lng }: Coordinates) =>
  `${lat.toFixed(5)}, ${lng.toFixed(5)}`;

export function formatAge(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  if (seconds < 3) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}
