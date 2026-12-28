"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { ROLE_LABELS } from "@/constants/roles";
import { useCancelRequest } from "@/hooks/use-requests";
import type { Role } from "@/types/auth";
import type { ServiceRequest } from "@/types/requests";

/** Hiding this from viewers is a convenience; the API is what enforces the permission. */
export function CancelRequest({ request, role }: { request: ServiceRequest; role: Role }) {
  const [open, setOpen] = useState(false);
  const cancel = useCancelRequest(request.id);
  const pending = request.status === "pending";

  if (role !== "admin") {
    return pending ? (
      <p className="max-w-80 text-balance">
        You have read-only access. An {ROLE_LABELS.admin} can cancel this request.
      </p>
    ) : null;
  }

  return (
    <div>
      {cancel.isSuccess && (
        <p role="status" className="font-medium">
          Request {request.id} was cancelled.
        </p>
      )}
      {cancel.error && !open && (
        <p role="alert" className="mb-4 max-w-96 font-medium">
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
            <Button>Cancel request</Button>
          </AlertDialog.Trigger>
        )}
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay" />
          <AlertDialog.Content className="dialog panel p-7 sm:p-8">
            <AlertDialog.Title className="display text-4xl">Cancel {request.id}?</AlertDialog.Title>
            <AlertDialog.Description className="mt-4 text-base text-soft">
              {request.customer}&rsquo;s request will not be offered to providers. This cannot be
              undone.
            </AlertDialog.Description>
            {cancel.error && (
              <Notice tone="attention" role="alert" className="mt-5">
                {cancel.error.message}
              </Notice>
            )}
            <div className="mt-8 flex flex-wrap justify-end gap-3">
              <AlertDialog.Cancel asChild>
                <Button variant="secondary" disabled={cancel.isPending}>
                  Keep request
                </Button>
              </AlertDialog.Cancel>
              <Button
                disabled={cancel.isPending || !pending}
                onClick={() => cancel.mutate(undefined, { onSuccess: () => setOpen(false) })}
              >
                {cancel.isPending ? "Cancelling…" : "Cancel request"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
