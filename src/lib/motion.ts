import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);
gsap.defaults({ duration: 0.6, ease: "power3.out" });

/** Checked when an animation is about to start, so a changed setting applies at once. */
export function motionAllowed(): boolean {
  return window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
}

export { gsap, useGSAP };
