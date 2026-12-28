import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";

gsap.registerPlugin(useGSAP);
gsap.defaults({ duration: 0.6, ease: "power3.out" });

export function motionAllowed(): boolean {
  return window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
}

export { gsap, useGSAP };
