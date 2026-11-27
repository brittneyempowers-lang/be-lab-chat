/* ============================================================
   SOZORA TRAVEL — trip details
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
  brand: "SOZORA",
  title: "Encounter 2026 · Thu Dec 3 to Sun Dec 6",
  destination: "Encounter 2026 · Los Angeles",
  welcome:
    "Everything you need for this trip lives here: your flights, where you're staying, what to pack, and a safe spot for your documents. Save this page to your home screen so it's one tap away.",
  contacts: [
    { role: "Trip planner · SOZORA", name: "Brittney", phone: "+1 804-869-2567" },
  ] as Contact[],
  /* Everyone gets these; each traveler can add their own items in the app. */
  packing: [
    {
      group: "Must-haves",
      items: [
        "Photo ID with the same name as the ticket (REAL ID or passport)",
        "Phone and charger",
        "Wallet, cards and a little cash",
        "Any medications, in your personal item",
      ],
    },
    {
      group: "Personal item",
      items: [
        "Portable battery",
        "Headphones",
        "Bible, notebook and pen for Encounter",
        "Refillable water bottle (empty through security)",
        "Snacks",
        "Travel-size toiletries in a quart bag (3.4 oz / 100 ml each)",
        "Neck pillow and eye mask for the overnight flight home",
      ],
    },
    {
      group: "Carry-on",
      items: [
        "Outfits for Thursday through Sunday, plus one extra",
        "Service clothes and dress shoes",
        "Sleepwear",
        "Comfortable walking shoes",
        "Light jacket (LA evenings in December run in the 50s)",
      ],
    },
    {
      group: "Before you leave home",
      items: [
        "Check in on the Delta app 24 hours before (Wed Dec 2 after 7:35 AM)",
        "Add your boarding pass to your phone wallet",
        "Charge everything",
        "Be at the airport by 5:35 AM Thursday",
        "Set up a ride home for 6:17 AM Monday, Dec 7",
      ],
    },
  ],
};

const DJT: Airport = { code: "DJT", city: "West Palm Beach", name: "President Donald J. Trump International (formerly Palm Beach International, PBI)" };
const LAX: Airport = { code: "LAX", city: "Los Angeles", name: "Los Angeles International" };

const basicBags: Bags = {
  personal: "1 personal item, free (purse, backpack or laptop bag that fits under the seat)",
  carryOn: "1 carry-on, free (fits in the overhead bin)",
  checked: "Not included. About $35 for the first bag, paid in the Delta app or at the counter",
  note: "Delta Main Basic: you board last, so overhead bins can fill. Get to the gate early.",
};

/* Both travelers are on one booking: same flights, same confirmation number. */
const sharedFlights: Flight[] = [
  {
    id: "out",
    label: "Outbound",
    airline: "Delta",
    number: "DL 2747",
    from: DJT,
    to: LAX,
    depart: "2026-12-03T07:35:00-05:00",
    arrive: "2026-12-03T10:25:00-08:00",
    confirmation: "HKDO8V",
    seat: "Assigned at the gate",
    cabin: "Delta Main Basic",
    bags: basicBags,
  },
  {
    id: "back",
    label: "Return · overnight",
    airline: "Delta",
    number: "DL 2710",
    from: LAX,
    to: DJT,
    depart: "2026-12-06T22:25:00-08:00",
    arrive: "2026-12-07T06:17:00-05:00",
    confirmation: "HKDO8V",
    seat: "Assigned at the gate",
    cabin: "Delta Main Basic",
    bags: basicBags,
  },
];

const sharedNotes = [
  "Your confirmation number is HKDO8V. Check in on the Delta app or delta.com under My Trips with HKDO8V and your last name. Keep it private, since it can be used to change the trip.",
  "Seats are assigned at the gate on this fare, so you may not sit together. You can choose seats for a fee in the Delta app under My Trips.",
  "West Palm Beach airport has a new name, so signs, tickets and the app may show DJT instead of PBI.",
  "The flight home is overnight and lands at 6:17 AM Monday, Dec 7. Plan your pickup.",
  "Lodging details are coming soon. They'll appear on your Stay tab.",
];

export const TRAVELERS: Traveler[] = [
  {
    code: "zfeay2e5kq",
    name: "Roosevelt McClary",
    firstName: "Pastor McClary",
    flights: sharedFlights,
    stays: [],
    notes: ["You're traveling with Ernest Blackman Jr, on the same booking.", ...sharedNotes],
  },
  {
    code: "agguz68rtm",
    name: "Ernest Blackman Jr",
    firstName: "Ernest",
    flights: sharedFlights,
    stays: [],
    notes: ["You're traveling with Pastor Roosevelt McClary, on the same booking.", ...sharedNotes],
  },
];

export function findTraveler(code: unknown): Traveler | null {
  if (typeof code !== "string" || !/^[a-z0-9]{6,32}$/.test(code)) return null;
  return TRAVELERS.find((t) => t.code === code) || null;
}
