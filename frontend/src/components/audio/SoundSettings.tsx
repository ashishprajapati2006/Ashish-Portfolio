import { useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  loadSound,
  playSound,
  unlockSound,
  updateSound,
  type Preferences,
} from "../../lib/soundManager";
export default function SoundSettings() {
  const [value, set] = useState(loadSound);
  function change(patch: Partial<Preferences>, preview = true) {
    const next = { ...value, ...patch };
    set(next);
    updateSound(next);
    unlockSound();
    if (preview) void playSound("toggle");
  }
  return (
    <div data-audio-settings className="audioSettings">
      <button
        type="button"
        aria-pressed={value.enabled}
        onClick={() => change({ enabled: !value.enabled })}
      >
        {value.enabled ? <Volume2 key="on" /> : <VolumeX key="off" />} Sound{" "}
        {value.enabled ? "on" : "off"}
      </button>
      <label>
        Volume{" "}
        <input
          aria-label="Sound volume"
          type="range"
          min="0"
          max="100"
          value={value.volume}
          disabled={!value.enabled}
          onChange={(e) => change({ volume: +e.target.value }, false)}
          onPointerUp={() => void playSound("toggle")}
        />{" "}
        {value.volume}%
      </label>
      {(["interface", "chat", "confirmations"] as const).map((group) => (
        <label key={group}>
          <input
            type="checkbox"
            disabled={!value.enabled}
            checked={value[group]}
            onChange={() => change({ [group]: !value[group] })}
          />
          {group === "interface"
            ? "Buttons & navigation"
            : group === "chat"
              ? "Chat sounds"
              : "Downloads & success"}
        </label>
      ))}
    </div>
  );
}
