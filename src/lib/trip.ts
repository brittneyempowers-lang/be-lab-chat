/* ============================================================
   CESORA TRAVEL — trip details
   This is the only file to edit when details change.
   Everything marked SAMPLE is a placeholder: replace it with the
   real details, then set `sample: false` on each flight so the
   app starts checking it for live updates.
   ============================================================ */

export type Airport = {
  code: string; // IATA code, e.g. "ATL"
  city: string;
  name: string;
};

export type Bags = {
  personal: string; // what the fare includes, in plain words
  carryOn: string;
  checked: string;
  note?: string;
};

export type Flight = {
  id: string; // short and unique inside this traveler, e.g. "out"
  label: string; // "Outbound", "Return", "Connection"
  airline: string;
  number: string; // "DL 1234"
  from: Airport;
  to: Airport;
  /* Scheduled times, written in each airport's own local time with its UTC offset,
     e.g. "2026-12-10T08:15:00-05:00". The app shows the local time as written. */
  depart: string;
  arrive: string;
  confirmation: string;
  seat?: string;
  cabin?: string; // "Main Cabin", "Comfort+", "First"
  terminal?: string; // if known ahead of time; live updates fill in the gate
  bags: Bags;
  sample?: boolean; // true = placeholder, never checked live
};

export type Stay = {
  name: string;
  address: string;
  checkIn: string; // "2026-12-10T16:00:00-08:00"
  checkOut: string;
  confirmation: string;
  phone?: string;
  room?: string;
  wifi?: string;
  notes?: string;
};

export type Traveler = {
  code: string; // the private part of this traveler's link: /trip/<code>
  name: string;
  firstName: string;
  flights: Flight[];
  stays: Stay[];
  notes?: string[];
};

export type Contact = { role: string; name: string; phone?: string; email?: string };

export const TRIP = {
  brand: "Cesora",
  title: "SAMPLE — Your Cesora Trip",
  destination: "SAMPLE — Los Angeles, California",
  welcome:
    "Everything you need for this trip lives here: your flights, where you're staying, what to pack, and a safe spot for your documents. Save this page to your home screen so it's one tap away.",
  contacts: [
    { role: "Trip host", name: "SAMPLE — Host name", phone: "+1 555 010 0000" },
  ] as Contact[],
  /* Everyone gets these; each traveler can add their own items in the app. */
  packing: [
    {
      group: "Must-haves",
      items: [
        "Government photo ID (REAL ID or passport)",
        "Phone and charger",
        "Wallet, cards and a little cash",
        "Any medications, in your personal item",
      ],
    },
    {
      group: "Personal item",
      items: ["Portable battery", "Headphones", "Refillable water bottle (empty through security)", "Snacks", "Travel-size toiletries in a quart bag (3.4 oz / 100 ml each)"],
    },
    {
      group: "Carry-on or checked",
      items: ["Outfits for each day, plus one extra", "Event outfit and shoes", "Sleepwear", "Comfortable walking shoes", "Light jacket or layer", "Full-size toiletries (checked bag only)"],
    },
    {
      group: "Before you leave home",
      items: ["Check in online 24 hours before your flight", "Download your boarding pass to your phone wallet", "Charge everything", "Leave for the airport 2 hours before departure"],
    },
  ],
};

const sampleBags: Bags = {
  personal: "1 personal item, free (fits under the seat)",
  carryOn: "1 carry-on, free (fits in the overhead bin)",
  checked: "Not included — about $35 for the first bag if needed",
  note: "SAMPLE — confirm against the actual fare.",
};

export const TRAVELERS: Traveler[] = [
  {
    code: "zfeay2e5kq",
    name: "SAMPLE Traveler One",
    firstName: "Traveler One",
    flights: [
      {
        id: "out",
        label: "Outbound",
        airline: "SAMPLE Airline",
        number: "XX 1234",
        from: { code: "ATL", city: "Atlanta", name: "Hartsfield–Jackson Atlanta International" },
        to: { code: "LAX", city: "Los Angeles", name: "Los Angeles International" },
        depart: "2026-12-10T08:15:00-05:00",
        arrive: "2026-12-10T10:20:00-08:00",
        confirmation: "SAMPLE1",
        seat: "14C",
        cabin: "Main Cabin",
        bags: sampleBags,
        sample: true,
      },
      {
        id: "back",
        label: "Return",
        airline: "SAMPLE Airline",
        number: "XX 5678",
        from: { code: "LAX", city: "Los Angeles", name: "Los Angeles International" },
        to: { code: "ATL", city: "Atlanta", name: "Hartsfield–Jackson Atlanta International" },
        depart: "2026-12-13T13:05:00-08:00",
        arrive: "2026-12-13T20:40:00-05:00",
        confirmation: "SAMPLE1",
        seat: "22A",
        cabin: "Main Cabin",
        bags: sampleBags,
        sample: true,
      },
    ],
    stays: [
      {
        name: "SAMPLE Hotel",
        address: "123 Sample Street, Los Angeles, CA 90001",
        checkIn: "2026-12-10T16:00:00-08:00",
        checkOut: "2026-12-13T11:00:00-08:00",
        confirmation: "SAMPLE-HOTEL-1",
        phone: "+1 555 010 0001",
        notes: "SAMPLE — room is under the traveler's name.",
      },
    ],
  },
  {
    code: "agguz68rtm",
    name: "SAMPLE Traveler Two",
    firstName: "Traveler Two",
    flights: [],
    stays: [],
    notes: ["SAMPLE — flight and lodging details coming soon."],
  },
  {
    code: "sef3l5cp9x",
    name: "SAMPLE Traveler Three",
    firstName: "Traveler Three",
    flights: [],
    stays: [],
    notes: ["SAMPLE — flight and lodging details coming soon."],
  },
];

export function findTraveler(code: unknown): Traveler | null {
  if (typeof code !== "string" || !/^[a-z0-9]{6,32}$/.test(code)) return null;
  return TRAVELERS.find((t) => t.code === code) || null;
}
