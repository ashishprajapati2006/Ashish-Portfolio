# AP · Express API

**Email-only deployment** — Leave DATABASE_URL unset. The API serves bundled content and uses Resend for contact requests. Success requires a provider ID and returns HTTP 202 with sent set to true. Rate limits reset on restart. The editor, inbox, media uploads and traffic history require optional storage. All database-specific instructions below apply only to the optional storage mode.

Run `npm ci`, copy [.env.example](.env.example) to `.env` and generate the editor password with `npm run password`. Keep the password private and set only the generated hash in the environment. Run `npm run dev`. The health check is at [localhost port 5000](http://127.0.0.1:5000/api/health). Other routes are documented in [API.md](../docs/API.md).

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Run the compiled server with `npm start`. Local SQLite requires USE_SQLITE=1. Production requests require the proxy key and an HTTPS frontend origin. Use `npm run migrate` with the database owner credentials before starting the API. See [deployment instructions](../docs/DEPLOYMENT.md) for Vercel and Render.

The initial public data in `src/database/defaults.json` is generated from the frontend and checked for drift by the root test. Saved versions and uploaded assets live in the database.
