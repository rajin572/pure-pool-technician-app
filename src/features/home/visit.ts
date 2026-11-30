import type { HomeVisit, VisitType } from "@/api/types";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad2 = (n: number) => String(n).padStart(2, "0");

/** "Tuesday, 17 May" from the backend day string (YYYY-MM-DD), without a timezone shift. */
export function dateLabel(isoDay: string): string {
  const [y, m, d] = isoDay.split("-").map(Number);
  if (!y || !m || !d) return "";
  const date = new Date(y, m - 1, d);
  return `${WEEKDAYS[date.getDay()]}, ${d} ${MONTHS[m - 1]}`;
}

/** "Morning" / "Afternoon" / "Evening" from the phone's clock. */
export function greeting(now = new Date()): string {
  const h = now.getHours();
  return h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
}

/** "14:30" in the phone's timezone. */
export const timeLabel = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/** "Aug 31" */
export const shortDateLabel = (iso: string) => {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
};

const TYPE_LABEL: Record<VisitType, string> = {
  MAINTENANCE: "Maintenance",
  INSTALLATION: "Installation",
  REPAIR: "Repair",
  EXTRA: "Extra visit",
  EMERGENCY: "Emergency",
  INSPECTION: "Inspection",
};

/** The visit has no frequency: show its own title, else the type. */
export const visitTitle = (v: HomeVisit) => v.title?.trim() || TYPE_LABEL[v.type] || "Visit";

export const visitAddress = (v: HomeVisit) => {
  const p = v.poolId?.propertyId;
  return [p?.address, p?.city].filter(Boolean).join(", ") || v.poolId?.name || "";
};

export const visitCustomer = (v: HomeVisit) => v.customerId?.name ?? "";
