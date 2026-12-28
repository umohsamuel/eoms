import clsx from "clsx";
import { formatClock } from "@/lib/format";

type Props = {
  at: string | number;
  format?: (at: string | number) => string;
  className?: string;
};

export function Timestamp({ at, format = formatClock, className }: Props) {
  return (
    <time dateTime={new Date(at).toISOString()} className={clsx("tabular-nums", className)}>
      {format(at)}
    </time>
  );
}
