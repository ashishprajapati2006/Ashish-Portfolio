# AP · Web

Next.js App Router, TypeScript and React. Run `npm ci`, copy [.env.example](.env.example) to `.env.local` and run `npm run dev`. Build with `npm run build` and serve with `npm start`. Run `npm run lint`, `npm run typecheck` and `npm test` for local checks.

The portfolio renders from the bundled content while Express is unavailable. The editor, inbox and site counters need a running API. The browser uses relative requests. Configure the server-only `BACKEND_URL` and `PROXY_SECRET` as described in [deployment](../docs/DEPLOYMENT.md).

Edit default portfolio information in [site.ts](src/data/site.ts) and run `npm run seed` from the repository root. Existing editor saves override bundled defaults. Edit [chatbot.json](src/data/chatbot.json) separately. Each entry uses a stable ID, questions, keywords and an answer. Optional project slugs, filters, sections and actions use existing portfolio data. Check the English and Hinglish examples before changing a topic.

For the standalone preview, build first and run `npm run preview`. Open the resulting HTML directly. It embeds the default site, fonts, media and audio. Contact uses the visitor’s mail app. External destinations require internet access.
