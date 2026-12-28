import "./style.css";
import "../components/contact/Contact.css";
import "./enhancements.css";
import "../components/textMotion.css";
import "../components/cursor/cursor.css";
import "../components/welcome/welcome.css";
import type { Metadata } from "next";
const root = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(root),
  title: "Ashish Prajapati • Data Analyst & AI/ML Engineer",
  description:
    "Data analytics, machine learning and software projects by Ashish Prajapati at RTU Kota.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&!sessionStorage.getItem("ap.welcome.v1")){const root=document.documentElement;root.setAttribute("data-ap-start","");setTimeout(()=>root.removeAttribute("data-ap-start"),1800)}}catch{}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
