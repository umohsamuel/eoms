import type { Coordinates } from "@/lib/contracts";

/** Opposite corners of the part of London the providers work in. */
export const SERVICE_AREA: Coordinates[] = [
  { lat: 51.549, lng: -0.199 },
  { lat: 51.4605, lng: -0.006 },
];

/** Neighbourhood names for orientation. Minor ones appear once there is room. */
export const LABELS: (Coordinates & { name: string; minor?: boolean })[] = [
  { name: "City", lat: 51.5144, lng: -0.0918 },
  { name: "Westminster", lat: 51.4985, lng: -0.1337 },
  { name: "Camden", lat: 51.5392, lng: -0.1426 },
  { name: "Hackney", lat: 51.545, lng: -0.0553 },
  { name: "Greenwich", lat: 51.4779, lng: -0.0094 },
  { name: "Brixton", lat: 51.4613, lng: -0.1156 },
  { name: "Canary Wharf", lat: 51.5054, lng: -0.0235 },
  { name: "Kensington", lat: 51.5001, lng: -0.1925 },
  { name: "Clapham", lat: 51.462, lng: -0.138, minor: true },
  { name: "Battersea", lat: 51.4735, lng: -0.1583, minor: true },
  { name: "Islington", lat: 51.5385, lng: -0.0992, minor: true },
  { name: "Shoreditch", lat: 51.5265, lng: -0.0786, minor: true },
  { name: "Bermondsey", lat: 51.4966, lng: -0.0637, minor: true },
  { name: "Peckham", lat: 51.4742, lng: -0.0692, minor: true },
  { name: "Deptford", lat: 51.4786, lng: -0.0263, minor: true },
  { name: "Bow", lat: 51.5287, lng: -0.0181, minor: true },
  { name: "Soho", lat: 51.5136, lng: -0.1337, minor: true },
  { name: "Paddington", lat: 51.5173, lng: -0.1785, minor: true },
  { name: "Chelsea", lat: 51.4875, lng: -0.1687, minor: true },
  { name: "Vauxhall", lat: 51.4861, lng: -0.1229, minor: true },
  { name: "Holloway", lat: 51.5528, lng: -0.1176, minor: true },
  { name: "Hampstead", lat: 51.5566, lng: -0.1781, minor: true },
  { name: "Stratford", lat: 51.5416, lng: -0.0035, minor: true },
  { name: "Wapping", lat: 51.5057, lng: -0.0584, minor: true },
];
