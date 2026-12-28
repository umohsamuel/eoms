/*
 * Scroll effects that cost nothing while nobody scrolls. GSAP's ScrollTrigger would do
 * the same, but for as long as it is loaded it runs an animation frame loop, which
 * wakes the page on every frame.
 */

export function onceInView(
  element: Element,
  callback: () => void,
  rootMargin = "0px 0px -12% 0px",
): () => void {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      callback();
    },
    { rootMargin },
  );
  observer.observe(element);
  return () => observer.disconnect();
}
