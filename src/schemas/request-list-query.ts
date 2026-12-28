import * as z from "zod/mini";
import { REQUEST_SORT_FIELDS, REQUEST_STATUSES } from "@/constants/requests";

/** Search, filter, sort and page of the request list, as they appear in a URL. */
export const requestListQuerySchema = z.object({
  search: z._default(z.string().check(z.trim(), z.maxLength(100)), ""),
  status: z._default(z.enum(["all", ...REQUEST_STATUSES]), "all"),
  sort: z._default(z.enum(REQUEST_SORT_FIELDS), "createdAt"),
  order: z._default(z.enum(["asc", "desc"]), "desc"),
  page: z._default(z.coerce.number().check(z.int(), z.gte(1)), 1),
  pageSize: z._default(z.coerce.number().check(z.int(), z.gte(1), z.lte(100)), 10),
});

export const DEFAULT_LIST_QUERY = requestListQuerySchema.parse({});

export function parseListQuery(params: URLSearchParams) {
  const result = requestListQuerySchema.safeParse(Object.fromEntries(params));
  return result.success ? result.data : DEFAULT_LIST_QUERY;
}
