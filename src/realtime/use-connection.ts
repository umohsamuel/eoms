"use client";

import { useContext, useSyncExternalStore, type Context } from "react";
import { SECOND } from "@/constants/time";
import { INITIAL_SNAPSHOT, type ConnectionSnapshot } from "./live-connection";
import { ConnectionContext, LedgerContext } from "./realtime-provider";

function useRequired<T>(context: Context<T | null>): T {
  const value = useContext(context);
  if (!value) throw new Error("This hook must be used inside RealtimeProvider");
  return value;
}

export const useLedger = () => useRequired(LedgerContext);

/**
 * Follows one part of the connection's state. A component re-renders only when its
 * part changes, which matters because several events arrive every second.
 */
function useSnapshot<T>(select: (snapshot: ConnectionSnapshot) => T): T {
  const connection = useRequired(ConnectionContext);
  return useSyncExternalStore(
    connection.subscribe,
    () => select(connection.getSnapshot()),
    () => select(INITIAL_SNAPSHOT),
  );
}

export const useConnectionStatus = () => useSnapshot(({ status }) => status);
export const useFeedCounts = () => useSnapshot(({ counts }) => counts);

/** To the second, because several changes can arrive within one. */
export const useLastChangeAt = () =>
  useSnapshot(({ lastChangeAt }) => lastChangeAt && Math.floor(lastChangeAt / SECOND) * SECOND);

const CLOCK_PRECISION_MS = 500;

/** Server clock minus this device's, rounded so that network jitter does not re-render anything. */
export const useClockOffset = () =>
  useSnapshot(
    ({ clockOffsetMs }) => Math.round(clockOffsetMs / CLOCK_PRECISION_MS) * CLOCK_PRECISION_MS,
  );

export function useConnectionControls() {
  const connection = useRequired(ConnectionContext);
  return { pause: connection.pause, resume: connection.start };
}
