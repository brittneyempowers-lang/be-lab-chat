import type { APIRoute } from "astro";
import { TRIP, findTraveler } from "../../../lib/trip";

/* One calendar file with every flight and stay, so the phone reminds the traveler too. */
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export const GET: APIRoute = ({ params }) => {
  const t = findTraveler(params.code);
  if (!t) return new Response("Not found", { status: 404 });
  const now = stamp(new Date().toISOString());
  const ev: string[] = [];
  for (const f of t.flights) {
    ev.push(
      "BEGIN:VEVENT", `UID:${t.code}-${f.id}@sozora-trip`, `DTSTAMP:${now}`, `DTSTART:${stamp(f.depart)}`, `DTEND:${stamp(f.arrive)}`,
      `SUMMARY:${text(`✈ ${f.number} ${f.from.code} → ${f.to.code}`)}`,
      `LOCATION:${text(f.from.name)}`,
      `DESCRIPTION:${text(`${f.airline} ${f.number}\nConfirmation: ${f.confirmation}${f.seat ? `\nSeat: ${f.seat}` : ""}\nLive gate and times: open your SOZORA trip link.`)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT24H", `DESCRIPTION:${text(`Check in for ${f.number}`)}`, "END:VALARM",
      "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT3H", `DESCRIPTION:${text(`Head to the airport for ${f.number}`)}`, "END:VALARM",
      "END:VEVENT",
    );
  }
  for (const [i, s] of t.stays.entries()) {
    ev.push(
      "BEGIN:VEVENT", `UID:${t.code}-stay${i}@sozora-trip`, `DTSTAMP:${now}`, `DTSTART:${stamp(s.checkIn)}`, `DTEND:${stamp(s.checkOut)}`,
      `SUMMARY:${text(`🏨 ${s.name}`)}`, `LOCATION:${text(s.address)}`, `DESCRIPTION:${text(`Confirmation: ${s.confirmation}`)}`, "END:VEVENT",
    );
  }
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${TRIP.brand}//Trip//EN`, "CALSCALE:GREGORIAN", `X-WR-CALNAME:${text(`${TRIP.brand} trip`)}`, ...ev, "END:VCALENDAR"].join("\r\n");
  return new Response(body, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="sozora-trip.ics"`, "Cache-Control": "private, no-store" },
  });
};
