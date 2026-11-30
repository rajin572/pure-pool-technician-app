import type { ReportWaterReading, VisitPool } from "@/api/types";

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Enum value -> label ("LINER_VINYL" -> "Liner Vinyl", "RESIDENTIAL" -> "Residential"). */
const LABELS: Record<string, string> = {
  LINER_VINYL: "Liner / Vinyl",
  POLYESTER_FIBREGLASS: "Polyester / Fibreglass",
  TILE: "Tile",
};
export function humanize(value?: string | null): string {
  if (!value) return "";
  if (LABELS[value]) return LABELS[value];
  return value
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** "09:50 AM" in the phone's timezone (the backend sends UTC; there is no company timezone on the client, qa.md Q-29). */
export function time12(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const h = d.getHours();
  return `${pad2(h % 12 === 0 ? 12 : h % 12)}:${pad2(d.getMinutes())} ${h < 12 ? "AM" : "PM"}`;
}

/** "10/05/2026" */
export function dateDMY(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Number without trailing zeros ("8", "1.5"). */
const num = (v: number) => String(Math.round(v * 100) / 100);

/** "40 m³ · 8 x 4 x 1.5 m" from what the pool has (parts that are missing are left out). */
export function volumeDimensions(pool?: VisitPool | null): string {
  if (!pool) return "";
  const volume = pool.volumeM3 ? `${num(pool.volumeM3)} m³` : "";
  const dims = [pool.length, pool.width, pool.depth].filter((v): v is number => typeof v === "number" && v > 0);
  const size = dims.length ? `${dims.map(num).join(" x ")} m` : "";
  return [volume, size].filter(Boolean).join(" · ");
}

/** "Chlorine · Tile" */
export const waterSurface = (pool?: VisitPool | null) =>
  [humanize(pool?.waterType), humanize(pool?.surfaceType)].filter(Boolean).join(" · ");

/** A maps link for the property: coordinates when known, else the address text. Opens the maps app (or the browser). */
export function mapsUrl(location?: { lat?: number; lng?: number } | null, address?: string): string | null {
  if (location && typeof location.lat === "number" && typeof location.lng === "number")
    return `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  if (address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  return null;
}

/** Same grouping the backend uses (`readingKey` in shared/water.js). */
export function readingKey(name?: string): string {
  const n = String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (n.startsWith("ph")) return "ph";
  if (n.includes("chlor")) return "chlorine";
  if (n.includes("alkal")) return "alkalinity";
  if (n.startsWith("temp")) return "temperature";
  return n;
}

export const readingOf = (readings: ReportWaterReading[] | undefined, key: string) =>
  readings?.find((r) => readingKey(r.name) === key)?.value;
