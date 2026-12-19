<p align="center">
  <a href="https://ashish-portfolio-plum-nine.vercel.app/"><img src="frontend/src/app/icon.svg" width="82" alt="AP"></a>
</p>

# Ashish Prajapati · 3D Portfolio

I build dashboards and machine learning applications that help people make sense of data. This portfolio brings together ten case studies, my internship experience, and the tools I use for data analysis and AI engineering.

**[Explore the portfolio](https://ashish-portfolio-plum-nine.vercel.app/)** · [Projects](https://ashish-portfolio-plum-nine.vercel.app/projects) · [Resume](https://ashish-portfolio-plum-nine.vercel.app/resume) · [Contact](https://ashish-portfolio-plum-nine.vercel.app/contact)

![Next.js](https://img.shields.io/badge/Next.js-16-111425?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-20283f?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-6-2455a3?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-7152cd?logo=threedotjs)
![Express](https://img.shields.io/badge/Express-5-24243b?logo=express)

## Selected work

| Project | What I explored | Tools |
| --- | --- | --- |
| [Ola ride bookings](https://ashish-portfolio-plum-nine.vercel.app/projects/ride-booking-analysis) | Where do rides fall through? I analyzed more than 93,000 bookings to investigate cancellations. | SQL, Power BI, DAX |
| [EcoPilot AI](https://ashish-portfolio-plum-nine.vercel.app/projects/ecopilot-ai) | How can households identify ways to save energy? The app reads utility bills and interprets room photos. | Python, FastAPI, Next.js |
| [Customer shopping behavior](https://ashish-portfolio-plum-nine.vercel.app/projects/customer-behavior) | How do spending and retention vary across customer groups? I segmented 3,900 shoppers by purchase history. | pandas, PostgreSQL, Power BI |

| [Explore projects](https://ashish-portfolio-plum-nine.vercel.app/projects) | [Explore skills](https://ashish-portfolio-plum-nine.vercel.app/skills) |
| --- | --- |
| [![Project cards for Ola ride bookings and EcoPilot AI](docs/images/projects.png)](https://ashish-portfolio-plum-nine.vercel.app/projects) | [![Interactive technology constellation showing projects that use Python](docs/images/skills.png)](https://ashish-portfolio-plum-nine.vercel.app/skills) |

## Try it out

- **Ask Ashish AI** understands English and basic Hinglish. Try “What are his skills?” or “Ashish ke projects dikhao”. It matches questions against [local JSON](frontend/src/data/chatbot.json) in the browser and keeps the conversation in the current tab.
- **Explore the 3D scenes** by rotating the technology constellation or the globe centered on Kota. Select a skill to find related projects, or switch to the accessible grid.
- **Find a document** with the certificate viewer or choose the Data Analyst or AI/ML Engineer resume. Both PDFs are available for preview and download.
- **Tailor the experience** in Display settings. Replay the AP intro, switch themes, adjust sound, or turn off the glass cursor. Touch devices and reduced-motion preferences use the native pointer.

## Live services

| Service | Address | Purpose |
| --- | --- | --- |
| Vercel | [ashish-portfolio-plum-nine.vercel.app](https://ashish-portfolio-plum-nine.vercel.app/) | Portfolio pages and same-origin API proxy |
| Render | [ashish-portfolio-1-pxau.onrender.com](https://ashish-portfolio-1-pxau.onrender.com/) | Express API |
| Health check | [Check the Render API](https://ashish-portfolio-1-pxau.onrender.com/api/health) | Returns `{"ok":true}` when the service is healthy |

Use `/api/health` to check the backend. The Render root has no homepage. A successful health check confirms the API is running. Email delivery requires separate Resend configuration.

## How it works

```mermaid
flowchart LR
  Visitor[Browser] --> Web[Next.js on Vercel]
  Visitor --> Chat[Local chatbot and JSON]
  Web -->|Server-side proxy| API[Express on Render]
  API --> Content[Bundled portfolio content]
  API -->|Contact messages| Email[Resend]
```

The default deployment runs **without a database**. The browser posts to `/api/contact` on the portfolio domain. Next.js checks the request origin and forwards it to Express using a server-only key. Express validates the fields, limits repeated requests and sends the message through Resend.

The form shows confirmation after Resend returns a message ID. On failure, visitors can retry without retyping the message. Email-only mode keeps no server inbox. The editor, uploads and traffic history require optional persistent storage. In-memory rate limits reset when the service restarts.

| Directory | Contents |
| --- | --- |
| [frontend/src](frontend/src) | Next.js App Router, React, TypeScript, Tailwind CSS, React Three Fiber, GSAP and the chatbot |
| [frontend/public](frontend/public) | Project images, certificates, resume PDFs, icons and sound effects |
| [backend/src](backend/src) | Express routes, Zod validation, request guards and email handling |
| [scripts](scripts) | Development servers, content synchronization and integration tests |
| [.github/workflows](.github/workflows) | Automated checks for both applications |

## Run locally

Use Node.js 24 and npm. From the repository root, install both applications from their lockfiles.

```sh
npm run setup
```

Copy the environment templates if the destination files do not already exist.

| Template | Local file |
| --- | --- |
| [frontend/.env.example](frontend/.env.example) | `frontend/.env.local` |
| [backend/.env.example](backend/.env.example) | `backend/.env` |

The defaults support local browsing. To send email, set `RESEND_API_KEY`, `RECEIVER_EMAIL` and `CONTACT_FROM` in the backend file. Leave `DATABASE_URL` and `USE_SQLITE` unset for email-only mode.

```sh
npm run dev
```

Open [the local portfolio](http://localhost:3000) and [the local API health check](http://127.0.0.1:5000/api/health). To run one service, use `npm run dev:frontend` or `npm run dev:backend`.

## Update content and run checks

Edit [site.ts](frontend/src/data/site.ts) for portfolio content, then run `npm run seed` to refresh the [backend defaults](backend/src/database/defaults.json). Commit both files together. Update [chatbot.json](frontend/src/data/chatbot.json) separately when facts or suggested questions change.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check frontend and backend source |
| `npm run typecheck` | Validate TypeScript in both apps |
| `npm test` | Check API behavior, origins, chatbot answers and content consistency |
| `npm run build` | Compile Express and build the Next.js production site |
| `npm run test:e2e` | Run browser tests against isolated local services after building |
| `npm run preview` | Generate `frontend/Ashish-Portfolio.html` after building |

Before the first browser test, run `npx playwright install chromium` from the `frontend` directory. The standalone HTML preview opens the visitor’s mail app for contact requests.

## Deploy on Vercel and Render

| Setting | Vercel | Render |
| --- | --- | --- |
| Root directory | `frontend` | `backend` |
| Install and build | `npm ci` then `npm run build` | `npm ci --omit=dev && npm run build` |
| Start | Next.js preset | `npm start` |
| Configuration | [vercel.json](frontend/vercel.json) | [render.yaml](render.yaml) |

Set these variables in the hosting dashboards for this deployment. For a fork, substitute your own origins.

| Service | Variable | Value |
| --- | --- | --- |
| Vercel | `NEXT_PUBLIC_SITE_URL` | `https://ashish-portfolio-plum-nine.vercel.app` |
| Vercel | `BACKEND_URL` | `https://ashish-portfolio-1-pxau.onrender.com` |
| Render | `FRONTEND_URL` | `https://ashish-portfolio-plum-nine.vercel.app` |
| Render | `NODE_ENV` | `production` |
| Both | `PROXY_SECRET` | The same private, randomly generated key on both services |
| Render | `RESEND_API_KEY` | Private Resend API key |
| Render | `RECEIVER_EMAIL` | Destination inbox |
| Render | `CONTACT_FROM` | Sender address verified with Resend |

Generate the proxy key once with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it server-side. Never commit private environment files or prefix secrets with `NEXT_PUBLIC_`.

Redeploy both services after changing their environment. Check [Render health](https://ashish-portfolio-1-pxau.onrender.com/api/health), then [the Vercel proxy](https://ashish-portfolio-plum-nine.vercel.app/api/projects). If a request returns 403, compare the exact HTTPS origins and shared key. Add any authorized custom or preview origins to `ALLOWED_ORIGINS` on both services.

[Deployment guide](docs/DEPLOYMENT.md) · [API reference](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [CI workflow](.github/workflows/ci.yml)

## Contact and credits

[Email Ashish](mailto:ashish2772006@gmail.com) · [LinkedIn](https://linkedin.com/in/ashishprajapati27) · [GitHub](https://github.com/ashishprajapati2006)

The portfolio features Ashish’s photographs, project work and credentials. The nine original interface sounds were synthesized with [Web Audio](frontend/scripts/sounds.mjs). See the [asset licenses](frontend/licenses) for font, PDF.js, audio and Simple Icons credits.
