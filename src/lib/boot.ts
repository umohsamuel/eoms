const REVEALED = "revealed";

export function whenRevealed(run: () => void): () => void {
  if (document.documentElement.dataset.boot !== "") {
    run();
    return () => {};
  }
  window.addEventListener(REVEALED, run, { once: true });
  return () => window.removeEventListener(REVEALED, run);
}

export function reveal(): void {
  document.documentElement.dataset.boot = "leaving";
  window.dispatchEvent(new Event(REVEALED));
}

export function finishBoot(): void {
  delete document.documentElement.dataset.boot;
  try {
    sessionStorage.setItem("booted", "1");
  } catch {
  }
}
