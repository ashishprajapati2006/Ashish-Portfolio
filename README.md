<p align="center"><img src="frontend/src/app/icon.svg" width="84" alt="AP"></p>

# Ashish Prajapati · Interactive portfolio

**Email-only deployment** — Leave DATABASE_URL unset. The API serves bundled content and uses Resend for contact requests. Success requires a provider ID and returns HTTP 202 with sent set to true. Rate limits reset on restart. The editor, inbox, media uploads and traffic history require optional storage. All database-specific instructions below apply only to the optional storage mode.

A space-themed portfolio for data analytics, artificial intelligence and machine learning. Explore ten project case studies, rotate the technology constellation, preview original credentials and ask Ashish’s local assistant about his work.

![Next.js](https://img.shields.io/badge/Next.js-16-111425?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-20283f?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-2455a3?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-7152cd?logo=threedotjs)
![Express](https://img.shields.io/badge/Express-5-24243b?logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-35567a?logo=postgresql&logoColor=white)

![Ashish’s homepage and interactive portrait](docs/images/home.webp)

| Opening sequence | Project previews |
| --- | --- |
| ![AP welcome sequence](docs/images/intro.webp) | ![Project preview with the glass cursor](docs/images/projects.webp) |

## Live demo

**Production URL** — Pending deployment. [Local site](http://localhost:3000) · [Editor](http://localhost:3000/admin) · [API health](http://127.0.0.1:5000/api/health)

## Highlights

- The AP mark assembles on the first homepage visit in a session. Skip with Escape or the visible button. Display settings can replay it.
- The glass cursor changes for projects, credentials, downloads, external links and draggable scenes. Turn off **3D cursor** to use the native pointer. Touch and reduced motion switch automatically.
- A gaze-responsive portrait, technology sphere and Kota globe share adaptive graphics controls. Navigation, theme, sound level and category preferences remain available on mobile.
- **Ask Ashish AI** uses [local JSON](frontend/src/data/chatbot.json), keywords and fuzzy matching for English and Hinglish. It runs without an AI API and stores history only in the current tab.
- The contact form preserves failed drafts and animates a personalized confirmation after the inbox write. The authenticated editor manages portfolio content, documents, traffic and messages.

## Architecture

```mermaid
flowchart LR
  Browser --> Web[Next.js on Vercel]
  Browser --> Chat[Local chatbot JSON]
  Web -->|Server proxy| API[Express on Render]
  API --> DB[(PostgreSQL)]
  API -->|Optional| Mail[Resend]
```

| Directory | Purpose |
| --- | --- |
| `frontend/src` | Next.js App Router, React, TypeScript, Tailwind, Three.js, React Three Fiber, GSAP, Lucide, PDF.js and Web Audio |
| `frontend/public` | Original certificates, résumés, images, project previews, technology marks and sound cues |
| `backend/src` | Express, TypeScript, Zod, PostgreSQL, local SQLite, Sharp and admin sessions |
| `backend/migrations` | Versioned relational schema |
| `scripts` | Local orchestration, seed synchronization and isolated integration tests |
| `.github/workflows` | CI for both services |
| `docs` | Setup, API, architecture, deployment, verification and screenshots |

## Start locally

Install Node.js 24 LTS and npm. From the project root run

```sh
npm run setup
npm --prefix backend run password
```

Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local` and [backend/.env.example](backend/.env.example) to `backend/.env` if those files do not exist. Save only the generated admin hash in the backend file. For development, an empty DATABASE_URL enables email-only mode.

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000). The API listens on loopback port 5000. Each service also supports `npm ci`, `npm run dev`, `npm run build`, `npm start`, `npm run lint` and `npm run typecheck` inside its directory.

| Root command | Purpose |
| --- | --- |
| `npm run dev:frontend` or `npm run dev:backend` | Start one application |
| `npm run lint` and `npm run typecheck` | Check both applications |
| `npm test` | Test API storage, origin checks, local answers and seed consistency |
| `npm run build` | Compile the API and produce the Next.js production build |
| `npm run test:e2e` | Run browser and PostgreSQL-compatible integration tests after building and installing Chromium |
| `npm run preview` | Generate a standalone HTML preview after building |
| `npm run seed` | Update API defaults after editing portfolio data |

## Publish and operate

Use the [installation guide](docs/INSTALLATION.md) for environment setup, PostgreSQL migration, browser tests and troubleshooting. The [API guide](docs/API.md) covers public requests and protected editor routes. The [architecture notes](docs/ARCHITECTURE.md) describe the origin fix, interaction system and changes.

Follow the [GitHub, Render and Vercel instructions](docs/DEPLOYMENT.md) to push the source yourself, connect the two services with the same server-only proxy key. Use `frontend` as the Vercel root and the [Render Blueprint](render.yaml) for `backend`. Check the [verification report](docs/TESTING.md) before publishing.

## Contact and credits

[Ashish Prajapati](mailto:ashish2772006@gmail.com) · [LinkedIn](https://linkedin.com/in/ashishprajapati27) · [GitHub](https://github.com/ashishprajapati2006)

The portfolio retains Ashish’s original photographs, projects and documents. The nine original audio cues are generated with [Web Audio](frontend/scripts/sounds.mjs). [Licenses](frontend/licenses) include audio credits, bundled fonts, PDF.js and [Simple Icons](https://github.com/simple-icons/simple-icons/tree/11.15.0).
