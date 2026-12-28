import { usePathname } from "next/navigation";
import { PAGE_IDS, PAGES, type PageId } from "@/constants/pages";

export function useActivePage(): PageId | undefined {
  const pathname = usePathname();
  return PAGE_IDS.find((id) => {
    const { href } = PAGES[id];
    return pathname === href || pathname.startsWith(`${href}/`);
  });
}
