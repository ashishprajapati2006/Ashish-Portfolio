import { useRef, useLayoutEffect } from "react";
import { SkipForward } from "lucide-react";
import { LogoMark } from "../UI";
import { playSound } from "../../lib/soundManager";

const sessionKey = "ap.welcome.v1";
let seen = false;
export default function Welcome({
  home,
  replay,
}: {
  home: boolean;
  replay: number;
}) {
  const element = useRef<HTMLDialogElement>(null);
  const lastReplay = useRef(0);
  useLayoutEffect(() => {
    document.documentElement.removeAttribute("data-ap-start");
    const dialog = element.current!;
    const manual = replay !== lastReplay.current;
    let reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let played = seen;
    try {
      played ||= sessionStorage.getItem(sessionKey) === "1";
      reduce ||= localStorage.graphics === "Reduced Motion";
    } catch {}
    if (!manual && (!home || played)) return;
    const short = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
    const speed = short ? 0.57 : 1;
    const animations: Animation[] = [];
    const timers: number[] = [];
    let live = true;
    const later = (fn: () => void, time: number) =>
      timers.push(window.setTimeout(fn, time));
    function end() {
      live = false;
      timers.forEach(clearTimeout);
      animations.forEach((a) => a.cancel());
      if (dialog.open) dialog.close();
    }
    const skip = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        end();
      }
      if (dialog.open) event.stopPropagation();
    };
    function animate(
      target: Element | null,
      frames: Keyframe[],
      delay: number,
      duration: number,
      fill: FillMode = "both",
    ) {
      if (target)
        animations.push(
          target.animate(frames, {
            duration: duration * speed,
            delay: delay * speed,
            easing: "cubic-bezier(.22,.76,.18,1)",
            fill,
          }),
        );
    }
    // Defer session writes until the mounted effect survives a Strict Mode cleanup.
    queueMicrotask(() => {
      if (!live) return;
      lastReplay.current = replay;
      seen = true;
      try {
        sessionStorage.setItem(sessionKey, "1");
      } catch {}
      try {
        dialog.showModal();
        dialog.dataset.reduced = String(reduce);
        const mark = dialog.querySelector<HTMLElement>(".launchMark")!;
        const sky = dialog.querySelector(".launchSky");
        const text = dialog.querySelector(".launchText");
        const nav = document.querySelector("header .logo svg");
        const fade = [{ opacity: 0 }, { opacity: 1 }];
        const out = [...fade].reverse();
        later(end, reduce ? 530 : 3750 * speed);
        if (reduce) {
          animations.push(mark.animate(fade, { duration: 230 }));
          animations.push(
            dialog.animate(out, {
              duration: 190,
              delay: 340,
              fill: "forwards",
            }),
          );
          return;
        }
        animate(
          dialog.querySelector(".ignition"),
          [
            { opacity: 0, scale: ".3" },
            { opacity: 1, scale: "1.4", offset: 0.53 },
            { opacity: 0, scale: "2.2" },
          ],
          0,
          700,
        );
        animate(
          dialog.querySelector(".wave"),
          [
            { opacity: 0, scale: ".04" },
            { opacity: 1, offset: 0.35 },
            { opacity: 0, scale: "1.3" },
          ],
          120,
          1230,
        );
        animate(dialog.querySelector(".orbitArt"), fade, 300, 1120);
        animate(
          mark,
          [
            {
              opacity: 0,
              transform:
                "perspective(620px) rotateY(-55deg) rotateX(20deg) scale(.65)",
            },
            {
              opacity: 1,
              transform: "perspective(620px) rotateY(0) rotateX(0) scale(1)",
            },
          ],
          490,
          1020,
          "backwards",
        );
        mark.querySelectorAll("svg > *").forEach((part, i) => {
          animate(
            part,
            [
              {
                opacity: 0,
                transform:
                  i === 0
                    ? "translate(-16px,10px)"
                    : i === 1
                      ? "translate(14px,-10px)"
                      : "scale(.1)",
              },
              { opacity: 1, transform: "none" },
            ],
            530 + i * 133,
            680,
          );
        });
        later(() => void playSound("logo"), 600 * speed);
        animate(
          mark,
          [{ translate: "0 0" }, { translate: "0 var(--lift)" }],
          1250,
          710,
        );
        const rise = [
          {
            opacity: 0,
            transform: "translateY(16px)",
            filter: short ? "none" : "blur(6px)",
          },
          { opacity: 1, transform: "none", filter: "none" },
        ];
        animate(text!.querySelector("p"), rise, 1450, 475);
        text!
          .querySelectorAll("b")
          .forEach((letter, i) => animate(letter, rise, 1610 + i * 29, 425));
        animate(text!.querySelector("small"), rise, 2050, 420);
        animate(text, out, 2660, 430, "forwards");
        animate(sky, out, 2790, 820, "forwards");
        if (nav) {
          const target = nav.getBoundingClientRect();
          const dx = target.x + target.width / 2 - innerWidth / 2,
            dy = target.y + target.height / 2 - innerHeight / 2;
          animate(
            mark,
            [
              { translate: "0 var(--lift)", scale: "1" },
              {
                translate: dx + "px " + dy + "px",
                scale: String(target.width / mark.offsetWidth),
              },
            ],
            2750,
            875,
            "forwards",
          );
          animate(mark, out, 3540, 180, "forwards");
          animate(nav, fade, 3440, 210);
        }
        animate(document.querySelector(".site header"), fade, 2850, 550);
        animate(
          document.querySelector(".hero .universe"),
          [
            { opacity: 0, scale: ".91" },
            { opacity: 1, scale: "1" },
          ],
          2750,
          840,
        );
        document
          .querySelectorAll(".hero .intro > *, .heroFoot")
          .forEach((el, i) => animate(el, rise, 2780 + i * 67, 490));
      } catch {
        end();
      }
    });
    const button = dialog.querySelector("button")!;
    button.addEventListener("click", end);
    dialog.addEventListener("keydown", skip);
    dialog.addEventListener("cancel", end);
    return () => {
      end();
      button.removeEventListener("click", end);
      dialog.removeEventListener("keydown", skip);
      dialog.removeEventListener("cancel", end);
    };
  }, [home, replay]);
  return (
    <dialog
      ref={element}
      className="welcome"
      aria-label="Welcome to Ashish Prajapati's portfolio"
    >
      <div className="launchSky" aria-hidden>
        <div className="orbitArt">
          <svg viewBox="0 0 1000 700" fill="none" strokeWidth=".7">
            <defs>
              <linearGradient id="orbitLight" x1="0" x2="1" y1="0" y2=".5">
                <stop stopColor="#bdadff" stopOpacity="0" />
                <stop offset=".48" stopColor="#a186ff" stopOpacity=".5" />
                <stop offset="1" stopColor="#83dcff" stopOpacity=".03" />
              </linearGradient>
            </defs>
            <g stroke="url(#orbitLight)" transform="rotate(-16 500 350)">
              <ellipse cx="500" cy="350" rx="488" ry="202" />
              <ellipse
                cx="500"
                cy="350"
                rx="463"
                ry="194"
                strokeDasharray="1 7"
              />
              <circle cx="500" cy="350" r="298" />
              <circle cx="500" cy="350" r="305" strokeDasharray="1 14" />
            </g>
            <circle cx="128" cy="582" r="2.6" fill="#e3d9ff" />
            <circle cx="787" cy="270" r="2" fill="#9fdeff" />
          </svg>
        </div>
        <i className="wave" />
        <i className="ignition" />
      </div>
      <div className="launchMark" aria-hidden>
        <LogoMark />
      </div>
      <div className="launchText">
        <p>Welcome to my portfolio</p>
        <div aria-label="ASHISH PRAJAPATI">
          {Array.from("ASHISH PRAJAPATI", (c, i) => (
            <b aria-hidden key={i}>
              {c === " " ? "\u00a0" : c}
            </b>
          ))}
        </div>
        <small>
          Data Analytics • Artificial Intelligence • Machine Learning
        </small>
      </div>
      <button type="button">
        Skip Intro <SkipForward size={14} />
      </button>
    </dialog>
  );
}
