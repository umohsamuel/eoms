import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";
import { FakeEventSource } from "./fake-event-source";

vi.stubGlobal("EventSource", FakeEventSource);
// jsdom has no layout, so nothing is ever measured and nothing moves.
vi.stubGlobal("matchMedia", (media: string) =>
  Object.assign(new EventTarget(), { media, matches: false }),
);

afterEach(() => {
  cleanup();
  FakeEventSource.instances = [];
});
