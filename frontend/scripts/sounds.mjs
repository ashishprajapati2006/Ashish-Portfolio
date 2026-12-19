import { chromium } from "@playwright/test";
import fs from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
});
try {
  const p = await b.newPage();
  const clips = await p.evaluate(async () => {
    const data = {};
    // Each partial has an onset, start and end frequencies, duration and peak amplitude.
    const scores = {
      logo:[[0,277,369,0.47,0.19],[0.095,554,554,0.54,0.14],[0.18,830,830,0.48,0.09]],
      click: [
        [0, 1240, 870, 0.085, 0.43],
        [0, 2470, 1800, 0.048, 0.12],
        [0.005, 510, 355, 0.067, 0.24],
      ],
      navigation: [
        [0, 390, 640, 0.165, 0.32],
        [0.035, 780, 955, 0.135, 0.16],
      ],
      open: [
        [0, 292, 440, 0.21, 0.3],
        [0.035, 580, 880, 0.22, 0.22],
        [0.07, 880, 1174, 0.16, 0.08],
      ],
      close: [
        [0, 660, 370, 0.16, 0.29],
        [0.01, 440, 247, 0.14, 0.22],
      ],
      notification: [
        [0, 988, 988, 0.165, 0.35],
        [0.01, 1480, 1480, 0.13, 0.12],
      ],
      success: [
        [0, 659, 659, 0.29, 0.47],
        [0, 1318, 1318, 0.18, 0.09],
        [0.14, 988, 988, 0.42, 0.46],
        [0.14, 1976, 1976, 0.21, 0.09],
      ],
      download: [
        [0, 880, 880, 0.15, 0.34],
        [0.08, 1175, 1175, 0.22, 0.29],
      ],
      toggle: [
        [0, 510, 695, 0.09, 0.42],
        [0, 1240, 1410, 0.061, 0.15],
      ],
    };
    for (const [name, notes] of Object.entries(scores)) {
      const ctx = new OfflineAudioContext(
        1,
        Math.ceil(24000 * Math.max(...notes.map((n) => n[0] + n[3]))),
        24000,
      );
      for (const [at, start, end, duration, volume] of notes) {
        const osc = ctx.createOscillator(),
          g = ctx.createGain();
        osc.frequency.setValueAtTime(start, at);
        osc.frequency.exponentialRampToValueAtTime(end, at + duration);
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(volume, at + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
        osc.connect(g).connect(ctx.destination);
        osc.start(at);
        osc.stop(at + duration);
      }
      const audio = await ctx.startRendering();
      data[name] = Array.from(audio.getChannelData(0), (v) =>
        Math.round(v * 32767),
      );
    }
    return data;
  });
  fs.mkdirSync("public/sounds", { recursive: true });
  for (const [name, pcm] of Object.entries(clips)) {
    const bytes = Buffer.alloc(44 + 2 * pcm.length);
    bytes.write("RIFF");
    bytes.writeUInt32LE(bytes.length - 8, 4);
    bytes.write("WAVEfmt ", 8);
    bytes.writeUInt32LE(16, 16);
    bytes.writeUInt16LE(1, 20);
    bytes.writeUInt16LE(1, 22);
    bytes.writeUInt32LE(24000, 24);
    bytes.writeUInt32LE(48000, 28);
    bytes.writeUInt16LE(2, 32);
    bytes.writeUInt16LE(16, 34);
    bytes.write("data", 36);
    bytes.writeUInt32LE(bytes.length - 44, 40);
    pcm.forEach((v, i) => bytes.writeInt16LE(v, 44 + i * 2));
    fs.writeFileSync("public/sounds/" + name + ".wav", bytes);
  }
} finally {
  await b.close();
}
