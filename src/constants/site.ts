/** How the app introduces itself: in a tab, when it is shared or installed, and in search results. */
export const SITE = {
  name: "EOMS",
  title: "EOMS · Operations dashboard",
  description: "Manage service requests and track providers on a live map.",
  locale: "en_GB",
} as const;

/** The same values as in `src/styles/tokens.css`, for the places that cannot read CSS. */
export const SITE_COLORS = {
  groundLight: "#e6ece4",
  groundDark: "#0a1411",
  board: "#13211c",
} as const;
