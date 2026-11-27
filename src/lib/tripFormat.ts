/* Times in trip.ts are written in each place's local time with its offset.
   These helpers read the local part as written, so a 10:20 landing in LA shows as 10:20. */

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parts(local: string) {
  const [y, m, d] = local.slice(0, 10).split("-").map(Number);
  const [hh, mm] = local.slice(11, 16).split(":").map(Number);
  return { y, m, d, hh, mm };
}

export function clock(local: string): string {
  const { hh, mm } = parts(local);
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
}

export function day(local: string): string {
  const { y, m, d } = parts(local);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAYS[wd]}, ${MONTHS[m - 1]} ${d}`;
}

export function duration(fromIso: string, toIso: string): string {
  const mins = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000);
  if (!Number.isFinite(mins) || mins <= 0) return "";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}

export function nights(fromIso: string, toIso: string): number {
  const a = parts(fromIso);
  const b = parts(toIso);
  return Math.max(0, Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000));
}

export function mapLink(address: string): string {
  return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address);
}

export function telLink(phone: string): string {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}

export function googleFlightLink(number: string, departIso: string): string {
  return "https://www.google.com/search?q=" + encodeURIComponent(`${number} flight status ${departIso.slice(0, 10)}`);
}
