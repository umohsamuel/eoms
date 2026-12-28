const SOURCES = [
  { name: "OpenFreeMap", href: "https://openfreemap.org" },
  { name: "© OpenMapTiles", href: "https://www.openmaptiles.org/" },
  { name: "Data from OpenStreetMap", href: "https://www.openstreetmap.org/copyright" },
];

/** The licence of the map data requires this wherever the map is shown. */
export function MapCredit() {
  return (
    <p className="map-credit">
      {SOURCES.map(({ name, href }) => (
        <a key={name} href={href} rel="noreferrer" target="_blank">
          {name}
        </a>
      ))}
    </p>
  );
}
