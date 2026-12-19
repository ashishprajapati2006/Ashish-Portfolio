import Link from "next/link";
import { useEffect, useRef, useState, ReactNode } from "react";
import { ArrowUpRight, Mail, X, Copy, Check, Globe } from "lucide-react";
import { Site } from "../data/site";
export function LogoMark() {
  return (
    <svg viewBox="0 0 72 48" width="57">
      <path fill="currentColor" d="M0 43 23 4H33L41 43H30L25 18 12 43Z" />
      <path
        fill="var(--accent)"
        d="M37 4H56C76 4 73 31 55 31H49L51 22H55C62 22 63 13 56 13H47L43 32Z"
      />
      <circle cx="61" cy="39" r="4.5" fill="var(--accent)" />
    </svg>
  );
}
export function Logo() {
  return (
    <Link href="/" aria-label="Ashish Prajapati home" className="logo">
      <LogoMark />
    </Link>
  );
}
export function Modal({
  close,
  children,
  label,
}: {
  close: () => void;
  children: ReactNode;
  label: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      aria-label={label}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">
        <button className="icon close" onClick={close} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [msg, set] = useState("");
  return (
    <button
      className="inline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value || location.href);
          set("Copied");
        } catch {
          window.prompt("Copy link", value || location.href);
        }
        setTimeout(() => set(""), 2000);
      }}
    >
      {msg ? <Check /> : <Copy />}
      {msg || label}
    </button>
  );
}
export function External({
  url,
  children,
}: {
  url: string;
  children: ReactNode;
}) {
  return url ? (
    <a className="inline" target="_blank" rel="noreferrer" href={url}>
      {children} <ArrowUpRight />
    </a>
  ) : null;
}
export function Social({ p }: { p: Site["profile"] }) {
  return (
    <div className="social">
      {[
        [
          p.github,
          "GitHub",
          <svg key="g" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 .7A11.5 11.5 0 0 0 8.36 23.1c.58.1.79-.25.79-.56v-2.17c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.02 1.76 2.69 1.25 3.34.96.1-.74.4-1.25.73-1.54-2.55-.3-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.75 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .7Z" />
          </svg>,
        ],
        [
          p.linkedin,
          "LinkedIn",
          <svg key="l" viewBox="0 0 24 24" fill="currentColor">
            <path
              d="M4.2 2h15.6A2.2 2.2 0 0 1 22 4.2v15.6a2.2 2.2 0 0 1-2.2 2.2H4.2A2.2 2.2 0 0 1 2 19.8V4.2A2.2 2.2 0 0 1 4.2 2ZM5 9v10h3V9Zm1.5-4.7a1.77 1.77 0 1 0 0 3.54 1.77 1.77 0 0 0 0-3.54ZM10 9v10h3v-5c0-3.1 3.5-3.1 3.5 0v5h3v-5.8c0-5-4.9-5-6.5-2.8V9Z"
              fillRule="evenodd"
            />
          </svg>,
        ],
        ["mailto:" + p.email, "Email", <Mail key="m" />],
        [p.portfolio, "Previous portfolio", <Globe key="w" />],
      ].map(([url, label, ic]) =>
        url ? (
          <a
            key={String(label)}
            href={String(url)}
            aria-label={String(label)}
            title={String(label)}
            target="_blank"
            rel="noreferrer"
          >
            {ic}
          </a>
        ) : null,
      )}
    </div>
  );
}
export function Tilt({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={"tilt " + className}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const el = e.currentTarget,
          r = el.getBoundingClientRect();
        if (el.closest(".simple")) return;
        el.style.setProperty(
          "--light-x",
          (100 * (e.clientX - r.left)) / r.width + "%",
        );
        el.style.setProperty(
          "--light-y",
          (100 * (e.clientY - r.top)) / r.height + "%",
        );
        el.style.setProperty(
          "--rx",
          (0.5 - (e.clientY - r.y) / r.height) * 9 + "deg",
        );
        el.style.setProperty(
          "--ry",
          ((e.clientX - r.x) / r.width - 0.5) * 11 + "deg",
        );
      }}
      onPointerLeave={(e) => {
        for (const name of ["--rx", "--ry", "--light-x", "--light-y"])
          e.currentTarget.style.removeProperty(name);
      }}
    >
      {children}
    </div>
  );
}
