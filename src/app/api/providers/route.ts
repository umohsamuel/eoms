import { json } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";
import type { ApiData } from "@/types/api";
import type { Provider } from "@/types/providers";

export const GET = withSession(() =>
  json<ApiData<Provider[]>>({ data: getRuntime().store.listProviders() }),
);
