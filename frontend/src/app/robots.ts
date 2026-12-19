export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] },
    sitemap:
      new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").origin +
      "/sitemap.xml",
  };
}
