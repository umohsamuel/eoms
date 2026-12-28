import { describe, expect, it } from "vitest";
import { REQUEST_STATUSES } from "@/constants/requests";
import { requestListQuerySchema } from "@/schemas/request-list-query";
import { OperationsStore } from "@/server/store";

const query = (input: Record<string, unknown> = {}) => requestListQuerySchema.parse(input);

describe("seed data", () => {
  it("has at least 30 requests covering every status, and at least 5 providers", () => {
    const store = new OperationsStore();
    expect(store.requestCount).toBeGreaterThanOrEqual(30);
    for (const status of REQUEST_STATUSES) expect(store.summary()[status]).toBeGreaterThan(0);
    expect(store.listProviders().length).toBeGreaterThanOrEqual(5);
  });
});

describe("queryRequests", () => {
  const store = new OperationsStore();

  it("returns every request exactly once across the pages", () => {
    const first = store.queryRequests(query({ pageSize: 10 }));
    const ids = Array.from({ length: first.meta.totalPages }, (_, index) =>
      store.queryRequests(query({ pageSize: 10, page: index + 1 })).data.map(({ id }) => id),
    ).flat();
    expect(first.data).toHaveLength(10);
    expect(ids).toHaveLength(first.meta.totalItems);
    expect(new Set(ids).size).toBe(store.requestCount);
  });

  it("combines search with the status filter and reports the filtered total", () => {
    const [sample] = store.queryRequests(query({ status: "accepted" })).data;
    const byProvider = store.queryRequests(
      query({ status: "accepted", search: sample.provider?.name.toUpperCase() }),
    );
    expect(byProvider.data.map(({ id }) => id)).toContain(sample.id);
    expect(byProvider.data.every(({ status }) => status === "accepted")).toBe(true);
    expect(byProvider.meta.totalItems).toBe(byProvider.data.length);
  });

  it("sorts both ways and keeps unassigned requests last when sorting by provider", () => {
    const all = (sort: string, order: string) =>
      store.queryRequests(query({ sort, order, pageSize: 100 })).data;
    const ascending = all("createdAt", "asc").map(({ createdAt }) => createdAt);
    expect(ascending).toEqual([...ascending].sort());

    for (const order of ["asc", "desc"]) {
      const providers = all("provider", order).map(({ provider }) => provider);
      const firstEmpty = providers.indexOf(null);
      expect(firstEmpty).toBeGreaterThan(0);
      expect(providers.slice(firstEmpty).every((provider) => provider === null)).toBe(true);
    }
  });

  it("clamps a page past the end to the last page", () => {
    const { meta, data } = store.queryRequests(query({ page: 999, pageSize: 10 }));
    expect(meta.page).toBe(meta.totalPages);
    expect(data.length).toBeGreaterThan(0);
  });
});
