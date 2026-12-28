import { API_ROUTES } from "@/constants/api";
import type { ApiData } from "@/types/api";
import type { Provider } from "@/types/providers";
import { http } from "./http";

export const providersService = {
  async list(signal?: AbortSignal): Promise<Provider[]> {
    const { data } = await http.get<ApiData<Provider[]>>(API_ROUTES.providers, { signal });
    return data.data;
  },
};
