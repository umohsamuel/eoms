import { PAGE_IDS, PAGES } from "@/constants/pages";
import { ROUTES } from "@/constants/routes";
import { SITE } from "@/constants/site";
import { absoluteUrl } from "@/server/absolute-url";

export const dynamic = "force-static";

/** Tells language models what the app is, in the format of https://llmstxt.org */
export function GET() {
  const pages = PAGE_IDS.map((id) => {
    const { href, label, description } = PAGES[id];
    return `- [${label}](${absoluteUrl(href)}): ${description}`;
  });
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    "EOMS is an operations dashboard for a courier service. Its pages need an account, so there is no public data to read here.",
    "",
    "## Public",
    "",
    `- [Sign in](${absoluteUrl(ROUTES.login)}): Where everyone starts.`,
    "",
    "## Behind sign-in",
    "",
    ...pages,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
