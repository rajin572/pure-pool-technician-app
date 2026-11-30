/** Currency formatting via Intl (no extra dependency). Pass your own ISO code/locale. */
export function formatCurrency(amount: number | string | null | undefined, currency = "USD", locale = "en-US") {
  const n = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency }).format(isNaN(n) ? 0 : n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}

export function formatDate(value?: string | Date | null, locale = "en-US") {
  if (!value) return "";
  const d = new Date(value);
  return isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });
}

/** "5 min ago", "2 days ago" - for notifications / feeds. */
export function timeAgo(value?: string | Date | null) {
  if (!value) return "";
  const diff = Math.max(0, Date.now() - new Date(value).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d > 1 ? "s" : ""} ago`;
  return formatDate(value);
}

/** Strip HTML tags (for previews of CMS content). */
export const stripHtml = (html?: string | null) =>
  (html ?? "").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
