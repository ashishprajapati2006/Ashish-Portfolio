function textTarget(target: EventTarget | null) {
  if (
    !(target instanceof Element) ||
    target.closest(
      "input, textarea, select, [contenteditable], [inert], canvas",
    )
  )
    return null;
  // Keep the two-line name and its punctuation together. Elsewhere each
  // nested link, label or value should use its own font and color.
  const el =
    target.closest("h1, h2, .sphere button") ??
    (target.matches("svg, svg *, img") ? target.closest("a, button") : target);
  if (!(el instanceof HTMLElement)) return null;
  if (el.matches(".sphere button"))
    return el.querySelector<HTMLElement>("span");
  if (el.matches("h1, h2")) return el;
  for (const child of el.childNodes) {
    if (child.nodeType === Node.TEXT_NODE && child.textContent?.trim())
      return el;
  }
  return null;
}

// Measure the shaped text in place. The original nodes keep their kerning,
// line breaks, selection and accessible names while the visual copy moves.
function makeLetters(title: HTMLElement) {
  const heading = title.matches("h1, h2");
  const layer = document.createElement("text-lift");
  layer.className = "liftLetters";
  layer.setAttribute("aria-hidden", "true");
  const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      heading || node.parentElement === title
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT,
  });
  const size = parseFloat(getComputedStyle(title).fontSize);
  // Use the layer's origin, including any padding, borders and hover scaling.
  title.append(layer);
  const box = layer.getBoundingClientRect();
  const scale =
    box.width && layer.offsetWidth ? box.width / layer.offsetWidth : 1;
  const letters = document.createDocumentFragment();
  const range = document.createRange();
  const glyphs = [];
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement!;
    const surname = parent.matches(".intro h1 > span");
    const bounds = surname ? parent.getBoundingClientRect() : null;
    for (const { segment, index } of segmenter.segment(
      node.textContent ?? "",
    )) {
      if (!segment.trim()) continue;
      range.setStart(node, index);
      range.setEnd(node, index + segment.length);
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const letter = document.createElement("text-glyph");
      letter.dataset.letter = segment;
      letter.style.left = (rect.left - box.left) / scale + "px";
      letter.style.top = (rect.top + rect.height / 2 - box.top) / scale + "px";
      if (bounds) {
        letter.className = "surname";
        const fraction =
          (rect.left + rect.width / 2 - bounds.left) / bounds.width;
        letter.style.setProperty("--tint", fraction * 100 + "%");
      } else if (parent !== title) {
        letter.style.color = getComputedStyle(parent).color;
      }
      glyphs.push({
        letter,
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
      letters.append(letter);
    }
  }
  layer.append(letters);
  if (size < 24) layer.classList.add("compact");
  // The floating skill label follows hover on its icon, below the pointer.
  const owner = title.closest(".sphere button") ?? title;
  return { layer, glyphs, size, owner };
}

export function attachTextMotion(root: HTMLElement) {
  const pointer = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  if (!Intl.Segmenter) return () => {};
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  let active: ReturnType<typeof makeLetters> | undefined;
  let frame = 0,
    timer = 0;

  function clear() {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    active?.owner.removeEventListener("pointerleave", settle);
    active?.layer.remove();
    active = undefined;
  }

  function settle() {
    if (!active) return;
    cancelAnimationFrame(frame);
    active.layer.classList.add("settling");
    clearTimeout(timer);
    timer = window.setTimeout(clear, 460);
  }

  function move(e: PointerEvent) {
    if (e.pointerType !== "mouse" || e.buttons || !pointer.matches) return;
    const title = textTarget(e.target);
    if (!title) {
      if (active && !timer) settle();
      return;
    }
    if (active?.layer.parentElement !== title) {
      clear();
      active = makeLetters(title);
      active.owner.addEventListener("pointerleave", settle, options);
    }
    clearTimeout(timer);
    timer = 0;
    active.layer.classList.remove("settling");
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (!active) return;
      const { glyphs, size } = active;
      for (const { letter, x, y } of glyphs) {
        const dx = (e.clientX - x) / size;
        const dy =
          active.owner === active.layer.parentElement
            ? (e.clientY - y) / size
            : 0;
        // Let the surrounding letters make room for the ones moving forward.
        const lift = Math.max(0, 1 - (dx / 1.5) ** 2 - dy ** 2) ** 2;
        const spread = Math.max(0, 1 - (dx / 2.8) ** 2 - dy ** 2) ** 2;
        if (!spread) {
          letter.classList.remove("raised");
          continue;
        }
        letter.classList.add("raised");
        letter.style.setProperty(
          "--spread",
          (-dx * spread * 0.105).toFixed(3) + "em",
        );
        letter.style.setProperty("--lift", lift.toFixed(3));
        letter.style.setProperty("--turn", (dx * lift * 38).toFixed(2));
        letter.style.setProperty(
          "--lean",
          ((10 - dy * 32) * lift).toFixed(2) + "deg",
        );
      }
    });
  }

  root.addEventListener("pointermove", move, options);
  root.addEventListener("pointerdown", clear, options);
  root.addEventListener("focusin", clear, options);
  window.addEventListener("scroll", clear, { ...options, capture: true });
  window.addEventListener("keydown", clear, options);
  window.addEventListener("resize", clear, options);
  window.addEventListener("blur", clear, options);
  pointer.addEventListener("change", clear, options);
  return () => {
    controller.abort();
    clear();
  };
}
