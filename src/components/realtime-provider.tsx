"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { API_ROUTES } from "@/constants/api";
import { QUERY_KEYS } from "@/constants/query-keys";
import { goToLogin } from "@/lib/navigation";
import {
  applyEventToCache,
  refreshBoard,
  refreshRequestCollections,
  resynchronise,
} from "@/lib/realtime/apply-event";
import { EventLedger } from "@/lib/realtime/event-ledger";
import { INITIAL_SNAPSHOT, LiveConnection } from "@/lib/realtime/live-connection";
import { authService } from "@/services/auth-service";

const REFRESH_DELAY_MS = 750;

const LedgerContext = createContext<EventLedger | null>(null);
const ConnectionContext = createContext<LiveConnection | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [{ ledger, connection, dispose }] = useState(() => {
    const ledger = new EventLedger();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const connection = new LiveConnection({
      createSource: () => new EventSource(API_ROUTES.events),
      onEvent: (event) => {
        const verdict = ledger.accept(event);
        if (verdict !== "applied") return verdict;
        applyEventToCache(queryClient, event);
        if (event.type === "request.created") refreshBoard(queryClient);
        if (event.type !== "provider.updated") {
          refreshTimer ??= setTimeout(() => {
            refreshTimer = undefined;
            refreshRequestCollections(queryClient);
          }, REFRESH_DELAY_MS);
        }
        return verdict;
      },
      onResync: () => void resynchronise(queryClient),
      onFailure: () => {
        // If the stream failed because the session ended, this 401 triggers the redirect.
        void queryClient.fetchQuery({
          queryKey: QUERY_KEYS.me,
          queryFn: ({ signal }) => authService.me(signal),
          staleTime: 0,
          retry: false,
        }).catch(() => {});
      },
      onSessionExpired: () => goToLogin("expired"),
    });

    const dispose = () => {
      clearTimeout(refreshTimer);
      refreshTimer = undefined;
      connection.stop();
    };
    return { ledger, connection, dispose };
  });

  useEffect(() => {
    connection.start();
    window.addEventListener("online", connection.retryNow);
    return () => {
      window.removeEventListener("online", connection.retryNow);
      dispose();
    };
  }, [connection, dispose]);

  return (
    <LedgerContext value={ledger}>
      <ConnectionContext value={connection}>{children}</ConnectionContext>
    </LedgerContext>
  );
}

export function useLedger(): EventLedger {
  const ledger = useContext(LedgerContext);
  if (!ledger) throw new Error("useLedger must be used inside RealtimeProvider");
  return ledger;
}

const CLOCK_PRECISION_MS = 500;

/** Server clock minus this device's, rounded so that network jitter does not re-render anything. */
export function useClockOffset(): number {
  const connection = useContext(ConnectionContext);
  if (!connection) throw new Error("useClockOffset must be used inside RealtimeProvider");
  return useSyncExternalStore(
    connection.subscribe,
    () =>
      Math.round(connection.getSnapshot().clockOffsetMs / CLOCK_PRECISION_MS) * CLOCK_PRECISION_MS,
    () => 0,
  );
}

export function useConnection() {
  const connection = useContext(ConnectionContext);
  if (!connection) throw new Error("useConnection must be used inside RealtimeProvider");
  const snapshot = useSyncExternalStore(
    connection.subscribe,
    connection.getSnapshot,
    () => INITIAL_SNAPSHOT,
  );
  return { ...snapshot, pause: connection.pause, resume: connection.start };
}
