const REVEALED = "revealed";

/** Runs a callback once the page can be seen: at once, or when the page loader starts to leave. */
export function whenRevealed(run: () => void): () => void {
  if (document.documentElement.dataset.boot !== "") {
    run();
    return () => {};
  }
  window.addEventListener(REVEALED, run, { once: true });
  return () => window.removeEventListener(REVEALED, run);
}

/** Lets the page behind the loader start its entrance. */
export function reveal(): void {
  document.documentElement.dataset.boot = "leaving";
  window.dispatchEvent(new Event(REVEALED));
}

export function finishBoot(): void {
  delete document.documentElement.dataset.boot;
  try {
    sessionStorage.setItem("booted", "1");
  } catch {
    // Storage can be blocked. The loader then shows on every full page load.
  }
}
