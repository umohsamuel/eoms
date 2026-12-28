/*
 * Scroll effects that cost nothing while nobody scrolls. GSAP's ScrollTrigger would do
 * the same, but for as long as it is loaded it runs an animation frame loop, which
 * wakes the page on every frame.
 */

export function onceInView(element: Element, callback: () => void): () => void {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      callback();
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  observer.observe(element);
  return () => observer.disconnect();
}

export function onCrossing(element: Element, report: (progress: number) => void): () => void {
  const measure = () => {
    const { top, height } = element.getBoundingClientRect();
    const progress = (window.innerHeight - top) / (window.innerHeight + height);
    report(Math.min(1, Math.max(0, progress)));
  };
  const stopMeasuring = () => window.removeEventListener("scroll", measure);
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return stopMeasuring();
    measure();
    window.addEventListener("scroll", measure, { passive: true });
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    stopMeasuring();
  };
}
