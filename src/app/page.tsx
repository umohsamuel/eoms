import { redirect } from "next/navigation";
import { HOME_ROUTE } from "@/constants/routes";

export default function RootPage() {
  redirect(HOME_ROUTE);
}
