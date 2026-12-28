import { useSyncExternalStore } from "react";
import { useClockOffset } from "@/components/realtime-provider";

let current = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  current = Date.now();
  timer ??= setInterval(() => {
    current = Date.now();
    for (const notify of listeners) notify();
  }, 1_000);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    timer = undefined;
  };
}

/**
 * The server's current time, so ages are right on a device whose clock is not.
 * All components share one timer; `step` limits how often this one re-renders.
 */
export function useNow(step = 1_000): number {
  const offset = useClockOffset();
  return useSyncExternalStore(
    subscribe,
    () => Math.floor((current + offset) / step) * step,
    () => 0,
  );
}
