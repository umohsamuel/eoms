import { STORAGE_KEYS } from "@/constants/storage";
import { save } from "./storage";

/** Uncovers the page. Its entrances have waited for this moment. */
export function reveal(): void {
  document.documentElement.dataset.boot = "leaving";
}

export function finishBoot(): void {
  delete document.documentElement.dataset.boot;
  save("sessionStorage", STORAGE_KEYS.booted, "1");
}
