import { ArrowLeft, ArrowRight, CalendarDays, Home, Plus, ReceiptText } from "lucide-react";
import type { CSSProperties } from "react";
import type { FundSummary, Language, Member, Transaction, View } from "../types";
import { MonthNavigator } from "./MonthNavigator";
import { MetricCards } from "./MetricCards";
import { SpendingChart } from "./SpendingChart";
import { FamilySnapshot } from "./FamilySnapshot";
import { TransactionRow } from "./TransactionRow";
import { tr } from "../copy";
import { formatAmount, getMonthTransactions, greetingFor, longTodayLabel, sortTransactions } from "../format";

export function OverviewPage({
  member,
  members,
  lang,
  month,
  transactions,
  newTransactionId,
  fund,
  onMonthChange,
  onAdd,
  onViewChange,
}: {
  member: Member;
  members: Member[];
  lang: Language;
  month: Date;
  transactions: Transaction[];
  newTransactionId: string | null;
  fund: FundSummary;
  onMonthChange: (month: Date) => void;
  onAdd: () => void;
  onViewChange: (view: View) => void;
}) {
  const monthly = sortTransactions(getMonthTransactions(transactions, month));
  const recent = monthly.slice(0, 5);
  const memberById = new Map(members.map((item) => [item.id, item]));
  const greeting = greetingFor() === "morning" ? "greetingMorning" : "greetingAfternoon";
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  return (
    <div className="page overview-page">
      <header className="page-head">
        <div className="page-head__copy">
          <div className="page-head__eyebrow">
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {tr("dashKicker", lang)}
            </span>
            <span className="page-date">
              <CalendarDays size={13} strokeWidth={1.8} />
              {longTodayLabel(lang)}
            </span>
          </div>
          <h1 className="page-title">
            {tr(greeting, lang)}
            <span className="page-title__sep">{lang === "ar" ? "،" : ","}</span>{" "}
            <span className="page-title__name">{lang === "ar" ? member.nameAr : member.nameEn}</span>
            <span className="page-title__dot">.</span>
          </h1>
          <p className="page-subtitle">{tr("dashSubtitle", lang)}</p>
        </div>

        <div className="page-head__actions">
          <MonthNavigator month={month} onChange={onMonthChange} lang={lang} />
          <button type="button" className="button button--primary button--add" onClick={onAdd}>
            <span className="button__icon">
              <Plus size={17} strokeWidth={2.1} />
            </span>
            {tr("dashAdd", lang)}
          </button>
        </div>
      </header>

      <MetricCards month={month} transactions={transactions} lang={lang} />

      <button
        type="button"
        className="fund-strip reveal-card"
        style={{ "--delay": "80ms" } as CSSProperties}
        onClick={() => onViewChange("fund")}
      >
        <span className="fund-strip__icon"><Home size={19} strokeWidth={1.8} /></span>
        <span className="fund-strip__copy">
          <strong>{tr("fundOverviewTitle", lang)}</strong>
          <span>{tr("fundOverviewSub", lang)}</span>
        </span>
        <span className="fund-strip__progress">
          <span className="fund-strip__bar"><i style={{ width: `${Math.min(100, Math.max(0, fund.progress))}%` }} /></span>
          <span className="fund-strip__numbers" dir="ltr">
            {formatAmount(fund.collected)} / {formatAmount(fund.settings.goal)} {lang === "ar" ? "درهم" : "DH"}
          </span>
        </span>
        <span className="fund-strip__link">
          {tr("fundOverviewLink", lang)}
          <Arrow size={15} strokeWidth={1.8} />
        </span>
      </button>

      <div className="overview-main-grid">
        <SpendingChart month={month} transactions={transactions} lang={lang} />
        <FamilySnapshot
          members={members}
          month={month}
          transactions={transactions}
          lang={lang}
          onViewTransactions={() => onViewChange("transactions")}
        />
      </div>

      <section className="panel recent-card reveal-card" style={{ "--delay": "340ms" } as CSSProperties}>
        <header className="panel-heading recent-card__heading">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {lang === "ar" ? "السجل" : "The ledger"}
            </span>
            <h2>{tr("recentTitle", lang)}</h2>
            <p>{tr("recentSubtitle", lang)}</p>
          </div>
          <button type="button" className="text-link" onClick={() => onViewChange("transactions")}>
            {tr("recentViewAll", lang)}
            <Arrow size={15} strokeWidth={1.8} />
          </button>
        </header>

        {recent.length > 0 ? (
          <ul className="transaction-list transaction-list--recent">
            {recent.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                member={memberById.get(transaction.memberId)}
                lang={lang}
                isNew={transaction.id === newTransactionId}
              />
            ))}
          </ul>
        ) : (
          <div className="empty-state empty-state--recent">
            <span className="empty-state__icon">
              <ReceiptText size={22} strokeWidth={1.6} />
            </span>
            <div>
              <strong>{tr("recentEmpty", lang)}</strong>
              <button type="button" className="text-link" onClick={onAdd}>
                {tr("txEmptyAdd", lang)}
                <Plus size={14} />
              </button>
            </div>
          </div>
        )}
      </section>

      <footer className="page-footer">
        <span>{tr("footerNote", lang)}</span>
        <span className="page-footer__mark">
          M <i /> {new Date().getFullYear()}
        </span>
      </footer>
    </div>
  );
}
