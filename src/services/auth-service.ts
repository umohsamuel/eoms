import { API_ROUTES } from "@/constants/api";
import type { SessionInfo } from "@/types/auth";
import { http } from "./http";

export const authService = {
  async login(email: string, password: string): Promise<SessionInfo> {
    const { data } = await http.post<SessionInfo>(API_ROUTES.login, { email, password });
    return data;
  },

  async logout(): Promise<void> {
    await http.post(API_ROUTES.logout);
  },

  async me(signal?: AbortSignal): Promise<SessionInfo> {
    const { data } = await http.get<SessionInfo>(API_ROUTES.me, { signal });
    return data;
  },
};
