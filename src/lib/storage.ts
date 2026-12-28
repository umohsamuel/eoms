import { STORAGE_KEYS } from "@/constants/storage";

type Area = "localStorage" | "sessionStorage";
type Key = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/** A browser can refuse storage. The choice then simply lasts until the page is reloaded. */
export function save(area: Area, key: Key, value: string | null): void {
  try {
    if (value === null) window[area].removeItem(key);
    else window[area].setItem(key, value);
  } catch {}
}

/** Runs in <head>, before the first paint, so that saved choices do not flash or jump. */
export const restoreChoicesScript = `try{
var root=document.documentElement,theme=localStorage.getItem("${STORAGE_KEYS.theme}"),rail=localStorage.getItem("${STORAGE_KEYS.rail}");
if(theme==="light"||theme==="dark")root.dataset.theme=theme;
if(rail==="wide"||rail==="narrow")root.dataset.rail=rail;
if(!sessionStorage.getItem("${STORAGE_KEYS.booted}"))root.dataset.boot="";
}catch(e){}`;
