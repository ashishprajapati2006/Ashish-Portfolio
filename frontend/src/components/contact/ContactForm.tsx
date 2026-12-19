import { api } from "../../services/api";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  Send,
  LoaderCircle,
  Mail,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { opportunities } from "../../data/site";
import { playSound, unlockSound } from "../../lib/soundManager";

function ContactSuccess({
  name,
  again,
  projects,
}: {
  name: string;
  again: () => void;
  projects: boolean;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    card.current?.focus({ preventScroll: true });
    card.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);
  return (
    <div ref={card} className="panel thanks" tabIndex={-1} role="status">
      <div aria-hidden className="delivery">
        <div className="envelope">
          <i />
          <b />
          <span />
        </div>
        <div className="seal">
          <Check size={55} strokeWidth={2.4} />
        </div>
      </div>
      <div className="thanksText">
        <h2>Thanks for connecting, {name}! 💜</h2>
        <p>
          Your message has been submitted successfully.
          <br />I appreciate you reaching out and will get back to you as soon
          as possible.
        </p>
        <strong>— Ashish Prajapati</strong>
        <div className="links">
          <button type="button" className="btn primary" onClick={again}>
            <RotateCcw />
            Send Another Message
          </button>
          {projects && (
            <Link href="/projects" className="btn">
              Explore My Projects <ArrowUpRight />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ContactForm({
  email,
  projects,
  onSuccess,
}: {
  email: string;
  projects: boolean;
  onSuccess: (ok: boolean) => void;
}) {
  const [busy, wait] = useState(false),
    [failed, fail] = useState(false),
    [name, done] = useState(""),
    [offline, fileMode] = useState(false),
    [draft, setDraft] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const sending = useRef(false);
  useEffect(() => {
    fileMode(location.protocol === "file:");
    if (
      (location.protocol === "file:"
        ? location.hash
        : location.search
      ).includes("hire") &&
      form.current
    )
      (
        form.current.elements.namedItem("opportunity") as HTMLSelectElement
      ).value = opportunities[0];
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending.current) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (offline) {
      const body = [
        data.name,
        data.email,
        data.company,
        data.opportunity,
        data.message,
      ].join("\n");
      location.href =
        "mailto:" +
        email +
        "?subject=" +
        encodeURIComponent(String(data.subject)) +
        "&body=" +
        encodeURIComponent(body);
      setDraft(true);
      return;
    }
    unlockSound();
    sending.current = true;
    wait(true);
    fail(false);
    try {
      const response = await api("contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!response.ok || (result.stored !== true && result.sent !== true))
        throw Error();
      done(String(data.name).trim().split(/\s+/)[0]);
      onSuccess(true);
      void playSound("success");
    } catch {
      fail(true);
    } finally {
      wait(false);
      sending.current = false;
    }
  }
  if (name)
    return (
      <ContactSuccess
        name={name}
        projects={projects}
        again={() => {
          done("");
          onSuccess(false);
          requestAnimationFrame(() =>
            form.current?.querySelector("input")?.focus(),
          );
        }}
      />
    );
  return (
    <form
      ref={form}
      className="panel connectForm"
      aria-busy={busy}
      onSubmit={submit}
    >
      <fieldset disabled={busy}>
        <label>
          Full name
          <input
            required
            name="name"
            autoComplete="name"
            minLength={2}
            maxLength={100}
          />
        </label>
        <label>
          Email address
          <input
            required
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
          />
        </label>
        <label>
          Company (optional)
          <input name="company" autoComplete="organization" maxLength={120} />
        </label>
        <label>
          Opportunity type
          <select
            id="opportunity"
            name="opportunity"
            defaultValue="General Inquiry"
          >
            {opportunities.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Subject
          <input name="subject" required minLength={3} maxLength={140} />
        </label>
        <label>
          Message
          <textarea
            name="message"
            required
            minLength={10}
            maxLength={4000}
            rows={5}
          />
        </label>
        <input hidden name="website" autoComplete="off" tabIndex={-1} />
      </fieldset>
      {failed && (
        <div role="alert">
          Something went wrong while sending your message. Please try again or
          contact me directly through email.
        </div>
      )}
      <div className="links">
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? (
            <>
              <LoaderCircle className="sending" />
              Sending...
            </>
          ) : failed ? (
            <>
              <RotateCcw />
              Retry
            </>
          ) : (
            <>
              {offline ? "Open email app" : "Send message"}
              <Send />
            </>
          )}
        </button>
        {failed && (
          <a className="btn" href={"mailto:" + email}>
            <Mail />
            Email Me
          </a>
        )}
      </div>
      {draft && (
        <div role="status">Send the draft in your email app to finish.</div>
      )}
    </form>
  );
}
