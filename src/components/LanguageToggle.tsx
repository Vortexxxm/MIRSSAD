import { Languages } from "lucide-react";
import type { Language } from "../types";

export function LanguageToggle({
  lang,
  onChange,
  compact = false,
  className = "",
}: {
  lang: Language;
  onChange: (lang: Language) => void;
  compact?: boolean;
  className?: string;
}) {
  const next = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      className={`language-toggle ${compact ? "language-toggle--compact" : ""} ${className}`}
      onClick={() => onChange(next)}
      aria-label={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
      title={lang === "ar" ? "Switch to English" : "التبديل إلى العربية"}
    >
      <Languages size={16} strokeWidth={1.8} />
      <span className="language-toggle__label">
        {compact ? (lang === "ar" ? "EN" : "ع") : lang === "ar" ? "English" : "العربية"}
      </span>
    </button>
  );
}
