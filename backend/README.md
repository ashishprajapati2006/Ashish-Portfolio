# AP · Express API

Run `npm ci`, copy [.env.example](.env.example) to `.env` and generate the editor password with `npm run password`. Keep the password private and set only the generated hash in the environment. Run `npm run dev`. The health check is at [localhost port 5000](http://127.0.0.1:5000/api/health). Other routes are documented in [API.md](../docs/API.md).

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Run the compiled server with `npm start`. Development uses SQLite unless a database URL is configured. Production requires PostgreSQL, the proxy key, an HTTPS frontend origin and an admin hash. Use `npm run migrate` with the database owner credentials before starting the API. See [deployment instructions](../docs/DEPLOYMENT.md) for Vercel and Render.

The initial public data in `src/database/defaults.json` is generated from the frontend and checked for drift by the root test. Saved versions and uploaded assets live in the database.
