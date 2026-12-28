import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { act, useSyncExternalStore } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RealtimeProvider } from "@/components/realtime-provider";
import { CancelRequest } from "@/components/requests/cancel-request";
import { RequestsPage } from "@/components/requests/requests-page";
import { listQuerySchema, type Role, type ServiceRequest } from "@/lib/contracts";
import { createQueryClient } from "@/lib/query-client";
import { OperationsStore } from "@/server/store";
import { FakeEventSource } from "./fake-event-source";

// Next.js re-renders useSearchParams readers on history.replaceState; do the same here.
vi.mock("next/navigation", () => ({
  useSearchParams: () => {
    const search = useSyncExternalStore(
      (notify) => {
        const original = window.history.replaceState;
        window.history.replaceState = (...args) => {
          original.apply(window.history, args);
          notify();
        };
        return () => {
          window.history.replaceState = original;
        };
      },
      () => window.location.search,
    );
    return new URLSearchParams(search);
  },
}));

type Handler = (
  url: URL,
  init?: RequestInit,
) => Response | undefined | Promise<Response | undefined>;

let store: OperationsStore;
let override: Handler;
const calls: string[] = [];

/** Serves the real store over a fake fetch. `override` lets a test change single responses. */
async function fakeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(String(input), "http://localhost");
  calls.push(`${init?.method ?? "GET"} ${url.pathname}`);
  const overridden = await override(url, init);
  if (overridden) return overridden;
  if (url.pathname === "/api/requests/summary") return Response.json({ data: store.summary() });
  if (url.pathname === "/api/requests") {
    const query = listQuerySchema.parse(Object.fromEntries(url.searchParams));
    return Response.json(store.queryRequests(query));
  }
  const cancel = url.pathname.match(/^\/api\/requests\/(.+)\/cancel$/);
  if (cancel) {
    const result = store.cancelRequest(cancel[1]);
    if (result.outcome === "cancelled") return Response.json({ data: result.request });
  }
  return new Response(null, { status: 404 });
}

const failure = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

beforeEach(() => {
  store = new OperationsStore();
  override = () => undefined;
  calls.length = 0;
  window.history.replaceState(null, "", "/requests");
  vi.stubGlobal("fetch", fakeFetch);
});

function renderApp(ui: React.ReactNode) {
  const onUnauthorized = vi.fn();
  render(
    <QueryClientProvider client={createQueryClient(onUnauthorized)}>
      <RealtimeProvider>{ui}</RealtimeProvider>
    </QueryClientProvider>,
  );
  return { user: userEvent.setup(), onUnauthorized };
}

const bodyRows = () => within(screen.getAllByRole("rowgroup")[1]).getAllByRole("row");

describe("request list", () => {
  it("filters by status and search, and pages through the results", async () => {
    const { user } = renderApp(<RequestsPage />);
    expect(await screen.findByText("36 requests, page 1 of 4")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(await screen.findByText("36 requests, page 2 of 4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Page 4" }));
    expect(await screen.findByText("36 requests, page 4 of 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();

    // Changing a filter goes back to page one.
    const statuses = within(screen.getByRole("group", { name: "Status" }));
    await user.click(statuses.getByRole("radio", { name: "Accepted 5" }));
    expect(await screen.findByText("5 requests, page 1 of 1")).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(5);

    await user.type(screen.getByRole("searchbox"), "nobody has this name");
    expect(await screen.findByText("No requests match these filters")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(await screen.findByText("36 requests, page 1 of 4")).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("");
  });

  it("sorts through the API and announces the direction", async () => {
    const { user } = renderApp(<RequestsPage />);
    await screen.findByText("36 requests, page 1 of 4");
    await user.click(screen.getByRole("button", { name: "Customer" }));

    const header = screen.getByRole("columnheader", { name: "Customer" });
    expect(header).toHaveAttribute("aria-sort", "ascending");
    const [first] = store.queryRequests(listQuerySchema.parse({ sort: "customer", order: "asc" })).data;
    await waitFor(() => expect(bodyRows()[0]).toHaveTextContent(first.id));
  });

  it("explains a failed load and recovers when retried", async () => {
    let broken = true;
    override = (url) =>
      broken && url.pathname === "/api/requests"
        ? failure(400, "broken", "The list is unavailable.")
        : undefined;
    const { user } = renderApp(<RequestsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Requests did not load");
    expect(alert).toHaveTextContent("The list is unavailable.");

    broken = false;
    await user.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("36 requests, page 1 of 4")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a live status change, and a late older event does not undo it", async () => {
    renderApp(<RequestsPage />);
    await screen.findByText("36 requests, page 1 of 4");
    const request = store
      .queryRequests(listQuerySchema.parse({}))
      .data.find(({ status }) => status === "pending") as ServiceRequest;
    const row = () => screen.getByRole("link", { name: request.id }).closest("tr");

    const event = (sequence: number, status: string) => ({
      eventId: `evt-${sequence}-${status}`,
      sequence,
      occurredAt: request.updatedAt,
      entityId: request.id,
      type: "request.updated",
      changes: {
        status,
        provider: null,
        updatedAt: request.updatedAt,
        acceptedAt: null,
        closedAt: null,
      },
    });
    act(() => FakeEventSource.latest.emit("update", event(request.version + 2, "accepted")));
    await waitFor(() => expect(row()).toHaveTextContent("Accepted"));
    act(() => FakeEventSource.latest.emit("update", event(request.version + 1, "pending")));
    expect(row()).toHaveTextContent("Accepted");
  });

  it("ends the session on any 401", async () => {
    override = () => failure(401, "session_expired", "Your session has expired.");
    const { onUnauthorized } = renderApp(<RequestsPage />);
    await waitFor(() => expect(onUnauthorized).toHaveBeenCalled());
  });
});

describe("cancelling", () => {
  const pendingRequest = () =>
    store.listAllRequests().find(({ status }) => status === "pending") as ServiceRequest;
  const renderCancel = (role: Role) =>
    renderApp(<CancelRequest request={pendingRequest()} role={role} />);
  const cancelCalls = () => calls.filter((call) => call.endsWith("/cancel"));

  it("asks first, then sends one request however often the button is pressed", async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    override = async (url) => {
      if (url.pathname.endsWith("/cancel")) await gate;
      return undefined;
    };
    const { user } = renderCancel("admin");
    const { id } = pendingRequest();

    await user.click(screen.getByRole("button", { name: "Cancel request" }));
    expect(cancelCalls()).toHaveLength(0);

    const dialog = screen.getByRole("alertdialog");
    await user.dblClick(within(dialog).getByRole("button", { name: "Cancel request" }));
    expect(within(dialog).getByRole("button", { name: "Cancelling…" })).toBeDisabled();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    release();
    expect(await screen.findByText(`Request ${id} was cancelled.`)).toBeInTheDocument();
    expect(cancelCalls()).toHaveLength(1);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("keeps the dialog open with the reason when the API refuses", async () => {
    override = (url) =>
      url.pathname.endsWith("/cancel")
        ? failure(409, "not_pending", "Request is already accepted.")
        : undefined;
    const { user } = renderCancel("admin");
    await user.click(screen.getByRole("button", { name: "Cancel request" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel request" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("already accepted");
    expect(cancelCalls()).toHaveLength(1);
  });

  it("offers viewers no cancel action", () => {
    renderCancel("viewer");
    expect(screen.queryByRole("button", { name: "Cancel request" })).not.toBeInTheDocument();
    expect(screen.getByText(/read-only access/)).toBeInTheDocument();
  });
});
