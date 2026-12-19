import { readSite } from "../services/backend";
import { pathList } from "../data/site";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  return pathList((await readSite()).site).map((p) => ({
    url: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin + p,
  }));
}
