import { ArrowDownLeft, ArrowUpRight, Minus, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import type { Language, Transaction } from "../types";
import type { CSSProperties } from "react";
import { AnimatedNumber } from "./AnimatedNumber";
import { tr } from "../copy";
import { addMonths, formatAmount, getMonthTransactions, monthLabel, pctChange, sumByType } from "../format";

function Trend({
  change,
  positiveIsGood,
  lang,
}: {
  change: number | null;
  positiveIsGood: boolean;
  lang: Language;
}) {
  if (change === null) {
    return (
      <span className="metric-trend metric-trend--muted">
        <Minus size={12} />
        {tr("summaryFirstMonth", lang)}
      </span>
    );
  }
  const increasing = change >= 0;
  const good = increasing === positiveIsGood;
  const Icon = increasing ? TrendingUp : TrendingDown;
  const pct = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(Math.abs(change));
  return (
    <span className={`metric-trend ${good ? "is-good" : "is-warn"}`}>
      <Icon size={13} strokeWidth={2} />
      <b>{pct}%</b>
      <span>
        {lang === "ar"
          ? `${increasing ? "أكثر" : "أقل"} من الشهر الماضي`
          : `${increasing ? "more" : "less"} than last month`}
      </span>
    </span>
  );
}

export function MetricCards({
  month,
  transactions,
  lang,
}: {
  month: Date;
  transactions: Transaction[];
  lang: Language;
}) {
  const currentTransactions = getMonthTransactions(transactions, month);
  const previousTransactions = getMonthTransactions(transactions, addMonths(month, -1));
  const current = sumByType(currentTransactions);
  const previous = sumByType(previousTransactions);
  const incomeChange = pctChange(current.income, previous.income);
  const expenseChange = pctChange(current.expense, previous.expense);
  const savings = current.income > 0 ? Math.max(0, (current.balance / current.income) * 100) : 0;
  const gaugeLength = 2 * Math.PI * 17;
  const positive = current.balance >= 0;

  return (
    <section className="metrics-grid" aria-label={lang === "ar" ? "ملخص الميزانية" : "Budget summary"}>
      <article className="balance-card reveal-card" style={{ "--delay": "40ms" } as CSSProperties}>
        <div className="balance-card__pattern" aria-hidden="true" />
        <div className="balance-card__orb" aria-hidden="true" />
        <div className="balance-card__top">
          <div className="metric-heading metric-heading--light">
            <span className="metric-heading__icon">
              <Wallet size={19} strokeWidth={1.7} />
            </span>
            <div>
              <span>{tr("summaryBalance", lang)}</span>
              <small>{lang === "ar" ? "CURRENT BALANCE" : "الرصيد الحالي"}</small>
            </div>
          </div>
          <span className={`balance-status ${positive ? "is-positive" : "is-negative"}`}>
            <i className="status-dot status-dot--small" />
            {tr(positive ? "summaryPositive" : "summaryNegative", lang)}
          </span>
        </div>

        <div className="balance-card__amount">
          <div className="balance-card__number" dir="ltr">
            <AnimatedNumber value={current.balance} format={(value) => formatAmount(value)} />
          </div>
          <span className="balance-card__currency">{tr("currency", lang)}</span>
        </div>

        <div className="balance-card__bottom">
          <div className="savings">
            <span className="savings__gauge" aria-hidden="true">
              <svg viewBox="0 0 44 44">
                <circle className="savings__track" cx="22" cy="22" r="17" />
                <circle
                  className="savings__fill"
                  cx="22"
                  cy="22"
                  r="17"
                  strokeDasharray={gaugeLength}
                  strokeDashoffset={gaugeLength - (gaugeLength * Math.min(savings, 100)) / 100}
                />
              </svg>
              <span>{Math.round(savings)}%</span>
            </span>
            <span className="savings__copy">
              <strong>{tr("summarySavings", lang)}</strong>
              <small>{tr("summaryOfIncome", lang)}</small>
            </span>
          </div>
          <div className="balance-card__meta">
            <span>{tr("summaryBalanceNote", lang)}</span>
            <strong>{monthLabel(month, lang)}</strong>
          </div>
        </div>
      </article>

      <article
        className="metric-card metric-card--income reveal-card"
        style={{ "--delay": "110ms" } as CSSProperties}
      >
        <div className="metric-card__top">
          <div className="metric-heading">
            <span className="metric-heading__icon">
              <ArrowDownLeft size={19} strokeWidth={1.8} />
            </span>
            <div>
              <span>{tr("summaryIncome", lang)}</span>
              <small>{lang === "ar" ? "INCOME" : "المداخيل"}</small>
            </div>
          </div>
          <span className="metric-card__index">01</span>
        </div>

        <div className="metric-card__amount">
          <AnimatedNumber value={current.income} format={(value) => formatAmount(value)} />
          <span>{tr("currency", lang)}</span>
        </div>

        <div className="metric-card__footer">
          <Trend change={incomeChange} positiveIsGood lang={lang} />
          <span className="metric-card__period">{tr("summaryReceived", lang)}</span>
        </div>
        <span className="metric-card__accent" aria-hidden="true" />
      </article>

      <article
        className="metric-card metric-card--expense reveal-card"
        style={{ "--delay": "170ms" } as CSSProperties}
      >
        <div className="metric-card__top">
          <div className="metric-heading">
            <span className="metric-heading__icon">
              <ArrowUpRight size={19} strokeWidth={1.8} />
            </span>
            <div>
              <span>{tr("summaryExpenses", lang)}</span>
              <small>{lang === "ar" ? "EXPENSES" : "المصاريف"}</small>
            </div>
          </div>
          <span className="metric-card__index">02</span>
        </div>

        <div className="metric-card__amount">
          <AnimatedNumber value={current.expense} format={(value) => formatAmount(value)} />
          <span>{tr("currency", lang)}</span>
        </div>

        <div className="metric-card__footer">
          <Trend change={expenseChange} positiveIsGood={false} lang={lang} />
          <span className="metric-card__period">{tr("summarySpent", lang)}</span>
        </div>
        <span className="metric-card__accent" aria-hidden="true" />
      </article>
    </section>
  );
}
