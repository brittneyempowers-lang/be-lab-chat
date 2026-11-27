# Wix Astro Blank Template

**[Live demo](https://h6s-1a31f9730cd85b-headlessstack.wix-site-host.com)**

Our Astro templates are still in development and subject to change.

To use a template, follow the [Wix CLI for Headless Quick Start](https://dev.wix.com/docs/go-headless/get-started/quick-starts/wix-managed-headless/quick-start-with-the-wix-cli), and select the desired template during the setup process.

## Need help?

For documentation and support, check out:

- [Wix Headless Documentation](https://dev.wix.com/docs/go-headless)
- [Wix SDK Documentation](https://dev.wix.com/docs/sdk)
- [Community on Discord](https://discord.gg/n6TBrSnYTp)
---

## SOZORA Travel — traveler itinerary app

Each traveler gets a private page: `https://<this site>/trip/<their code>`. Codes are in `src/lib/trip.ts`.
Anyone who loses their link can go to `/trip` and type their code.

**What's on it:** next-flight countdown, flights (confirmation, seat, terminal, gate, bag claim, live delays and landing time),
where they're staying (check-in/out, confirmation, directions, front desk), what their ticket includes (personal item,
carry-on, checked bag), a packing checklist they can add to, a private documents drawer, host contact, and a calendar file
with check-in and leave-for-the-airport reminders.

**To update trip details:** edit `src/lib/trip.ts` only. Replace every `SAMPLE` value, and set `sample: false`
(or delete the line) on each real flight so live updates turn on.

**Live flight updates:** starting 36 hours before departure, the page asks `/api/flight`, which searches the web
(Google Flights, airline and FlightAware pages) for that flight at most once every 15 minutes per flight,
shared by everyone on the same flight. Results are cached in the Wix Data collection `TripFlightStatus`
(fields: `key` text, `data` text). If the collection doesn't exist, the app still works with a short in-memory cache.

**Documents** stay on the traveler's own phone (browser storage), so passport photos are never sent anywhere.
They're found again by opening the same link on the same phone.

**Branding:** replace `public/sozora-logo.svg` (placeholder) with the real SOZORA logo (same file name) and adjust the colors at the top of
`src/components/TripStyles.astro`.
