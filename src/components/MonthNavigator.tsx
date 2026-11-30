import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { Language } from "../types";
import { copy, tr } from "../copy";
import { addMonths, isSameMonth, monthLabel } from "../format";

export function MonthNavigator({
  month,
  onChange,
  lang,
  showToday = true,
}: {
  month: Date;
  onChange: (month: Date) => void;
  lang: Language;
  showToday?: boolean;
}) {
  const now = new Date();
  const current = isSameMonth(month, now);
  const atFuture = month.getFullYear() > now.getFullYear() ||
    (month.getFullYear() === now.getFullYear() && month.getMonth() >= now.getMonth());
  const PrevIcon = lang === "ar" ? ChevronRight : ChevronLeft;
  const NextIcon = lang === "ar" ? ChevronLeft : ChevronRight;

  return (
    <div className="month-nav">
      <button
        type="button"
        className="month-nav__arrow"
        onClick={() => onChange(addMonths(month, -1))}
        aria-label={tr("monthPrevious", lang)}
      >
        <PrevIcon size={17} strokeWidth={2} />
      </button>
      <div className="month-nav__label" aria-live="polite">
        <span className="month-nav__month">{monthLabel(month, lang)}</span>
        <span className="month-nav__sub">{lang === "ar" ? copy.monthLabel.en : copy.monthLabel.ar}</span>
      </div>
      <button
        type="button"
        className="month-nav__arrow"
        onClick={() => onChange(addMonths(month, 1))}
        aria-label={tr("monthNext", lang)}
        disabled={atFuture}
      >
        <NextIcon size={17} strokeWidth={2} />
      </button>
      {showToday && !current ? (
        <button
          type="button"
          className="month-nav__today"
          onClick={() => onChange(new Date(now.getFullYear(), now.getMonth(), 1, 12))}
        >
          <RotateCcw size={12} />
          <span>{tr("monthToday", lang)}</span>
        </button>
      ) : null}
      <span className="sr-only">{tr("monthLabel", lang)}</span>
    </div>
  );
}
