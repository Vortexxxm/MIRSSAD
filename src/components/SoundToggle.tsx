import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import type { Language } from "../types";
import { tr } from "../copy";
import { isSoundEnabled, playSound, setSoundEnabled, subscribeSound } from "../lib/sound";

export function SoundToggle({
  lang,
  compact = false,
  className = "",
}: {
  lang: Language;
  compact?: boolean;
  className?: string;
}) {
  const [on, setOn] = useState(isSoundEnabled);

  useEffect(() => subscribeSound(setOn), []);

  const label = on ? tr("soundOn", lang) : tr("soundOff", lang);
  const Icon = on ? Volume2 : VolumeX;

  function toggle() {
    if (on) {
      playSound("close");
      setSoundEnabled(false);
    } else {
      setSoundEnabled(true);
      playSound("success");
    }
  }

  return (
    <button
      type="button"
      data-sound="off"
      className={`sound-toggle ${compact ? "sound-toggle--compact" : ""} ${on ? "is-on" : ""} ${className}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={`${tr("soundToggle", lang)} · ${label}`}
      title={label}
    >
      <Icon size={compact ? 15 : 16} strokeWidth={1.8} />
      <span>{label}</span>
      <i className="sound-toggle__switch" aria-hidden="true" />
    </button>
  );
}
