import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";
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
        <RequestLink id={original.id} className="hover:underline" />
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
      <Lines below={formatDay(getValue())}>
        <Timestamp at={getValue()} />
      </Lines>
    ),
  }),
  column.accessor("updatedAt", {
    header: "Last update",
    cell: ({ getValue }) => (
      <Lines below={<Age at={getValue()} />}>
        <Timestamp at={getValue()} />
      </Lines>
    ),
  }),
]);

function Lines({ children, below }: { children: ReactNode; below: ReactNode }) {
  return (
    <>
      <span className="block font-medium">{children}</span>
      <span className="block truncate text-sm text-soft">{below}</span>
    </>
  );
}
