import type { ReactNode } from "react";
import type { RequestStatus } from "@/types/requests";

type Props = { status?: RequestStatus; children: ReactNode };

/** The top of a request, in the colour of its status. */
export function StatusHero({ status, children }: Props) {
  return (
    <section
      aria-label="Request"
      data-status={status}
      className="status-block rounded-panel p-inset pt-3"
    >
      {children}
    </section>
  );
}

export function RequestTitle({ children }: { children: string }) {
  return (
    <h1 className="display mt-4 text-page tabular-nums">{children}</h1>
  );
}
