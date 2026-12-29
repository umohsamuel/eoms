import clsx from "clsx";
import { Info } from "lucide-react";

const SOURCES = [
  { name: "OpenFreeMap", href: "https://openfreemap.org" },
  { name: "© OpenMapTiles", href: "https://www.openmaptiles.org/" },
  { name: "Data from OpenStreetMap", href: "https://www.openstreetmap.org/copyright" },
];

type Props = { opens: "up" | "down"; className?: string };

/** Who made the map, folded into a button. The licence of the map data asks for this. */
export function MapCredit({ opens, className }: Props) {
  return (
    <details className={clsx("map-credit", className)} data-opens={opens}>
      <summary className="map-bar" title="About the map data">
        <span className="icon-button">
          <Info aria-hidden className="size-4.5" />
        </span>
        <span className="sr-only">About the map data</span>
      </summary>
      <p className="map-card">
        {SOURCES.map(({ name, href }) => (
          <a key={name} href={href} rel="noreferrer" target="_blank" className="link">
            {name}
          </a>
        ))}
      </p>
    </details>
  );
}
