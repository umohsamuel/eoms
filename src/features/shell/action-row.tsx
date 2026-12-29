import type { LucideIcon } from "lucide-react";

type Props = { icon: LucideIcon; label: string; onClick: () => void; disabled?: boolean };

/** Something to do, in the sidebar or the phone menu, where the pages look the same. */
export function ActionRow({ icon: Icon, label, onClick, disabled }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      className="flex h-control w-full items-center gap-4 rounded-full px-4 font-medium text-soft transition-colors hover:text-ink disabled:opacity-50"
    >
      <Icon aria-hidden className="h-5 w-5.5 shrink-0" />
      <span className="rail-label">{label}</span>
    </button>
  );
}
