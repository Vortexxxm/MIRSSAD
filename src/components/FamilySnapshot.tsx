import { ArrowLeft, ArrowRight, UsersRound } from "lucide-react";
import type { Language, Member, Transaction } from "../types";
import type { CSSProperties } from "react";
import { Avatar } from "./Avatar";
import { tr } from "../copy";
import { addMonths, formatAmount, getMonthTransactions, sumByType } from "../format";

export function FamilySnapshot({
  members,
  month,
  transactions,
  lang,
  onViewTransactions,
}: {
  members: Member[];
  month: Date;
  transactions: Transaction[];
  lang: Language;
  onViewTransactions: () => void;
}) {
  const monthly = getMonthTransactions(transactions, month);
  const total = sumByType(monthly).expense;
  const previousTotal = sumByType(getMonthTransactions(transactions, addMonths(month, -1))).expense;
  const rows = members
    .map((member) => {
      const entries = monthly.filter(
        (transaction) => transaction.memberId === member.id && transaction.type === "expense",
      );
      const amount = entries.reduce((sum, transaction) => sum + transaction.amount, 0);
      return { member, amount, entries: entries.length };
    })
    .sort((a, b) => b.amount - a.amount || b.entries - a.entries);
  const topAmount = Math.max(...rows.map((row) => row.amount), 0);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;
  const diff = total - previousTotal;

  return (
    <article className="panel family-card reveal-card" style={{ "--delay": "290ms" } as CSSProperties}>
      <header className="panel-heading family-card__heading">
        <div>
          <span className="eyebrow">
            <span className="eyebrow__line" />
            {lang === "ar" ? "العائلة" : "The family"}
          </span>
          <h2>{tr("familyTitle", lang)}</h2>
          <p>{tr("familySubtitle", lang)}</p>
        </div>
        <span className="panel-icon">
          <UsersRound size={19} strokeWidth={1.7} />
        </span>
      </header>

      <div className="family-total">
        <div>
          <span>{lang === "ar" ? "إجمالي المصاريف" : "Total spending"}</span>
          <strong>
            {formatAmount(total)} <small>{lang === "ar" ? "درهم" : "DH"}</small>
          </strong>
        </div>
        <span className={`family-delta ${diff <= 0 ? "is-good" : "is-warm"}`}>
          {previousTotal > 0
            ? `${diff > 0 ? "+" : ""}${formatAmount(diff)} ${lang === "ar" ? "عن الشهر الماضي" : "vs. last month"}`
            : tr("summaryFirstMonth", lang)}
        </span>
      </div>

      <div className="family-list">
        {rows.map((row, index) => {
          const share = total > 0 ? Math.round((row.amount / total) * 100) : 0;
          return (
            <div className="family-row" key={row.member.id}>
              <span className="family-row__rank">{String(index + 1).padStart(2, "0")}</span>
              <Avatar member={row.member} size="sm" />
              <div className="family-row__body">
                <div className="family-row__top">
                  <span className="family-row__name">
                    {lang === "ar" ? row.member.nameAr : row.member.nameEn}
                  </span>
                  <span className="family-row__amount">
                    {formatAmount(row.amount)}
                    <small>{lang === "ar" ? "درهم" : "DH"}</small>
                  </span>
                </div>
                <div className="family-row__bar">
                  <span style={{ width: `${topAmount > 0 ? (row.amount / topAmount) * 100 : 0}%` }} />
                </div>
                <div className="family-row__meta">
                  <span>{share}% {tr("familyShare", lang)}</span>
                  <span>
                    {row.entries} {tr("familyEntries", lang)}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button type="button" className="family-card__link" onClick={onViewTransactions}>
        {tr("familyView", lang)}
        <Arrow size={16} strokeWidth={1.8} />
      </button>
    </article>
  );
}
