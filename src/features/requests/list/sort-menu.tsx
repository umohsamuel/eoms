import { Select } from "@/components/ui/select";
import type { RequestListQuery, RequestSortField } from "@/types/requests";

type Order = Pick<RequestListQuery, "sort" | "order">;

const CHOICES: { label: string; sort: RequestSortField; order: "asc" | "desc" }[] = [
  { label: "Newest first", sort: "createdAt", order: "desc" },
  { label: "Oldest first", sort: "createdAt", order: "asc" },
  { label: "Latest update first", sort: "updatedAt", order: "desc" },
  { label: "Oldest update first", sort: "updatedAt", order: "asc" },
  { label: "Status, Pending first", sort: "status", order: "asc" },
  { label: "Status, Cancelled first", sort: "status", order: "desc" },
  { label: "Customer, A to Z", sort: "customer", order: "asc" },
  { label: "Customer, Z to A", sort: "customer", order: "desc" },
  { label: "Provider, A to Z", sort: "provider", order: "asc" },
  { label: "Provider, Z to A", sort: "provider", order: "desc" },
  { label: "Request, lowest first", sort: "id", order: "asc" },
  { label: "Request, highest first", sort: "id", order: "desc" },
];

type Props = { sort: Order["sort"]; order: Order["order"]; onChange: (order: Order) => void };

/** Sorts where the rows are stacked and there are no column headers to press. */
export function SortMenu({ sort, order, onChange }: Props) {
  return (
    <div className="sort-menu">
      <Select
        label="Sort"
        value={CHOICES.findIndex((choice) => choice.sort === sort && choice.order === order)}
        onChange={(event) => {
          const { sort, order } = CHOICES[Number(event.target.value)];
          onChange({ sort, order });
        }}
      >
        {CHOICES.map(({ label }, index) => (
          <option key={label} value={index}>
            {label}
          </option>
        ))}
      </Select>
    </div>
  );
}
