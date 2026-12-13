const SITE_TIMEZONE = "Asia/Manila";

/**
 * Evaluates strictly on the server clock (Asia/Manila) whether the current
 * calendar month is December. Never call this from client components.
 */
export function isDecemberOnServer(now: Date = new Date()): boolean {
  const month = new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_TIMEZONE,
    month: "numeric",
  }).format(now);
  return month === "12";
}
