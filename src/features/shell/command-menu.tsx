"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Command } from "cmdk";
import { Moon, Pause, Play, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { RequestGlyph } from "@/components/domain/status";
import { DotIcon } from "@/components/brand/dot-icon";
import { PAGE_IDS, PAGES } from "@/constants/pages";
import { REQUEST_STATUS_LABELS } from "@/constants/requests";
import { requestRoute } from "@/constants/routes";
import { useBoard } from "@/hooks/use-requests";
import { toggleTheme } from "@/hooks/use-theme";
import { useConnectionControls, useConnectionStatus } from "@/realtime/use-connection";
import type { BoardItem } from "@/types/requests";

const MAX_RESULTS = 7;
const NO_ITEMS: BoardItem[] = [];

type Props = { open: boolean; onOpenChange: (open: boolean) => void };

export default function CommandMenu({ open, onOpenChange }: Props) {
  const router = useRouter();
  const paused = useConnectionStatus() === "paused";
  const { pause, resume } = useConnectionControls();
  const { data: items = NO_ITEMS } = useBoard();
  const [text, setText] = useState("");

  const terms = text.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (...fields: string[]) => {
    const haystack = fields.join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  };

  const requests = items
    .filter((item) =>
      terms.length === 0
        ? item.status === "pending"
        : matches(item.id, item.customer, item.service, item.status, item.provider?.name ?? ""),
    )
    // By creation time, which never changes, so results hold still while someone is choosing.
    .sort((a, b) =>
      terms.length === 0
        ? a.createdAt.localeCompare(b.createdAt)
        : b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, terms.length === 0 ? 3 : MAX_RESULTS);

  const actions = [
    { label: "Switch between light and dark", icon: Moon, run: toggleTheme },
    paused
      ? { label: "Resume live updates", icon: Play, run: resume }
      : { label: "Pause live updates", icon: Pause, run: pause },
  ].filter(({ label }) => matches(label));
  const pages = PAGE_IDS.filter((id) => matches(PAGES[id].label));

  const change = (next: boolean) => {
    if (!next) setText("");
    onOpenChange(next);
  };
  const choose = (run: () => void) => () => {
    change(false);
    run();
  };

  return (
    <Dialog.Root open={open} onOpenChange={change}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className="panel fixed top-[12dvh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden"
        >
          <Dialog.Title className="sr-only">Find a request or page</Dialog.Title>
          <Command shouldFilter={false} loop label="Find a request or page">
            <div className="flex items-center gap-3 px-6">
              <Search aria-hidden className="size-5 text-soft" />
              <Command.Input
                value={text}
                onValueChange={setText}
                placeholder="Request ID, customer or provider"
                className="h-16 flex-1 bg-transparent text-lg outline-none placeholder:text-soft"
              />
            </div>
            <Command.List className="command-list max-h-[min(28rem,60dvh)] overflow-y-auto overscroll-contain border-t border-line p-2.5">
              <Command.Empty className="px-4 py-8 text-center text-soft">
                Nothing matches “{text}”.
              </Command.Empty>
              {requests.length > 0 && (
                <Command.Group heading={terms.length === 0 ? "Waiting longest" : "Requests"}>
                  {requests.map((item) => (
                    <Item
                      key={item.id}
                      value={item.id}
                      onSelect={choose(() => router.push(requestRoute(item.id)))}
                    >
                      <RequestGlyph status={item.status} />
                      <span className="font-semibold tabular-nums">{item.id}</span>
                      <span className="truncate">{item.customer}</span>
                      <span className="ml-auto text-sm text-soft">
                        {REQUEST_STATUS_LABELS[item.status]}
                      </span>
                    </Item>
                  ))}
                </Command.Group>
              )}
              {pages.length > 0 && (
                <Command.Group heading="Pages">
                  {pages.map((id) => (
                    <Item
                      key={id}
                      value={PAGES[id].label}
                      onSelect={choose(() => router.push(PAGES[id].href))}
                    >
                      <DotIcon name={id} className="size-4" />
                      {PAGES[id].label}
                    </Item>
                  ))}
                </Command.Group>
              )}
              {actions.length > 0 && (
                <Command.Group heading="Actions">
                  {actions.map(({ label, icon: Icon, run }) => (
                    <Item key={label} value={label} onSelect={choose(run)}>
                      <Icon aria-hidden className="size-4" />
                      {label}
                    </Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({
  value,
  onSelect,
  children,
}: {
  value: string;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex h-12 cursor-pointer items-center gap-3.5 rounded-full px-4 data-[selected=true]:bg-lilac-block data-[selected=true]:text-on-lilac data-[selected=true]:*:text-on-lilac"
    >
      {children}
    </Command.Item>
  );
}
