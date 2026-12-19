# Deploy the portfolio

Use the repository root for GitHub, `frontend` for Vercel and `backend` for Render. Generate separate credentials for production and preview. A deployment URL has not been assigned in this workspace.

## 1 · Publish the source when ready

Create an empty private repository in GitHub. Run these commands from the extracted folder in PowerShell. Replace the two uppercase values with the real GitHub account and repository name. Review the staged list before committing.

```powershell
$owner = 'YOUR_GITHUB_ACCOUNT'
$repo = 'YOUR_REPOSITORY_NAME'
git init -b main
git add .
git diff --cached --stat
git diff --cached --check
git status --short
git commit -m "Prepare AP portfolio for Vercel and Render"
git remote add origin "https://github.com/$owner/$repo.git"
git push -u origin main
```

If you already have a checkout with an origin, keep that remote and use its existing branch. The generated ZIP, credentials, private databases, .next directories and dependencies are excluded by .gitignore. The two environment examples should be tracked. Never push a real environment file.

## 2 · Prepare credentials and PostgreSQL

1. Run `npm run setup`. Generate the editor password with `npm --prefix backend run password`. Save the password privately. Use the generated hash as `ADMIN_HASH`.
2. Generate the shared proxy credential once with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Store this same value as `PROXY_SECRET` in both server environments. Do not use a NEXT_PUBLIC prefix.
3. Provision a persistent PostgreSQL database. Back up an existing installation before applying the schema. Put a TLS-protected connection for the schema owner in the private `backend/.env.local` as `DATABASE_URL`. Run `npm --prefix backend run migrate` and confirm “Schema ready”. Remove the owner credential from the local file afterwards. See [storage setup](INSTALLATION.md#storage-and-migration).
4. Use a restricted runtime connection string for Render. For a Render-hosted database in the same region, use the private connection for the deployed service and an authorized external connection for local migration. PostgreSQL stores uploads as binary rows. No persistent Render disk is needed.

## 3 · Establish the public site origin

If you already have a domain, use its HTTPS origin. Otherwise, import the repository in Vercel, select the Next.js preset and set **Root Directory** to `frontend`. Deploy once to obtain the assigned production hostname. Public pages have a local content fallback during setup. API requests require step 5. Follow [Vercel’s monorepo guide](https://vercel.com/docs/monorepos).

## 4 · Deploy the backend

1. In Render, create a Blueprint from the repository and select [render.yaml](../render.yaml). Review the chosen service plan before creating resources. The service root is `backend`, the runtime is Node, the build command is `npm ci --include=dev && npm run build`, the start command is `npm start` and the health path is `/api/health`. See the [Blueprint reference](https://render.com/docs/blueprint-spec).
2. Supply the restricted `DATABASE_URL`, `ADMIN_HASH`, `PROXY_SECRET` and `FRONTEND_URL`. Set the latter to the exact public site origin from step 3. The Blueprint sets production mode. The service binds to 0.0.0.0 on the [Render-provided port](https://render.com/docs/web-services).
3. Add `ALLOWED_ORIGINS` for additional approved HTTPS origins, separated by commas, without paths or wildcards. Use the exact branch or deployment address for authorized previews.
4. For email notifications, set `RESEND_API_KEY`, `RECEIVER_EMAIL` and `CONTACT_FROM` with a verified sender. Confirm the recipient before enabling mail. The old CONTACT_TO recipient remains supported. A database is required even if email is enabled.
5. Deploy. Open the Render service URL followed by `/api/health` and confirm a 200 response with `{"ok":true}`. Copy the service’s HTTPS origin without an API suffix.

## 5 · Connect Vercel

1. In the Vercel project settings choose Node.js 24. Keep `frontend` as the root. [vercel.json](../frontend/vercel.json) sets the Next.js preset, `npm ci` installation and `npm run build`.
2. Set `NEXT_PUBLIC_SITE_URL` to the exact canonical HTTPS origin, `BACKEND_URL` to the Render origin and `PROXY_SECRET` to the shared value. Keep `TRUSTED_PROXY=0`. Keep `NEXT_PUBLIC_AVATAR_GLB` empty to use the existing portrait.
3. Enable [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables). The frontend recognizes its own deployment, branch and project production hostnames. Add custom aliases to `ALLOWED_ORIGINS` on both services. Express requires each intended origin even when Vercel recognizes it automatically.
4. Scope production variables to Production. For Preview, use a separate Render service, database and key where possible. Only enable authorized preview origins. Never give untrusted branches production secrets.
5. Redeploy Vercel after changing settings. Check `/api/health` on the frontend, then check `/api/projects` through the proxy. Sign in at `/admin`, submit an authorized test through Contact, verify one inbox row and check actual notification delivery separately. Sign out and confirm the inbox requires authentication again.

## Troubleshooting hosted requests

- **403** usually indicates an unapproved scheme, hostname, port or proxy key. Use the browser’s origin in the backend allowlist. Do not put the Render host there.
- **503** can indicate an unreachable backend, invalid server configuration, a cold start or missing database tables. Check direct health first, then the frontend health path. Retry a saved draft after the backend wakes.
- **Login loops** can occur when switching between aliases. Keep one HTTPS origin throughout a session. The API cookie is host-only.
- For an external reverse proxy outside Vercel, enable `TRUSTED_PROXY=1` only if the ingress overwrites forwarded host, scheme and client IP headers. Leave CORS closed for this same-origin design.
