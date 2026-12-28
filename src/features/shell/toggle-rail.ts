import { EASE } from "@/constants/motion";
import { STORAGE_KEYS } from "@/constants/storage";
import { motionAllowed } from "@/lib/motion";
import { save } from "@/lib/storage";

const NARROW_BELOW_PX = 150;

/**
 * Lays the page out once at its new width and slides it there, instead of
 * laying it out again on every frame of the change.
 */
export function toggleRail(content: HTMLElement): void {
  const root = document.documentElement;
  const left = () => parseFloat(getComputedStyle(content).paddingLeft);
  const before = left();
  root.dataset.rail = before < NARROW_BELOW_PX ? "wide" : "narrow";
  save("localStorage", STORAGE_KEYS.rail, root.dataset.rail);
  content.animate([{ transform: `translateX(${before - left()}px)` }, { transform: "none" }], {
    duration: motionAllowed() ? 420 : 0,
    easing: EASE.out,
  });
}
