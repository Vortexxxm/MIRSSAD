import { useId } from "react";

export function LogoMark({
  size = 46,
  inverted = false,
  className = "",
}: {
  size?: number;
  inverted?: boolean;
  className?: string;
}) {
  const gradientId = useId().replace(/:/g, "");
  return (
    <span
      className={`logo-mark ${inverted ? "logo-mark--inverted" : ""} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size} fill="none">
        <rect width="64" height="64" rx="19" fill={inverted ? "rgba(255,255,255,.1)" : `url(#${gradientId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="18.25"
          stroke={inverted ? "rgba(240,229,207,.2)" : "rgba(255,255,255,.35)"}
          strokeWidth="1.5"
        />
        <path
          d="M15.5 44.5V23.3c0-1.4 1.7-2.1 2.6-1L32 39.4l13.9-17.1c.9-1.1 2.6-.4 2.6 1v21.2"
          stroke={inverted ? "#F3E8D3" : "#F6EEDF"}
          strokeWidth="3.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48.2" cy="18.2" r="3.6" fill={inverted ? "#D9A37D" : "#DCA077"} />
        <defs>
          <linearGradient id={gradientId} x1="8" y1="4" x2="57" y2="62" gradientUnits="userSpaceOnUse">
            <stop stopColor="#255749" />
            <stop offset="1" stopColor="#12342C" />
          </linearGradient>
        </defs>
      </svg>
    </span>
  );
}

export function BrandLockup({ lang = "ar", inverted = false }: { lang?: "ar" | "en"; inverted?: boolean }) {
  return (
    <div className={`brand-lockup ${inverted ? "brand-lockup--inverted" : ""}`}>
      <LogoMark size={46} inverted={inverted} />
      <div className="brand-lockup__copy">
        <span className="brand-lockup__name">{lang === "ar" ? "ميزانية عائلة مرصاد" : "Mirssad Family Budget"}</span>
        <span className="brand-lockup__sub">{lang === "ar" ? "MIRSSAD FAMILY BUDGET" : "ميزانية عائلة مرصاد"}</span>
      </div>
    </div>
  );
}
