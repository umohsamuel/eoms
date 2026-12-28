import { useSyncExternalStore } from "react";
import { useClockOffset } from "@/components/realtime-provider";
import { SECOND } from "@/constants/time";

let current = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  current = Date.now();
  timer ??= setInterval(() => {
    current = Date.now();
    for (const notify of listeners) notify();
  }, SECOND);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    clearInterval(timer);
    timer = undefined;
  };
}

/** The server's current time, so ages are right on a device whose clock is not. */
export function useNow(step = SECOND): number {
  const offset = useClockOffset();
  return useSyncExternalStore(
    subscribe,
    () => Math.floor((current + offset) / step) * step,
    () => 0,
  );
}
