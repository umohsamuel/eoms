import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES, type PageMeta } from "@/lib/contracts";
import { plural } from "@/lib/format";

/** With more pages than this, a dot for each would be too small to aim at. */
const MAX_DOTS = 12;

type Props = {
  meta: PageMeta | undefined;
  pageSize: number;
  disabled: boolean;
  onPage: (page: number) => void;
  onPageSize: (size: number) => void;
};

export function Pagination({ meta, pageSize, disabled, onPage, onPageSize }: Props) {
  const page = meta?.page ?? 1;
  const totalPages = meta?.totalPages ?? 1;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-line px-3 pt-4 pb-1 sm:px-4">
      <p role="status" className="text-soft">
        {meta
          ? `${plural(meta.totalItems, "request")}, page ${page} of ${totalPages}`
          : "Loading requests…"}
      </p>
      <label className="flex items-center gap-2 text-soft">
        Rows
        <select
          aria-label="Rows per page"
          value={pageSize}
          onChange={(event) => onPageSize(Number(event.target.value))}
          className="h-10 rounded-full bg-well px-3 font-medium text-ink"
        >
          {[...new Set([...PAGE_SIZES, pageSize])].map((size) => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>
      <nav aria-label="Pages" className="ml-auto flex items-center gap-1">
        <Button
          variant="quiet"
          onClick={() => onPage(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span className="max-sm:hidden">Previous</span>
        </Button>
        {totalPages > 1 && totalPages <= MAX_DOTS && (
          <ol className="flex max-sm:hidden">
            {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
              <li key={number}>
                <button
                  type="button"
                  className="page-dot"
                  aria-label={`Page ${number}`}
                  aria-current={number === page ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => onPage(number)}
                />
              </li>
            ))}
          </ol>
        )}
        <Button
          variant="quiet"
          onClick={() => onPage(page + 1)}
          disabled={disabled || page >= totalPages}
          aria-label="Next page"
        >
          <span className="max-sm:hidden">Next</span>
          <ArrowRight aria-hidden className="size-4" />
        </Button>
      </nav>
    </div>
  );
}
