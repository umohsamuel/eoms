/** Calls back when the element scrolls into view for the first time. */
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
