import clsx from "clsx";
import Link from "next/link";
import { requestRoute } from "@/constants/routes";

/** Not prefetched: lists hold many of these, and a request's data loads on arrival anyway. */
export function RequestLink({ id, className }: { id: string; className?: string }) {
  return (
    <Link
      href={requestRoute(id)}
      prefetch={false}
      className={clsx("rounded-sm font-semibold tabular-nums underline-offset-4", className)}
    >
      {id}
    </Link>
  );
}
