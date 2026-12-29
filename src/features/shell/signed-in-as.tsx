import { ROLE_LABELS } from "@/constants/roles";
import { initials } from "@/lib/format";
import type { User } from "@/types/auth";

export function SignedInAs({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3 pl-4">
      <span
        aria-hidden
        className="rail-avatar grid size-9 shrink-0 place-items-center rounded-full bg-ink text-sm font-semibold text-board"
      >
        {initials(user.name)}
      </span>
      <div className="rail-label min-w-0 leading-tight whitespace-nowrap">
        <p className="font-semibold">{user.name}</p>
        <p className="text-sm text-soft">{ROLE_LABELS[user.role]}</p>
      </div>
    </div>
  );
}
