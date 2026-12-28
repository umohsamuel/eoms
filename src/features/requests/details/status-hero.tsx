import type { ReactNode } from "react";
import type { RequestStatus } from "@/types/requests";

type Props = { status?: RequestStatus; children: ReactNode };

/** The top of a request, in the colour of its status. */
export function StatusHero({ status, children }: Props) {
  return (
    <section
      aria-label="Request"
      data-status={status}
      className="status-block rounded-panel p-6 pt-4 sm:p-9 sm:pt-6"
    >
      {children}
    </section>
  );
}

export function RequestTitle({ children }: { children: string }) {
  return (
    <h1 className="display mt-6 text-[clamp(3.25rem,10vw,8.5rem)] tabular-nums">{children}</h1>
  );
}
