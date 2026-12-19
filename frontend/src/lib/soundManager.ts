type Cue =
  | "logo"
  | "click"
  | "navigation"
  | "open"
  | "close"
  | "success"
  | "notification"
  | "download"
  | "toggle";
const defaults = {
  enabled: true,
  volume: 12,
  interface: true,
  chat: true,
  confirmations: true,
};
export type Preferences = typeof defaults;
const key = "ashish.sound.v1";
let prefs = defaults;
let context: AudioContext | undefined;
let playing: AudioBufferSourceNode | undefined;
let last = -Infinity,
  serial = 0;
const buffers = new Map<Cue, Promise<AudioBuffer>>();
export function loadSound() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (
      saved &&
      Object.keys(defaults).every(
        (k) => typeof saved[k] === typeof defaults[k as keyof Preferences],
      ) &&
      saved.volume >= 0 &&
      saved.volume <= 100
    )
      prefs = saved;
  } catch {}
  return prefs;
}
export function updateSound(next: Preferences) {
  prefs = next;
  try {
    localStorage.setItem(key, JSON.stringify(prefs));
  } catch {}
  serial++;
  playing?.stop();
}
export function unlockSound() {
  if (!prefs.enabled || !prefs.volume || !window.AudioContext) return;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume().catch(() => {});
  } catch {}
}
export async function playSound(cue: Cue, chat = false) {
  const ctx = context;
  const group =
    chat || cue === "notification"
      ? "chat"
      : cue === "success" || cue === "download"
        ? "confirmations"
        : "interface";
  if (
    !ctx ||
    !prefs.enabled ||
    !prefs.volume ||
    !prefs[group] ||
    document.hidden
  )
    return;
  const now = performance.now();
  if (now - last < 95 && cue !== "success" && cue !== "notification") return;
  last = now;
  const token = ++serial;
  try {
    if (!buffers.has(cue)) {
      const src = "/sounds/" + cue + ".wav";
      buffers.set(
        cue,
        fetch(src)
          .then((r) => r.arrayBuffer())
          .then((bytes) => ctx.decodeAudioData(bytes)),
      );
    }
    const buffer = await buffers.get(cue);
    if (
      token !== serial ||
      document.hidden ||
      !buffer ||
      performance.now() - now > 900
    )
      return;
    const node = ctx.createBufferSource(),
      gain = ctx.createGain();
    node.buffer = buffer;
    gain.gain.value = prefs.volume / 100;
    node.connect(gain).connect(ctx.destination);
    node.onended = () => {
      node.disconnect();
      gain.disconnect();
      if (playing === node) playing = undefined;
    };
    playing?.stop();
    playing = node;
    node.start();
  } catch {
    buffers.delete(cue);
  }
}
export function soundForClick(target: EventTarget) {
  if (!(target instanceof Element)) return;
  const item = target.closest("button,a,summary");
  if (
    !item ||
    item.closest("[data-audio-settings]") ||
    item.matches(":disabled")
  )
    return;
  unlockSound();
  const chat = !!item.closest(".ask");
  const cue = item.hasAttribute("download")
    ? "download"
    : item.matches(
          ".ask-launch,.cover,.monitor,.doc,.sheet,a[href^='/projects/']",
        )
      ? "open"
      : item.matches(
            ".close,[aria-label='Close chat'],[aria-label='Minimize chat']",
          )
        ? "close"
        : item.closest(".settings,.filters,.modes")
          ? "toggle"
          : item.matches("a")
            ? "navigation"
            : "click";
  void playSound(cue, chat && cue !== "download");
}
