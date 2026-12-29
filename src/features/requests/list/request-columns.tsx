import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Age } from "@/components/domain/age";
import { RequestLink } from "@/components/domain/request-link";
import { RequestStatusBadge } from "@/components/domain/status";
import { Timestamp } from "@/components/ui/timestamp";
import { formatDay } from "@/lib/format";
import type { ServiceRequest } from "@/types/requests";

export const features = tableFeatures({ rowSortingFeature, rowPaginationFeature });

const column = createColumnHelper<typeof features, ServiceRequest>();

export const columns = column.columns([
  column.accessor("id", {
    header: "Request",
    cell: ({ row: { original } }) => (
      <Lines below={original.service}>
        <RequestLink id={original.id} />
      </Lines>
    ),
  }),
  column.accessor("customer", {
    header: "Customer",
    cell: ({ row: { original } }) => (
      <Lines below={`${original.pickup.label} to ${original.destination.label}`}>
        {original.customer}
      </Lines>
    ),
  }),
  column.accessor((request) => request.provider?.name ?? null, {
    id: "provider",
    header: "Provider",
    cell: ({ getValue }) => getValue() ?? <span className="text-soft">Unassigned</span>,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <RequestStatusBadge key={getValue()} status={getValue()} />,
  }),
  column.accessor("createdAt", {
    header: "Created",
    cell: ({ getValue }) => (
      <Lines joined below={formatDay(getValue())}>
        <Timestamp at={getValue()} />
      </Lines>
    ),
  }),
  column.accessor("updatedAt", {
    header: "Last update",
    cell: ({ getValue }) => (
      <Lines joined below={<Age at={getValue()} />}>
        <Timestamp at={getValue()} />
      </Lines>
    ),
  }),
]);

type LinesProps = {
  children: ReactNode;
  below: ReactNode;
  /** Whether the two make one line where the rows are stacked. */
  joined?: boolean;
};

function Lines({ children, below, joined = false }: LinesProps) {
  return (
    <>
      <span className={clsx("block font-medium", joined && "max-[55rem]:inline max-[55rem]:font-normal")}>
        {children}
      </span>
      <span className={clsx("block truncate text-sm text-soft", joined && "max-[55rem]:inline")}>
        {below}
      </span>
    </>
  );
}
