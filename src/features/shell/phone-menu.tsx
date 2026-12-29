"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Moon, Search, Sun } from "lucide-react";
import { useRef, type CSSProperties, type ReactNode } from "react";
import { Wordmark } from "@/components/brand/wordmark";
import { IconButton } from "@/components/ui/icon-button";
import { toggleTheme, useTheme } from "@/hooks/use-theme";
import type { User } from "@/types/auth";
import { ActionRow } from "./action-row";
import { Burger } from "./burger";
import { LivePanel } from "./live-panel";
import { SignOut } from "./sign-out";
import { SignedInAs } from "./signed-in-as";

type Props = {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSearch: () => void;
};

/** What the sidebar holds besides the pages, which phones have at the bottom of the screen. */
export default function PhoneMenu({ user, open, onOpenChange, onSearch }: Props) {
  const dark = useTheme() === "dark";
  const searching = useRef(false);
  const opener = useRef<Element | null>(null);

  function search() {
    searching.current = true;
    onOpenChange(false);
    onSearch();
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay phone-menu-overlay" />
        <Dialog.Content
          aria-describedby={undefined}
          className="phone-menu board"
          onOpenAutoFocus={() => (opener.current = document.activeElement)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // The search has its own field to type in.
            if (!searching.current && opener.current instanceof HTMLElement) opener.current.focus();
            searching.current = false;
          }}
        >
          <Dialog.Title className="sr-only">Menu</Dialog.Title>
          <div className="flex h-12 items-center justify-between px-2">
            <Wordmark className="h-5" />
            <Dialog.Close asChild>
              <IconButton label="Close menu">
                <Burger crossed />
              </IconButton>
            </Dialog.Close>
          </div>
          <div className="space-y-3 p-2">
            <Item index={1}>
              <SignedInAs user={user} />
            </Item>
            <Item index={2}>
              <LivePanel />
            </Item>
            <Item index={3}>
              <ActionRow icon={Search} label="Find a request" onClick={search} />
              <ActionRow
                icon={dark ? Sun : Moon}
                label={dark ? "Use light theme" : "Use dark theme"}
                onClick={toggleTheme}
              />
              <SignOut />
            </Item>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({ index, children }: { index: number; children: ReactNode }) {
  return (
    <div className="rise" style={{ "--i": index } as CSSProperties}>
      {children}
    </div>
  );
}
