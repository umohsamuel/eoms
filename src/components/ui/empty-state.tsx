import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-well text-soft">
        <Inbox aria-hidden className="size-7" />
      </span>
      <p className="title">{title}</p>
      {children && <div className="text-soft">{children}</div>}
    </div>
  );
}
