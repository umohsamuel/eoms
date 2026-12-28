import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_SIZES } from "@/constants/requests";
import { plural } from "@/lib/format";
import type { PageMeta } from "@/types/api";
import { pagesToShow } from "./pages-to-show";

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
    <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line p-3 pt-4">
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
          className="h-control rounded-full bg-panel outlined px-3 font-medium text-ink"
        >
          {[...new Set([...PAGE_SIZES, pageSize])].map((size) => (
            <option key={size}>{size}</option>
          ))}
        </select>
      </label>
      <nav aria-label="Pages" className="ml-auto flex items-center gap-2">
        <Button
          variant="secondary"
          onClick={() => onPage(page - 1)}
          disabled={disabled || page <= 1}
          aria-label="Previous page"
        >
          <ArrowLeft aria-hidden className="size-4" />
          <span className="max-sm:hidden">Previous</span>
        </Button>
        {totalPages > 1 && (
          <ol className="flex items-center gap-1 max-sm:hidden">
            {pagesToShow(page, totalPages).map((number, index) => (
              <li key={number ?? `gap-${index}`}>
                {number === null ? (
                  <span className="px-1 text-soft">…</span>
                ) : (
                  <button
                    type="button"
                    className="page-number"
                    aria-label={`Page ${number}`}
                    aria-current={number === page ? "page" : undefined}
                    disabled={disabled}
                    onClick={() => onPage(number)}
                  >
                    {number}
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}
        <Button
          variant="secondary"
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
