import { listQuerySchema, type RequestListQuery } from "./contracts";

export const DEFAULT_LIST_QUERY = listQuerySchema.parse({});

export function parseListQuery(params: URLSearchParams): RequestListQuery {
  const result = listQuerySchema.safeParse(Object.fromEntries(params));
  return result.success ? result.data : DEFAULT_LIST_QUERY;
}
