import { describe, expect, it } from "vitest";
import { HOUR, MINUTE, SECOND } from "@/constants/time";
import type { LiveEvent } from "@/schemas/live-event";
import { World } from "@/server/world";

const START = Date.UTC(2026, 0, 1, 9);

function createWorld(at: number) {
  const clock = { now: at };
  return { clock, world: new World(() => clock.now) };
}

const stateOf = ({ store }: World) => ({
  requests: store.listAllRequests(),
  providers: store.listProviders(),
  sequence: store.currentSequence,
});

describe("World", () => {
  it("is the same on every copy of the server, whenever each one started", () => {
    const early = createWorld(START + 5 * MINUTE);
    for (let i = 0; i < 40 * 60; i += 1) {
      early.clock.now += SECOND;
      early.world.catchUp();
    }
    const late = createWorld(early.clock.now);
    expect(stateOf(late.world)).toEqual(stateOf(early.world));
    expect(late.world.store.requestCount).toBeGreaterThan(40);
  });

  it("catches up after a sleep, with one signal to reload instead of every missed event", () => {
    const { clock, world } = createWorld(START + MINUTE);
    const events: LiveEvent[] = [];
    world.store.subscribe((event) => events.push(event));
    const { generation } = world;

    clock.now += 10 * SECOND;
    world.catchUp();
    expect(events.length).toBeGreaterThan(0);
    expect(world.generation).toBe(generation);

    events.length = 0;
    clock.now += 20 * MINUTE;
    world.catchUp();
    expect(events).toEqual([]);
    expect(world.generation).not.toBe(generation);
    expect(stateOf(world)).toEqual(stateOf(createWorld(clock.now).world));
  });

  it("starts over after three hours, with sequence numbers that keep rising", () => {
    const { clock, world } = createWorld(START + 3 * HOUR - SECOND);
    const { generation } = world;
    const last = world.store.currentSequence;
    clock.now += 3 * SECOND;
    world.catchUp();
    expect(world.generation).not.toBe(generation);
    expect(world.store.currentSequence).toBeGreaterThan(last);
    expect(stateOf(world)).toEqual(stateOf(createWorld(clock.now).world));
  });
});
