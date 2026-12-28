# Architecture and changes

**Email-only deployment** — Leave DATABASE_URL unset. The API serves bundled content and uses Resend for contact requests. Success requires a provider ID and returns HTTP 202 with sent set to true. Rate limits reset on restart. The editor, inbox, media uploads and traffic history require optional storage. All database-specific instructions below apply only to the optional storage mode.

The public site and editor remain in the Next.js App Router. The only API handler in Next.js is a narrow proxy. Express owns contact delivery, authentication, admin authorization, validation, site versions, media and analytics. The apps install independently.

## Request path

1. React uses [the relative API client](../frontend/src/services/api.ts). The browser sends the admin cookie only to the frontend’s admin API path.
2. The [Next.js handler](../frontend/src/app/api/%5B...route%5D/route.ts) allows specific methods and paths, checks browser origins for writes and forwards only the needed headers. It attaches a server-only proxy key, forwards only the admin token on admin routes and refuses redirects. Server rendering fetches the site directly via the same server-only client.
3. Express validates the proxy key and allowed origin, authorizes each private route and applies limits. In production the PostgreSQL database holds site versions, session digests, uploaded bytes, inbox records, traffic counters and rate windows. The handler sends the contact confirmation after the database acknowledges storage. Resend notifications are optional.
4. If the site read times out, pages can render from the bundled default data. Saved edits and database-backed media need the API. A failed submission keeps its draft. The assistant matches its local JSON entirely in the browser.

## Origin mismatch

The earlier single-service guard compared the browser’s HTTP loopback address with Next’s normalized localhost URL or an HTTPS variant. A matching 127.0.0.1 origin produced 403 while localhost on the same request reached validation. Splitting hosting also gives the browser and API different hosts.

The frontend now compares the normalized browser origin against the actual frontend protocol, host and port. It accepts configured domains and deployment-specific Vercel hostnames, and rejects missing, null and cross-site origins on writes. Forwarded headers are trusted on Vercel or an explicitly trusted ingress. The Render service separately checks the browser origin against its own exact list and checks the shared proxy key. It never compares the browser origin to the Render hostname. Cookies remain first-party. See [OWASP’s CSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) and [Vercel headers](https://vercel.com/docs/headers/request-headers).

## Frontend details

- [Welcome](../frontend/src/components/welcome/Welcome.tsx) animates the same SVG shapes used by the navbar. A timed native dialog supports keyboard cancellation, Skip Intro and replay. It lasts 3.75 seconds on desktop, about 2.14 seconds on smaller or coarse-pointer screens and 0.53 seconds with reduced motion. The real homepage renders in parallel. No loading percentage is shown.
- [GlassCursor](../frontend/src/components/cursor/GlassCursor.tsx) tracks the pointer tip and draws a [double helix and drifting smoke](../frontend/src/components/cursor/trail.ts) on a 2D canvas. Drawing stops when the trail fades. Battery Saver skips the smoke. Text selection, touch, keyboard navigation, dialogs and reduced motion retain browser behavior.
- [Text motion](../frontend/src/components/textMotion.ts) lifts letters near the mouse in High and Balanced modes. A temporary visual layer inherits the hovered font and keeps the original text available for selection and screen readers. Editable fields stay static.
- [Audio](../frontend/src/lib/soundManager.ts) uses a single Web Audio context with on-demand local cues, overlap protection, saved mute and 12% initial volume. An untouched first visit stays silent. Replay after interaction can play the logo sound.
- WebGL remains limited to the existing portrait and interactive scenes. Lazy imports, adaptive resolution, visibility observers, disposal, the static fallback and mobile image sizes are retained. The intro and cursor add no WebGL contexts. The original portrait uses relief geometry. No optional GLB was supplied.
- [Chatbot data](../frontend/src/data/chatbot.json) remains independent of server availability. Keywords, fuzzy matching, English and Hinglish aliases, suggestion buttons and history in session storage use the existing local engine.
- [Default site content](../frontend/src/data/site.ts) remains authoritative for new installations. `npm run seed` generates the backend snapshot needed when deploying only the backend. The root test catches stale snapshots. This command never overwrites saved database content.

## Files and assets

Frontend code moved under `frontend/src`, with dedicated cursor, welcome and services modules. Public files remain at their original URL paths under `frontend/public`. The previous Next.js database, validation and route logic moved into `backend/src`. The six-table migration and password utility moved into `backend`. The root scripts coordinate development, tests and data synchronization. The repository includes separate manifests, lockfiles, environment templates, a Render Blueprint, Vercel config and GitHub Actions.

Certificates and both résumé PDFs are unchanged. Original checksums are in [the checksum manifest](../frontend/tests/originals.sha256). Generated build output, private data, local configuration and raw test captures stay outside the release archive.
