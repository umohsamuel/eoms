// The mini build: these schemas also run in the browser, where the full one weighs 34 KB.
import * as z from "zod/mini";

export const coordinatesSchema = z.object({
  lat: z.number().check(z.gte(-90), z.lte(90)),
  lng: z.number().check(z.gte(-180), z.lte(180)),
});

export const placeSchema = z.extend(coordinatesSchema, { label: z.string() });
