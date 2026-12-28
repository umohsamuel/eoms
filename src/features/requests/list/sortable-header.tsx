import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import type { ReactNode } from "react";

const DIRECTIONS = {
  asc: { icon: ArrowUp, aria: "ascending" },
  desc: { icon: ArrowDown, aria: "descending" },
} as const;

type Props = {
  column: string;
  sorted: "asc" | "desc" | false;
  onSort?: (event: unknown) => void;
  children: ReactNode;
};

export function SortableHeader({ column, sorted, onSort, children }: Props) {
  const Icon = sorted ? DIRECTIONS[sorted].icon : ChevronsUpDown;
  return (
    <th
      role="columnheader"
      scope="col"
      data-column={column}
      aria-sort={sorted ? DIRECTIONS[sorted].aria : undefined}
    >
      <button type="button" onClick={onSort} className={clsx("sort-button", sorted && "is-sorted")}>
        {children}
        <Icon aria-hidden className="size-3.5" />
      </button>
    </th>
  );
}
