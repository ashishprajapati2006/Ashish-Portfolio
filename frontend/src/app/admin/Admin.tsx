"use client";
import { useState, useEffect } from "react";
import { api } from "../../services/api";
import Link from "next/link";
import { ArrowUp, ArrowDown, Plus, Trash2, Save, LogOut } from "lucide-react";
import { initial, Site } from "../../data/site";
type Tab = keyof Site | "inbox" | "traffic";
type Fields = Record<string, string | boolean>;
type Payload = {
  site: Site;
  version: number;
  messages: Record<string, string>[];
  views: { path: string; hits: number }[];
};
const title = (s: string) =>
  s.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
const hints: Record<string, string> = {
  steps: "One step per line, formatted as Title | Explanation",
  chart: "One bar per line, formatted as Label|42| units",
  slug: "Lowercase letters, numbers and hyphens",
  tags: "Separate with commas",
  items: "Separate with commas",
  availability: "Leave blank to hide",
};
async function call(action = "", payload?: unknown) {
  const upload = payload instanceof FormData;
  const res = await api("admin" + (action ? "/" + action : ""), {
    method: payload ? "POST" : "GET",
    body: upload ? payload : payload ? JSON.stringify(payload) : undefined,
    headers: upload ? {} : { "Content-Type": "application/json" },
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error || "Request failed");
  return data;
}
export default function Admin() {
  const [data, load] = useState<Payload>(),
    [tab, select] = useState<Tab>("profile"),
    [status, msg] = useState(""),
    [busy, wait] = useState(false),
    [dirty, mark] = useState(false);
  useEffect(() => {
    call()
      .then(load)
      .catch(() => {});
  }, []);
  useEffect(() => {
    const ask = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    if (dirty) window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
  async function run(f: () => Promise<void>) {
    wait(true);
    msg("Working…");
    try {
      await f();
    } catch (e) {
      msg(e instanceof Error ? e.message : "Try again.");
    } finally {
      wait(false);
    }
  }
  if (!data)
    return (
      <div className="site">
        <div className="wrap inner">
          <form
            className="panel login"
            onSubmit={(e) => {
              e.preventDefault();
              const password = new FormData(e.currentTarget).get("password");
              run(async () => {
                await call("login", { password });
                load(await call());
                msg("");
              });
            }}
          >
            <small>Private access</small>
            <h2>Portfolio editor</h2>
            <label>
              Password
              <input
                required
                type="password"
                name="password"
                autoComplete="current-password"
              />
            </label>
            <button className="btn primary" disabled={busy}>
              Sign in
            </button>
            <p role="status">{status}</p>
            <Link href="/">Back to portfolio</Link>
          </form>
        </div>
      </div>
    );
  const { site, version, messages, views } = data,
    settings = tab !== "inbox" && tab !== "traffic",
    single = tab === "profile",
    fixed = tab === "sections";
  const rows: Fields[] = !settings
    ? []
    : single
      ? [site.profile]
      : site[tab as Exclude<keyof Site, "profile">];
  function replace(items: Fields[]) {
    load(
      (old) =>
        old && {
          ...old,
          site: { ...old.site, [tab]: single ? items[0] : items },
        },
    );
    mark(true);
    msg("Unsaved changes");
  }
  function update(i: number, key: string, v: string | boolean) {
    replace(rows.map((row, n) => (n === i ? { ...row, [key]: v } : row)));
  }
  function reorder(i: number, j: number) {
    const copy = rows.slice();
    copy.splice(j, 0, ...copy.splice(i, 1));
    replace(copy);
  }
  return (
    <div className="site admin">
      <div className="wrap inner">
        <div className="sectionTitle">
          <h2>Portfolio editor</h2>
          <Link href="/" target="_blank">
            View site ↗
          </Link>
          <button
            className="inline"
            disabled={busy}
            onClick={() => {
              if (!dirty || confirm("Discard unsaved changes?"))
                run(async () => {
                  await call("logout", {});
                  load(undefined);
                  mark(false);
                  msg("Signed out");
                });
            }}
          >
            <LogOut />
            Sign out
          </button>
        </div>
        <div className="filters">
          {[...Object.keys(site), "inbox", "traffic"].map((name) => (
            <button
              key={name}
              disabled={busy}
              aria-pressed={name === tab}
              onClick={() => select(name as Tab)}
            >
              {title(name)}
            </button>
          ))}
        </div>
        <div className="save">
          <button
            disabled={busy || !dirty}
            className="btn primary"
            onClick={() =>
              run(async () => {
                const { version: v } = await call("save", { site, version });
                load({ ...data, version: v });
                mark(false);
                msg("Changes published");
              })
            }
          >
            <Save />
            Save changes
          </button>
          <div role="status">{status}</div>
        </div>
        {!settings && (
          <button
            className="inline"
            onClick={() =>
              run(async () => {
                const fresh = await call();
                load({ ...data, messages: fresh.messages, views: fresh.views });
                msg("Refreshed");
              })
            }
          >
            Refresh
          </button>
        )}
        {tab === "inbox" && (
          <>
            <h3>Inbox · {messages.length}</h3>
            {messages.map((m) => (
              <details className="panel" key={m.id}>
                <summary>
                  {m.name} · {m.subject}
                </summary>
                <p>
                  {m.created} · {m.opportunity} · {m.company}
                </p>
                <a href={"mailto:" + m.email}>{m.email}</a>
                <p style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
                <small>{m.delivery}</small>
              </details>
            ))}
          </>
        )}
        {tab === "traffic" && (
          <>
            <h3>Page views</h3>
            <p>
              Aggregate counts by path. Visitors with Do Not Track enabled are
              excluded.
            </p>
            {views.map((v) => (
              <div className="row" key={v.path}>
                {v.path}
                <strong>{v.hits}</strong>
              </div>
            ))}
          </>
        )}
        <fieldset disabled={busy} key={tab}>
          {rows.map((row, i) => (
            <details
              className="panel"
              key={i}
              open={single || fixed || !row.title}
            >
              <summary>
                {single ? "Personal information" : row.title || "New item"}
              </summary>
              {!single && (
                <div className="links">
                  <button
                    disabled={!i}
                    className="inline"
                    onClick={() => reorder(i, i - 1)}
                  >
                    <ArrowUp />
                    Move up
                  </button>
                  <button
                    disabled={i === rows.length - 1}
                    className="inline"
                    onClick={() => reorder(i, i + 1)}
                  >
                    <ArrowDown />
                    Move down
                  </button>
                  {!fixed && (
                    <button
                      className="inline"
                      onClick={() => {
                        if (confirm("Remove this item from the draft?"))
                          replace(rows.filter((_, n) => n !== i));
                      }}
                    >
                      <Trash2 />
                      Remove
                    </button>
                  )}
                </div>
              )}
              {Object.entries(row).map(([key, v]) => {
                if (fixed && key === "title") return null;
                const type = key.endsWith("Resume")
                  ? "pdf"
                  : ["image", "photo"].includes(key)
                    ? "image"
                    : key === "asset"
                      ? "document"
                      : "";
                return (
                  <div key={key}>
                    <label>
                      {title(key)}{" "}
                      {typeof v === "boolean" ? (
                        <input
                          type="checkbox"
                          checked={v}
                          onChange={(e) => update(i, key, e.target.checked)}
                        />
                      ) : type ? (
                        <>
                          <input readOnly value={v} />
                          <input
                            type="file"
                            aria-label={"Upload " + key}
                            accept={
                              type === "pdf"
                                ? ".pdf"
                                : type === "image"
                                  ? ".png,.jpg,.jpeg,.webp"
                                  : ".pdf,.png,.jpg,.jpeg,.webp"
                            }
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f)
                                run(async () => {
                                  if (f.size > 4000000)
                                    throw Error("4 MB maximum");
                                  const body = new FormData();
                                  body.set("file", f);
                                  body.set("type", type);
                                  update(
                                    i,
                                    key,
                                    (await call("upload", body)).url,
                                  );
                                });
                            }}
                          />
                        </>
                      ) : [
                          "summary",
                          "bio",
                          "intro",
                          "steps",
                          "chart",
                          "result",
                          "detail",
                          "items",
                          "next",
                        ].includes(key) ? (
                        <textarea
                          rows={4}
                          value={v}
                          onChange={(e) => update(i, key, e.target.value)}
                        />
                      ) : (
                        <input
                          value={v}
                          onChange={(e) => update(i, key, e.target.value)}
                        />
                      )}
                      {hints[key]}
                    </label>
                  </div>
                );
              })}
            </details>
          ))}
          {settings && !single && !fixed && (
            <button
              className="btn"
              onClick={() => {
                const row = initial[tab as Exclude<keyof Site, "profile">][0];
                replace([
                  ...rows,
                  Object.fromEntries(
                    Object.entries(row).map(([k, v]) => [
                      k,
                      typeof v === "boolean" ? false : "",
                    ]),
                  ),
                ]);
              }}
            >
              <Plus />
              Add item
            </button>
          )}
        </fieldset>
      </div>
    </div>
  );
}
