import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { http } from "@/services/http";
import { FakeEventSource } from "./fake-event-source";

vi.stubGlobal("EventSource", FakeEventSource);
// Unlike a browser's, Node's Request does not accept a relative URL.
http.defaults.baseURL = window.location.origin;
// jsdom has no layout, so nothing is ever measured and nothing moves.
vi.stubGlobal("matchMedia", (media: string) =>
  Object.assign(new EventTarget(), { media, matches: false }),
);

afterEach(() => {
  cleanup();
  FakeEventSource.instances = [];
});
