import { API_ROUTES } from "@/constants/api";
import type { ApiData } from "@/types/api";
import type { Coordinates, Directions } from "@/types/geo";
import { http } from "./http";

export const directionsService = {
  async get(from: Coordinates, to: Coordinates, signal?: AbortSignal): Promise<Directions> {
    const { data } = await http.get<ApiData<Directions>>(API_ROUTES.directions(from, to), {
      signal,
    });
    return data.data;
  },
};
