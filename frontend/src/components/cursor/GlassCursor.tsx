import { createTrail } from "./trail";
import { useEffect, useRef } from "react";
import { ArrowUpRight, Download, Hand, Grab, ZoomIn } from "lucide-react";

function mode(el: Element, held: boolean) {
  if (
    el.closest(
      "dialog, input, textarea, select, [contenteditable=true], [disabled], .welcome",
    )
  )
    return "native";
  if (el.closest("a[download]")) return "download";
  if (el.closest("a[href^='http']")) return "external";
  if (el.closest("button.doc,button.sheet,.certs .links button")) return "zoom";
  if (
    el.closest(
      ".projectDevice .cover, .monitor, .projectDevice a, a[href^='/projects/']",
    )
  )
    return "view";
  if (el.closest("button, a, summary, [role=button]")) return "button";
  if (el.closest(".objectView [role=img],.sphere"))
    return held ? "grabbing" : "drag";
  return "normal";
}

export default function GlassCursor({
  enabled,
  simple,
}: {
  enabled: boolean;
  simple: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const layer = ref.current;
    if (!layer || !enabled) return;
    let trail: ReturnType<typeof createTrail>;
    const dot = layer.querySelector<HTMLElement>(".pointerCore")!;
    const pointer = matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );
    const root = document.documentElement;
    let visible = false,
      held = false;
    function hide() {
      held = false;
      if (!visible) return;
      root.classList.remove("glassActive");
      visible = false;
      trail?.reset();
      layer!.removeAttribute("data-pressed");
    }

    function track(event: PointerEvent) {
      const target = event.target;
      if (
        !pointer.matches ||
        event.pointerType !== "mouse" ||
        !(target instanceof Element) ||
        document.hidden ||
        document.querySelector("dialog[open]")
      )
        return hide();
      const kind = mode(target, held);
      if (kind === "native" || (event.buttons && !held)) return hide();
      const { clientX: x, clientY: y } = event;
      if (!visible) {
        trail ??= createTrail(layer!.querySelector("canvas")!, simple);
        visible = true;
        root.classList.add("glassActive");
      }
      if (layer!.dataset.mode !== kind) layer!.dataset.mode = kind;
      dot.style.transform = `translate3d(${x}px,${y}px,0)`;
      trail?.move(x, y);
    }
    function down(e: PointerEvent) {
      if (e.button !== 0 || !(e.target instanceof Element)) return;
      const state = mode(e.target, false);
      if (state === "normal" || state === "native") return hide();
      held = true;
      track(e);
      if (visible) layer!.setAttribute("data-pressed", "");
    }
    function up(e: PointerEvent) {
      held = false;
      layer!.removeAttribute("data-pressed");
      track(e);
    }
    const controller = new AbortController(),
      options = { signal: controller.signal, passive: true, capture: true };
    window.addEventListener("pointermove", track, options);
    window.addEventListener("pointerover", track, options);
    window.addEventListener("pointerdown", down, options);
    window.addEventListener("pointerup", up, options);
    window.addEventListener("pointercancel", hide, options);
    window.addEventListener("blur", hide, options);
    window.addEventListener("keydown", hide, options);
    window.addEventListener("scroll", hide, options);
    window.addEventListener("resize", hide, options);
    document.documentElement.addEventListener("pointerleave", hide, options);
    document.addEventListener("visibilitychange", hide, options);
    pointer.addEventListener("change", hide, options);
    return () => {
      controller.abort();
      hide();
    };
  }, [enabled, simple]);
  return (
    <div ref={ref} aria-hidden className="glassPointer">
      <canvas className="pointerTrail" />
      <div className="pointerCore">
        <div className="lens">
          <i />
          <strong data-for="view">VIEW</strong>
          <ZoomIn data-for="zoom" />
          <ArrowUpRight data-for="external" />
          <span data-for="download">
            <Download />
            Download
          </span>
          <span data-for="drag">
            <Hand />
            Drag
          </span>
          <Grab data-for="grabbing" />
        </div>
      </div>
    </div>
  );
}
