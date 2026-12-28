import type * as z from "zod/mini";
import type { coordinatesSchema } from "@/schemas/coordinates";

export type Coordinates = z.infer<typeof coordinatesSchema>;

export type Place = Coordinates & { label: string };
