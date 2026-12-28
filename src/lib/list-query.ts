import { listQuerySchema, type RequestListQuery } from "./contracts";

export const DEFAULT_LIST_QUERY = listQuerySchema.parse({});

/** Reads the list's state from a URL. One that makes no sense shows the default list. */
export function parseListQuery(params: URLSearchParams): RequestListQuery {
  const result = listQuerySchema.safeParse(Object.fromEntries(params));
  return result.success ? result.data : DEFAULT_LIST_QUERY;
}
