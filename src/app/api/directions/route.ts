import { z } from "zod";
import { pathLength } from "@/lib/path";
import { coordinatesSchema } from "@/schemas/coordinates";
import { apiError, json } from "@/server/http";
import { withSession } from "@/server/route";
import { findStreetRoute } from "@/server/street-routes";
import type { ApiData } from "@/types/api";
import type { Directions } from "@/types/geo";

/** "51.5,-0.12", as routing services write a point. */
const pointSchema = z
  .string()
  .transform((text) => text.split(",").map(Number))
  .transform(([lat, lng]) => ({ lat, lng }))
  .pipe(coordinatesSchema);

const querySchema = z.object({ from: pointSchema, to: pointSchema });

export const GET = withSession(
  ({ request }) => {
    const query = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    if (!query.success) {
      return apiError(400, "invalid_query", "Give two points, like from=51.5,-0.12&to=51.4,-0.1.");
    }
    const path = findStreetRoute(query.data.from, query.data.to);
    if (!path) return apiError(404, "not_found", "There is no route between these places.");
    return json<ApiData<Directions>>({ data: { meters: Math.round(pathLength(path)), path } });
  },
  { latency: 0.5 },
);
