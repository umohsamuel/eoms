import "server-only";
import { preload } from "react-dom";

/**
 * Has the browser fetch a page's data while its code is still downloading. The
 * query hooks then pick up the response that is already on its way.
 */
export function preloadData(...paths: string[]): void {
  for (const path of paths) preload(path, { as: "fetch", crossOrigin: "anonymous" });
}
