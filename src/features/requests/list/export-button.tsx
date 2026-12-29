import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { useExportRequests } from "@/hooks/use-requests";
import type { RequestListQuery } from "@/types/requests";

/** Downloads every request that matches the filters, not only the page on screen. */
export function ExportButton({ query }: { query: RequestListQuery }) {
  const { mutate, isPending, error } = useExportRequests();
  const download = () => mutate(query);
  return (
    <>
      <Button
        variant="secondary"
        onClick={download}
        disabled={isPending}
        aria-label="Export CSV"
        className="max-sm:w-11 max-sm:px-0"
      >
        <Download aria-hidden className="size-4" />
        <span className="max-sm:hidden">{isPending ? "Exporting…" : "Export CSV"}</span>
      </Button>
      {error && (
        <ErrorState
          title="The export did not download"
          message={error.message}
          onRetry={download}
          className="order-last w-full"
        />
      )}
    </>
  );
}
