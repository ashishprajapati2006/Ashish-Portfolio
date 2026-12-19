"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  List,
  MessageCircleMore,
  Minus,
  Trash2,
  X,
} from "lucide-react";
import type { Site } from "../../data/site";
import knowledge from "../../data/chatbot.json";
import { matchQuestion } from "../../lib/chatbotEngine";
import { playSound, unlockSound } from "../../lib/soundManager";
import ChatMessage from "./ChatMessage";

type Turn = { question: string; id: string };
const storageKey = "ask-ashish.chat.v1";

function readHistory(): Turn[] {
  try {
    const data = JSON.parse(sessionStorage.getItem(storageKey) ?? "[]");
    if (Array.isArray(data))
      return data.filter(
        (t) => typeof t?.question === "string" && typeof t.id === "string",
      );
  } catch {
    // Browsers may block storage or discard it during a session.
  }
  return [];
}

function Avatar() {
  return (
    <span className="ask-face">
      <img
        className="ask-avatar"
        src="/images/avatar-small.webp"
        alt=""
        width="48"
        height="48"
      />
      <i aria-hidden />
    </span>
  );
}

export default function Chatbot({ site }: { site: Site }) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>(readHistory);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [suggestions, setSuggestions] = useState(false);
  const [unread, notify] = useState(false);
  const [closing, exit] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => {
      setTyping(false);
      if (panelRef.current) void playSound("notification");
      else notify(true);
    }, 520);
    return () => clearTimeout(timer);
  }, [typing]);

  useEffect(() => {
    if (!open) return;
    const target = matchMedia("(pointer: fine)").matches ? input : panelRef;
    target.current?.focus({ preventScroll: true });
    // Keep the composer above the on-screen keyboard on mobile browsers.
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (!viewport || !panel) return;
    function resize() {
      if (!viewport || !panel || viewport.scale !== 1) return;
      panel.style.setProperty("--ask-height", viewport.height + "px");
      panel.style.setProperty(
        "--ask-lift",
        Math.max(0, innerHeight - viewport.offsetTop - viewport.height) + "px",
      );
    }
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [open]);

  useEffect(() => {
    const box = log.current;
    if (!box) return;
    // Show the start of a long list of cards instead of skipping to its end.
    box.scrollTop = suggestions
      ? box.scrollHeight
      : (latest.current?.offsetTop ?? 0);
  }, [open, turns, typing, suggestions]);

  function save(next: Turn[]) {
    setTurns(next);
    try {
      if (next.length) sessionStorage.setItem(storageKey, JSON.stringify(next));
      else sessionStorage.removeItem(storageKey);
    } catch {
      // Keep the current in-memory conversation usable.
    }
  }
  function send(value: string) {
    const question = value.trim();
    if (!question || typing) return;
    unlockSound();
    const id = matchQuestion(question)?.id ?? "";
    save([...turns, { question, id }]);
    setDraft("");
    setSuggestions(false);
    setTyping(true);
    if (matchMedia("(pointer: fine)").matches)
      input.current?.focus({ preventScroll: true });
  }
  function dismiss(clearDraft: boolean) {
    if (closing) return;
    const panel = panelRef.current;
    function finish() {
      exit(false);
      setOpen(false);
      requestAnimationFrame(() =>
        launcher.current?.focus({ preventScroll: true }),
      );
    }
    if (
      panel &&
      !panel.closest(".simple") &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      exit(true);
      panel
        .animate(
          [
            { opacity: 1, transform: "none" },
            {
              opacity: 0,
              transform:
                "perspective(850px) translateY(12px) rotateX(9deg) scale(.94)",
            },
          ],
          { duration: 210, easing: "ease-in", fill: "forwards" },
        )
        .finished.then(finish, finish);
    } else finish();
    if (clearDraft) {
      setDraft("");
      setSuggestions(false);
    }
  }

  return (
    <div
      className="ask"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          void playSound("close", true);
          dismiss(false);
        }
      }}
    >
      <button
        type="button"
        ref={launcher}
        hidden={open}
        className="ask-launch"
        title="Ask Ashish AI"
        aria-label="Ask Ashish AI"
        aria-expanded={open}
        onClick={() => {
          notify(false);
          setOpen(true);
        }}
      >
        <Avatar />
        <MessageCircleMore />
        <i
          className={"ask-signal" + (unread ? " unread" : "")}
          aria-label={unread ? "New reply" : undefined}
        />
      </button>
      {open && (
        <div
          className="ask-panel"
          inert={closing}
          role="dialog"
          aria-label="Ask Ashish AI"
          tabIndex={-1}
          ref={panelRef}
        >
          <div className="ask-head">
            <Avatar />
            <div>
              <strong>Ask Ashish AI</strong>
              <span>Portfolio assistant</span>
            </div>
            <button
              type="button"
              aria-label="Clear chat"
              title="Clear chat"
              onClick={() => {
                save([]);
                setTyping(false);
                setDraft("");
                setSuggestions(false);
              }}
            >
              <Trash2 />
            </button>
            <button
              type="button"
              aria-label="Minimize chat"
              title="Minimize chat"
              onClick={() => dismiss(false)}
            >
              <Minus />
            </button>
            <button
              type="button"
              aria-label="Close chat"
              title="Close chat"
              onClick={() => dismiss(true)}
            >
              <X />
            </button>
          </div>
          <div
            className="ask-log"
            ref={log}
            role="log"
            aria-label="Conversation"
            aria-live="polite"
          >
            <div className="ask-bubble">{knowledge.welcome}</div>
            {turns.map(({ question, id }, i) => {
              const last = i === turns.length - 1;
              return (
                <div
                  className="ask-turn"
                  key={i}
                  ref={last ? latest : undefined}
                >
                  <div className="ask-question">{question}</div>
                  {last && typing ? (
                    <div
                      className="ask-typing"
                      role="status"
                      aria-label="Typing"
                    >
                      <i />
                      <i />
                      <i />
                    </div>
                  ) : (
                    <ChatMessage
                      id={id}
                      site={site}
                      close={() => dismiss(true)}
                    />
                  )}
                </div>
              );
            })}
            {(!turns.length || suggestions) && (
              <div className="ask-suggestions">
                <div>Quick questions</div>
                {knowledge.quickQuestions.map((q) => (
                  <button type="button" key={q} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
            )}
          </div>
          <form
            className="ask-compose"
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            {!!turns.length && (
              <button
                type="button"
                disabled={typing}
                title="Quick questions"
                aria-label="Quick questions"
                aria-expanded={suggestions}
                onClick={() => setSuggestions(!suggestions)}
              >
                <List />
              </button>
            )}
            <input
              ref={input}
              aria-label="Ask about Ashish"
              autoComplete="off"
              maxLength={300}
              enterKeyHint="send"
              placeholder="Ask about Ashish…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={typing || !draft.trim()}
            >
              <ArrowUp />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
