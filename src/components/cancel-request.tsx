"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useCancelRequest } from "@/hooks/use-operations";
import type { Role, ServiceRequest } from "@/lib/contracts";

/**
 * The cancel action with its confirmation and outcome messages. Hiding it from
 * viewers is a convenience; the API is what enforces the permission.
 */
export function CancelRequest({ request, role }: { request: ServiceRequest; role: Role }) {
  const [open, setOpen] = useState(false);
  const cancel = useCancelRequest(request.id);
  const pending = request.status === "pending";

  if (role !== "admin") {
    return pending ? (
      <p className="mt-3 text-sm text-muted">
        You have read-only access. An Operations Admin can cancel this request.
      </p>
    ) : null;
  }

  return (
    <>
      {cancel.isSuccess && (
        <p
          role="status"
          className="mt-4 rounded-md bg-completed-soft px-4 py-3 text-sm text-completed"
        >
          Request {request.id} was cancelled.
        </p>
      )}
      {cancel.error && !open && (
        <p role="alert" className="mt-4 rounded-md bg-danger-soft px-4 py-3 text-sm">
          {cancel.error.message}
        </p>
      )}
      <AlertDialog.Root
        open={open}
        onOpenChange={(next) => {
          // Closing mid-request would hide the outcome.
          if (cancel.isPending) return;
          if (next) cancel.reset();
          setOpen(next);
        }}
      >
        {pending && (
          <AlertDialog.Trigger asChild>
            <Button variant="primary" className="mt-4">
              Cancel request
            </Button>
          </AlertDialog.Trigger>
        )}
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-[1200] bg-ink/50" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-[1200] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg bg-surface p-6 shadow-xl">
            <AlertDialog.Title className="text-lg font-semibold">
              Cancel {request.id}?
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-muted">
              {request.customer}&rsquo;s request will not be offered to providers. This cannot be
              undone.
            </AlertDialog.Description>
            {cancel.error && (
              <p role="alert" className="mt-4 rounded-md bg-danger-soft px-3 py-2.5 text-sm">
                {cancel.error.message}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary" disabled={cancel.isPending}>
                  Keep request
                </Button>
              </AlertDialog.Cancel>
              <Button
                variant="primary"
                disabled={cancel.isPending || !pending}
                onClick={() => cancel.mutate(undefined, { onSuccess: () => setOpen(false) })}
              >
                {cancel.isPending ? "Cancelling…" : "Cancel request"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
