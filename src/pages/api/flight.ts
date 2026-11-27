import type { APIRoute } from "astro";
import { generateText } from "ai";
import { anthropic } from "@wix/ai";
import { anthropic as claude } from "@ai-sdk/anthropic";
import { auth } from "@wix/essentials";
import { items } from "@wix/data";
import { findTraveler, type Flight } from "../../lib/trip";

/* Live flight status: looks the flight up on the web (Google Flights, the airline,
   FlightAware and similar pages), at most once every CHECK_EVERY_MS per flight. */
const MODEL = "claude-haiku-5-5";
const COLLECTION = "TripFlightStatus";
const CHECK_EVERY_MS = 15 * 60 * 1000;
const OPENS_BEFORE_MS = 36 * 60 * 60 * 1000; // start checking 36 hours before departure
const CLOSES_AFTER_MS = 6 * 60 * 60 * 1000; // stop 6 hours after scheduled landing

const STATUSES = ["scheduled", "on_time", "delayed", "boarding", "departed", "in_air", "landed", "cancelled", "diverted", "unknown"] as const;

export type Live = {
  status: (typeof STATUSES)[number];
  delayMinutes: number | null;
  departure: { estimated: string | null; actual: string | null; terminal: string | null; gate: string | null };
  arrival: { estimated: string | null; actual: string | null; terminal: string | null; gate: string | null; baggage: string | null };
  note: string | null;
  sources: { title: string; url: string }[];
  checkedAt: string;
};

const memory = new Map<string, Live>();

function headers(): Record<string, string> {
  return { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
}
const send = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: headers() });

function localDate(iso: string): string {
  return iso.slice(0, 10);
}

const str = (v: unknown, max = 40): string | null => (typeof v === "string" && v.trim() && !/^(null|n\/a|unknown|none|-)$/i.test(v.trim()) ? v.trim().slice(0, max) : null);
const time = (v: unknown): string | null => {
  const s = str(v, 30);
  return s && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) ? s.slice(0, 16) : null;
};

function clean(raw: any, sources: { title: string; url: string }[]): Live {
  const status = STATUSES.includes(raw?.status) ? raw.status : "unknown";
  const delay = Number(raw?.delayMinutes);
  return {
    status,
    delayMinutes: Number.isFinite(delay) && delay > 0 && delay < 2000 ? Math.round(delay) : null,
    departure: { estimated: time(raw?.departure?.estimated), actual: time(raw?.departure?.actual), terminal: str(raw?.departure?.terminal, 12), gate: str(raw?.departure?.gate, 12) },
    arrival: {
      estimated: time(raw?.arrival?.estimated),
      actual: time(raw?.arrival?.actual),
      terminal: str(raw?.arrival?.terminal, 12),
      gate: str(raw?.arrival?.gate, 12),
      baggage: str(raw?.arrival?.baggage, 20),
    },
    note: str(raw?.note, 240),
    sources,
    checkedAt: new Date().toISOString(),
  };
}

async function readCache(key: string): Promise<Live | null> {
  try {
    const res = await auth.elevate(items.query)(COLLECTION).eq("key", key).descending("_createdDate").limit(1).find();
    const row: any = res.items[0];
    if (row?.data) return JSON.parse(row.data) as Live;
  } catch {
    /* collection missing or unreachable: fall back to this server's memory */
  }
  return memory.get(key) || null;
}

async function writeCache(key: string, live: Live): Promise<void> {
  memory.set(key, live);
  try {
    await auth.elevate(items.insert)(COLLECTION, { key, data: JSON.stringify(live) });
  } catch {
    /* caching is a nice-to-have */
  }
}

async function lookUp(f: Flight): Promise<Live> {
  const prompt = [
    `Find the current live status of flight ${f.number} (${f.airline}) from ${f.from.code} (${f.from.name}) to ${f.to.code} (${f.to.name}), scheduled to depart on ${localDate(f.depart)}.`,
    `Scheduled departure ${f.depart.slice(11, 16)} local, scheduled arrival ${f.arrive.slice(11, 16)} local on ${localDate(f.arrive)}.`,
    "Search Google Flights, the airline's flight status page, FlightAware or FlightStats. Use only information for this exact flight and date.",
    "Reply with JSON only, no other words, in this shape:",
    '{"status":"scheduled|on_time|delayed|boarding|departed|in_air|landed|cancelled|diverted|unknown","delayMinutes":number|null,',
    '"departure":{"estimated":"YYYY-MM-DDTHH:MM"|null,"actual":"YYYY-MM-DDTHH:MM"|null,"terminal":string|null,"gate":string|null},',
    '"arrival":{"estimated":"YYYY-MM-DDTHH:MM"|null,"actual":"YYYY-MM-DDTHH:MM"|null,"terminal":string|null,"gate":string|null,"baggage":string|null},',
    '"note":"one short plain sentence for the traveler, or null"}',
    "All times are the airport's local time. Use null for anything you could not confirm. Never guess a gate.",
  ].join("\n");

  const result = await generateText({
    model: anthropic(MODEL),
    prompt,
    maxOutputTokens: 700,
    tools: { web_search: claude.tools.webSearch_20250305({ maxUses: 2 }) },
  });
  const text = result.text || "";
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  let raw: any = {};
  try {
    raw = JSON.parse(json);
  } catch {
    raw = { status: "unknown" };
  }
  const seen = new Set<string>();
  const sources: { title: string; url: string }[] = [];
  for (const s of (result.sources || []) as any[]) {
    if (typeof s?.url !== "string" || !/^https:\/\//.test(s.url) || seen.has(s.url) || sources.length >= 3) continue;
    seen.add(s.url);
    sources.push({ title: String(s.title || s.url).slice(0, 100), url: s.url.slice(0, 400) });
  }
  return clean(raw, sources);
}

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => ({}));
  const traveler = findTraveler(body.code);
  if (!traveler) return send(404, { error: "not_found" });
  const flight = traveler.flights.find((f) => f.id === body.flight);
  if (!flight) return send(404, { error: "not_found" });
  if (flight.sample) return send(200, { live: false, reason: "sample" });

  const now = Date.now();
  const opens = Date.parse(flight.depart) - OPENS_BEFORE_MS;
  const closes = Date.parse(flight.arrive) + CLOSES_AFTER_MS;
  if (now < opens) return send(200, { live: false, reason: "early", opensAt: new Date(opens).toISOString() });

  /* the cache is shared by every traveler on the same flight */
  const key = `${flight.number.replace(/\s+/g, "").toUpperCase()}|${localDate(flight.depart)}`;
  const cached = await readCache(key);
  const fresh = cached && now - Date.parse(cached.checkedAt) < CHECK_EVERY_MS;
  if (fresh || (cached && now > closes)) return send(200, { live: true, data: cached });
  if (now > closes) return send(200, { live: false, reason: "done" });

  try {
    const live = await lookUp(flight);
    /* keep the last good answer if this look-up came back empty */
    if (live.status === "unknown" && cached && cached.status !== "unknown") return send(200, { live: true, data: cached, stale: true });
    await writeCache(key, live);
    return send(200, { live: true, data: live });
  } catch (err) {
    console.error("flight lookup failed", err);
    if (cached) return send(200, { live: true, data: cached, stale: true });
    return send(503, { error: "unavailable" });
  }
};
