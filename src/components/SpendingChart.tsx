import { useId, useMemo, useState } from "react";
import type { PointerEvent as ReactPointerEvent, CSSProperties } from "react";
import { Activity } from "lucide-react";
import type { Language, Transaction } from "../types";
import { monthNames, tr } from "../copy";
import {
  formatAmount,
  getDaysInMonth,
  getMonthTransactions,
  isSameMonth,
  monthLabel,
  parseDateKey,
} from "../format";

interface Point {
  day: number;
  amount: number;
  x: number;
  y: number;
}

const WIDTH = 760;
const HEIGHT = 274;
const TOP = 20;
const BOTTOM = 18;
const BASELINE = HEIGHT - BOTTOM;
const PLOT_HEIGHT = BASELINE - TOP;

function niceMax(value: number): number {
  if (value <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  const nice = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
}

function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] || points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] || p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return path;
}

function getSeries(transactions: Transaction[], month: Date): { points: Point[]; total: number; peak: Point | null } {
  const days = getDaysInMonth(month);
  const totals = Array.from({ length: days }, () => 0);
  getMonthTransactions(transactions, month).forEach((transaction) => {
    if (transaction.type !== "expense") return;
    const day = parseDateKey(transaction.date).getDate();
    if (day >= 1 && day <= days) totals[day - 1] += transaction.amount;
  });
  const max = niceMax(Math.max(...totals, 0));
  const step = days > 1 ? WIDTH / (days - 1) : WIDTH;
  const points = totals.map((amount, index) => ({
    day: index + 1,
    amount,
    x: index * step,
    y: TOP + (1 - amount / max) * PLOT_HEIGHT,
  }));
  const total = totals.reduce((sum, amount) => sum + amount, 0);
  const peak = points.reduce<Point | null>((best, point) => (!best || point.amount > best.amount ? point : best), null);
  return { points, total, peak: peak && peak.amount > 0 ? peak : null };
}

export function SpendingChart({
  month,
  transactions,
  lang,
}: {
  month: Date;
  transactions: Transaction[];
  lang: Language;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const gradientId = useId().replace(/:/g, "");
  const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const { points, total, peak } = useMemo(() => getSeries(transactions, month), [transactions, month]);
  const days = getDaysInMonth(month);
  const now = new Date();
  const elapsedDays = isSameMonth(month, now) ? now.getDate() : days;
  const average = total > 0 ? total / Math.max(elapsedDays, 1) : 0;
  const linePath = smoothPath(points);
  const areaPath = linePath
    ? `M 0 ${BASELINE} L ${points[0].x} ${points[0].y}${linePath.replace(/^M [^C]+/, "")} L ${WIDTH} ${BASELINE} Z`
    : "";
  const labelIndexes = Array.from(new Set([0, Math.round((days - 1) * 0.25), Math.round((days - 1) * 0.5), Math.round((days - 1) * 0.75), days - 1]));
  const hoveredPoint = hovered !== null ? points[hovered] : null;
  const todayIndex = isSameMonth(month, now) ? Math.min(now.getDate(), days) - 1 : -1;
  const peakDay = peak ? parseDateKey(`${monthKey(month)}-${String(peak.day).padStart(2, "0")}`) : null;

  function handlePointer(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const position = (event.clientX - rect.left) / rect.width;
    const index = Math.round(Math.max(0, Math.min(1, position)) * (days - 1));
    setHovered(index);
  }

  const monthShort = monthNames[lang][month.getMonth()];

  return (
    <article className="panel chart-card reveal-card" style={{ "--delay": "230ms" } as CSSProperties}>
      <header className="panel-heading chart-card__heading">
        <div>
          <span className="eyebrow">
            <span className="eyebrow__line" />
            {tr("chartEyebrow", lang)}
          </span>
          <h2>{tr("chartTitle", lang)}</h2>
          <p>{tr("chartSubtitle", lang)}</p>
        </div>
        <div className="chart-legend" aria-hidden="true">
          <span>
            <i className="legend-dot legend-dot--clay" />
            {tr("chartExpenses", lang)}
          </span>
          <span>
            <i className="legend-line" />
            {tr("chartAverage", lang)}
          </span>
        </div>
      </header>

      <div className="chart-overview">
        <div className="chart-stat">
          <span>{tr("chartAverage", lang)}</span>
          <strong>
            {formatAmount(average)}
            <small>{lang === "ar" ? "درهم" : "DH"}</small>
          </strong>
          <span className="chart-stat__hint">{lang === "ar" ? "لكل يوم" : "per day"}</span>
        </div>
        <div className="chart-stat">
          <span>{tr("chartPeak", lang)}</span>
          <strong>
            {peak ? formatAmount(peak.amount) : "0"}
            <small>{lang === "ar" ? "درهم" : "DH"}</small>
          </strong>
          <span className="chart-stat__hint">
            {peak && peakDay
              ? lang === "ar"
                ? `${peak.day} ${monthShort}`
                : `${monthShort} ${peak.day}`
              : "—"}
          </span>
        </div>
        <div className="chart-stat chart-stat--entries">
          <span>{tr("chartTransactions", lang)}</span>
          <strong>
            {getMonthTransactions(transactions, month).length}
            <small>{lang === "ar" ? "خلال الشهر" : "this month"}</small>
          </strong>
          <span className="chart-stat__hint">{monthLabel(month, lang)}</span>
        </div>
      </div>

      {total === 0 ? (
        <div className="chart-empty">
          <span className="chart-empty__icon">
            <Activity size={24} strokeWidth={1.6} />
          </span>
          <div>
            <strong>{tr("chartEmpty", lang)}</strong>
            <p>{lang === "ar" ? "ستظهر هنا حركة الإنفاق اليومية." : "Daily spending will appear here."}</p>
          </div>
          <span className="chart-empty__line" aria-hidden="true" />
        </div>
      ) : (
        <div
          className="chart-frame"
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={() => setHovered(null)}
          onPointerCancel={() => setHovered(null)}
          role="img"
          aria-label={`${tr("chartTitle", lang)} — ${monthLabel(month, lang)}`}
        >
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C17A5C" stopOpacity=".3" />
                <stop offset="60%" stopColor="#C17A5C" stopOpacity=".1" />
                <stop offset="100%" stopColor="#C17A5C" stopOpacity="0" />
              </linearGradient>
              <filter id={`${gradientId}-glow`} x="-20%" y="-30%" width="140%" height="160%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {[0, 1, 2, 3].map((line) => {
              const y = TOP + (PLOT_HEIGHT * line) / 3;
              return (
                <line
                  key={line}
                  x1="0"
                  x2={WIDTH}
                  y1={y}
                  y2={y}
                  className="chart-gridline"
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}

            {average > 0 ? (
              <line
                x1="0"
                x2={WIDTH}
                y1={TOP + (1 - average / niceMax(Math.max(...points.map((point) => point.amount), 0))) * PLOT_HEIGHT}
                y2={TOP + (1 - average / niceMax(Math.max(...points.map((point) => point.amount), 0))) * PLOT_HEIGHT}
                className="chart-average-line"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}

            <path d={areaPath} fill={`url(#${gradientId})`} className="chart-area" />
            <path
              d={linePath}
              fill="none"
              className="chart-line"
              pathLength="1"
              vectorEffect="non-scaling-stroke"
              filter={`url(#${gradientId}-glow)`}
            />

            {peak ? (
              <line
                x1={peak.x}
                x2={peak.x}
                y1={peak.y}
                y2={BASELINE}
                className="chart-peak-line"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}

            {hoveredPoint ? (
              <line
                x1={hoveredPoint.x}
                x2={hoveredPoint.x}
                y1={TOP}
                y2={BASELINE}
                className="chart-hover-line"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>

          {hoveredPoint ? (
            <>
              <span
                className={`chart-point ${hoveredPoint.amount === 0 ? "is-empty" : ""}`}
                style={{
                  left: `${Math.max(2.5, Math.min(97.5, (hoveredPoint.x / WIDTH) * 100))}%`,
                  top: `${(hoveredPoint.y / HEIGHT) * 100}%`,
                }}
              />
              <div
                className="chart-tooltip"
                style={{
                  left: `${Math.max(12, Math.min(88, (hoveredPoint.x / WIDTH) * 100))}%`,
                  top: `${Math.max(22, (hoveredPoint.y / HEIGHT) * 100 - 10)}%`,
                }}
              >
                <span>
                  {lang === "ar" ? `${hoveredPoint.day} ${monthShort}` : `${monthShort} ${hoveredPoint.day}`}
                </span>
                <strong>
                  {formatAmount(hoveredPoint.amount)} <small>{lang === "ar" ? "درهم" : "DH"}</small>
                </strong>
              </div>
            </>
          ) : null}

          {peak && !hoveredPoint ? (
            <span
              className="chart-peak-label"
              style={{
                left: `${Math.max(8, Math.min(92, (peak.x / WIDTH) * 100))}%`,
                top: `${Math.max(0, (peak.y / HEIGHT) * 100 - 14)}%`,
              }}
              aria-hidden="true"
            >
              <i />
              {lang === "ar" ? "أعلى يوم" : "Peak"}
            </span>
          ) : null}

          <div className="chart-xaxis" aria-hidden="true">
            {labelIndexes.map((index) => {
              const point = points[index];
              if (!point) return null;
              return (
                <span
                  key={index}
                  className={index === todayIndex ? "is-today" : ""}
                  style={{ left: `${(index / Math.max(days - 1, 1)) * 100}%` }}
                >
                  {point.day}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <footer className="chart-card__footer">
        <span>
          <span className="tiny-dot" />
          {lang === "ar" ? "يتم تحديث السجل مباشرة بين أفراد العائلة" : "Live across every family member"}
        </span>
        <span className="chart-card__footer-month">{monthLabel(month, lang)}</span>
      </footer>
    </article>
  );
}
