import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { attachTextMotion } from "./textMotion";
export function attach(el: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  const detachTextMotion = attachTextMotion(el);
  const buttons = Array.from(el.querySelectorAll<HTMLElement>(".btn"));
  function magnet(e: PointerEvent) {
    if (e.pointerType !== "mouse") return;
    const b = e.currentTarget as HTMLElement;
    const box = b.getBoundingClientRect();
    const x = 4 * ((e.clientX - box.left) / box.width - 0.5);
    const y = 4 * ((e.clientY - box.top) / box.height - 0.5);
    b.style.translate = e.type === "pointerleave" ? "" : x + "px " + y + "px";
  }
  buttons.forEach((b) => {
    b.addEventListener("pointermove", magnet);
    b.addEventListener("pointerleave", magnet);
  });
  const context = gsap.context(() => {
    const timeline = el.querySelector(".experienceLine");
    if (timeline) {
      gsap.fromTo(
        timeline,
        { "--line": "0%" },
        {
          "--line": "100%",
          ease: "none",
          scrollTrigger: {
            trigger: timeline,
            start: "top 60%",
            end: "bottom 52%",
            scrub: 0.3,
          },
        },
      );
      timeline.querySelectorAll(".tilt").forEach((card) =>
        ScrollTrigger.create({
          trigger: card,
          start: "top 55%",
          end: "bottom 55%",
          toggleClass: "current",
        }),
      );
    }
    const target = el.querySelector(".universe");
    if (target)
      gsap.to(target, {
        scale: 0.91,
        scrollTrigger: {
          trigger: el.querySelector(".hero"),
          start: "top top",
          end: "bottom top",
          scrub: 0.4,
        },
      });
    el.querySelectorAll<HTMLElement>(
      ".timeline>.tilt,.certs .card,.cards:not(.rail) .cover img,.flow,.chart,.stats>div",
    ).forEach((item, i) => {
      const rect = item.getBoundingClientRect();
      if (rect.top < innerHeight) return;
      gsap.fromTo(
        item,
        { y: 30, rotationX: -6, transformPerspective: 900, opacity: 0.35 },
        {
          y: 0,
          rotationX: 0,
          opacity: 1,
          ease: "power1.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: item,
            start: "top 102%",
            end: "top 72%",
            scrub: 0.35,
            invalidateOnRefresh: true,
          },
          delay: (i % 2) * 0.03,
        },
      );
    });
  }, el);
  return () => {
    detachTextMotion();
    context.revert();
    buttons.forEach((b) => {
      b.style.translate = "";
      b.removeEventListener("pointermove", magnet);
      b.removeEventListener("pointerleave", magnet);
    });
  };
}
