import clsx from "clsx";
import { TriangleAlert } from "lucide-react";
import { Button } from "./button";

type ErrorStateProps = {
  title: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
};

export function ErrorState({ title, message, onRetry, retrying, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={clsx(
        "flex flex-wrap items-center gap-x-6 gap-y-4 rounded-inner bg-well p-5 text-ink",
        className,
      )}
    >
      <div className="flex min-w-56 flex-1 gap-3">
        <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-attention" />
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-soft">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} disabled={retrying}>
          {retrying ? "Retrying…" : "Try again"}
        </Button>
      )}
    </div>
  );
}

type Query = {
  data: unknown;
  error: Error | null;
  isFetching: boolean;
  refetch: () => unknown;
};

/** What went wrong with a query, if anything did. Data that loaded earlier stays on screen. */
export function QueryError({
  query,
  subject,
  className,
}: {
  query: Query;
  subject: string;
  className?: string;
}) {
  const { data, error, isFetching, refetch } = query;
  if (!error) return null;
  const outdated = data !== undefined;
  return (
    <ErrorState
      title={`${subject} ${outdated ? "could not be refreshed" : "did not load"}`}
      message={
        outdated ? `${error.message} You are seeing the last version that loaded.` : error.message
      }
      onRetry={() => void refetch()}
      retrying={isFetching}
      className={className}
    />
  );
}
