import { requestListQuerySchema } from "@/schemas/request-list-query";
import { requestsToCsv } from "@/server/export-requests";
import { invalidQuery } from "@/server/http";
import { withSession } from "@/server/route";
import { getRuntime } from "@/server/runtime";

/** Every request that matches the filters, on all pages, as a CSV file. */
export const GET = withSession(({ request }) => {
  const query = requestListQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!query.success) return invalidQuery(query.error);
  return new Response(requestsToCsv(getRuntime().store.findRequests(query.data)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="requests.csv"',
      "Cache-Control": "no-store",
    },
  });
});
