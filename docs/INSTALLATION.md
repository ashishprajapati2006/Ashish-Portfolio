# Local setup

**Email-only deployment** — Leave DATABASE_URL unset. The API serves bundled content and uses Resend for contact requests. Success requires a provider ID and returns HTTP 202 with sent set to true. Rate limits reset on restart. The editor, inbox, media uploads and traffic history require optional storage. All database-specific instructions below apply only to the optional storage mode.

Use Node.js 24 LTS and npm. The minimum version in the manifests is 22.14. Run commands in the folder containing both apps. Each app has its own lockfile and can also be installed with `npm ci` in its directory.

```sh
npm run setup
npm --prefix backend run password
```

The password command generates a new random password and a salted scrypt hash. Keep the password in your password manager. Store only the printed `ADMIN_HASH=...` line in the backend environment. Existing hashes continue to work.

For a fresh checkout, create your local files in PowerShell. The checks below preserve existing files.

```powershell
if (!(Test-Path frontend/.env.local)) { Copy-Item frontend/.env.example frontend/.env.local }
if (!(Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

On macOS or Linux, use `cp -n frontend/.env.example frontend/.env.local` and `cp -n backend/.env.example backend/.env`. Add the hash to the backend file. For local loopback development the proxy secret can be empty on both sides. If you set it, use the same value in both apps.

```sh
npm run dev
```

Open [the portfolio](http://localhost:3000), [the editor](http://localhost:3000/admin) and [API health](http://127.0.0.1:5000/api/health). Stop both with Ctrl+C. To run each separately in different terminals, use `npm run dev:backend` and `npm run dev:frontend`. Use the same browser hostname for login and editor actions.

## Storage and migration

- With USE_SQLITE=1, local SQLite initializes all six tables automatically using [001.sql](../backend/migrations/001.sql). New checkouts use `backend/.local/site.sqlite`. In the original upgraded workspace, the ignored `backend/.env.local` points to the existing database at `../.local/site.sqlite` so messages, uploads and saves stay in place. Paths are relative to the backend directory.
- To use PostgreSQL locally, provision a private database, set `DATABASE_URL` in `backend/.env` and run `npm --prefix backend run migrate`. This applies the existing create-if-absent schema. Restart the service. Local SQLite data stays in SQLite. This command does not transfer rows between databases.
- Existing PostgreSQL installations can keep their database and schema. Back up first, check the role search path, apply the migration once and use a restricted runtime role. The runtime needs schema usage and SELECT, INSERT, UPDATE and DELETE only on the six `ap_` tables. Keep these tables outside public REST schemas.
- Content changes made in the editor take priority over bundled defaults. Uploaded images are re-encoded and stored in the database. Only upload public material. Deleting an editor reference does not delete the underlying public URL. Use trusted documents. The file checks are not a malware scan.

## Run checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
cd frontend
npx playwright install chromium
cd ..
npm run test:e2e
npm run preview
cd frontend
node tests/offline.mjs
```

The browser suite uses temporary loopback ports 3147, 5147 and 55432. It creates an in-memory PostgreSQL-compatible database, supplies a random test login, disables real mail and shuts the test services down. Keep these ports unused. To select an existing Chrome binary set `CHROME` to its absolute path. Run the suites sequentially on machines using software graphics.

After building, serve both compiled apps in separate terminals with `npm --prefix backend start` and `npm --prefix frontend start`. The standalone HTML is generated in `frontend/Ashish-Portfolio.html` and excludes the editor and server services.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Default content appears instead of saved edits | Check the API health endpoint, then the frontend server URL and proxy key. Confirm the runtime database role can read the saved site. |
| Contact request rejected | Compare the browser origin including scheme and port with both apps’ approved origins. Verify the proxy secret and restart after edits. |
| No notification email | Check the inbox delivery status and the recipient and verified sender in Resend. Storage can succeed while email fails. |
| Login fails | Confirm the generated hash was copied intact. Use the same host throughout. Check the database and the login rate limit. |
| Cursor or animation absent | Check touch input, OS reduced motion, Display settings and WebGL support. Replay Intro is available from Display settings. |
| Editor reports a version conflict | Reload, compare with the newer saved version and reapply your changes. |
| Port already in use | Stop the old development session first. If changing ports, update both apps’ local origins and the API address. |
