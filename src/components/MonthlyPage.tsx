import type { CSSProperties } from "react";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, LockKeyhole, Plus, ReceiptText, Wallet } from "lucide-react";
import type { Language, Member, MonthlySummary } from "../types";
import { tr } from "../copy";
import { formatAmount, longTodayLabel, relativeDay } from "../format";
import { Avatar } from "./Avatar";
import { MonthNavigator } from "./MonthNavigator";

export function MonthlyPage({
  lang,
  member,
  members,
  month,
  pool,
  newFlowId,
  onMonthChange,
  onAdd,
}: {
  lang: Language;
  member: Member;
  members: Member[];
  month: Date;
  pool: MonthlySummary | null;
  newFlowId: string | null;
  onMonthChange: (month: Date) => void;
  onAdd: () => void;
}) {
  const isAdmin = member.id === "youness";
  const memberById = new Map(members.map((item) => [item.id, item]));
  const data = pool || { contributions: 0, income: 0, expenses: 0, withdrawals: 0, available: 0, flows: [] };
  const incoming = data.income + data.contributions;
  const contributions = data.flows.filter((flow) => flow.kind === "contribution");
  const withdrawals = data.flows.filter((flow) => flow.kind === "withdrawal");

  function labelFor(flow: { destination: string; note: string }): string {
    if (flow.note) return flow.note;
    return flow.destination === "fund"
      ? (lang === "ar" ? "مساهمة في صندوق المنزل" : "House fund contribution")
      : (lang === "ar" ? "مساهمة في مال الشهر" : "Monthly contribution");
  }

  return (
    <div className="page monthly-page">
      <header className="page-head">
        <div className="page-head__copy">
          <div className="page-head__eyebrow">
            <span className="eyebrow"><span className="eyebrow__line" />{tr("monthlyKicker", lang)}</span>
            <span className="page-date"><CalendarDays size={13} strokeWidth={1.8} />{longTodayLabel(lang)}</span>
          </div>
          <h1 className="page-title page-title--small">{tr("monthlyTitle", lang)}</h1>
          <p className="page-subtitle">{tr("monthlySubtitle", lang)}</p>
        </div>
        <div className="page-head__actions">
          <MonthNavigator month={month} onChange={onMonthChange} lang={lang} />
          {isAdmin ? (
            <button type="button" className="button button--primary button--add" onClick={onAdd}>
              <span className="button__icon"><Plus size={17} strokeWidth={2.1} /></span>
              {tr("monthlyAdd", lang)}
            </button>
          ) : null}
        </div>
      </header>

      {!isAdmin ? (
        <div className="monthly-notice reveal-card">
          <LockKeyhole size={16} />
          <span>{tr("monthlyAdminOnly", lang)}</span>
        </div>
      ) : null}

      <section className="monthly-metrics">
        <article className="monthly-metric monthly-metric--in reveal-card" style={{ "--delay": "40ms" } as CSSProperties}>
          <span className="monthly-metric__icon"><ArrowDownLeft size={19} strokeWidth={1.8} /></span>
          <div>
            <span>{tr("monthlyIn", lang)}</span>
            <strong dir="ltr">{formatAmount(incoming)} <small>{lang === "ar" ? "درهم" : "DH"}</small></strong>
            <p>{tr("monthlyIncome", lang)} {formatAmount(data.income)} · {tr("monthlyContributions", lang)} {formatAmount(data.contributions)}</p>
          </div>
        </article>
        <article className="monthly-metric monthly-metric--out reveal-card" style={{ "--delay": "90ms" } as CSSProperties}>
          <span className="monthly-metric__icon"><ArrowUpRight size={19} strokeWidth={1.8} /></span>
          <div>
            <span>{tr("monthlySpent", lang)}</span>
            <strong dir="ltr">{formatAmount(data.expenses)} <small>{lang === "ar" ? "درهم" : "DH"}</small></strong>
            <p>{tr("monthlyWithdrawn", lang)} {formatAmount(data.withdrawals)} {lang === "ar" ? "درهم" : "DH"}</p>
          </div>
        </article>
        <article className="monthly-metric monthly-metric--available reveal-card" style={{ "--delay": "140ms" } as CSSProperties}>
          <span className="monthly-metric__icon"><Wallet size={19} strokeWidth={1.8} /></span>
          <div>
            <span>{tr("monthlyAvailable", lang)}</span>
            <strong dir="ltr">{formatAmount(data.available)} <small>{lang === "ar" ? "درهم" : "DH"}</small></strong>
            <p>{tr("monthlyIncome", lang)} + {tr("monthlyContributions", lang)} − {tr("monthlySpent", lang)} − {tr("monthlyWithdrawn", lang)}</p>
          </div>
        </article>
      </section>

      <div className="monthly-grid">
        <section className="panel monthly-panel reveal-card" style={{ "--delay": "200ms" } as CSSProperties}>
          <header className="panel-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow__line" />{lang === "ar" ? "وارد" : "Incoming"}</span>
              <h2>{tr("monthlySenders", lang)}</h2>
              <p>{tr("monthlyContributions", lang)}</p>
            </div>
            <span className="panel-icon"><ArrowDownLeft size={19} strokeWidth={1.7} /></span>
          </header>
          {contributions.length > 0 ? (
            <ul className="flow-list">
              {contributions.map((flow) => {
                const person = memberById.get(flow.memberId);
                return (
                  <li className={`flow-row ${flow.id === newFlowId ? "is-new" : ""}`} key={flow.id}>
                    <Avatar member={person || member} size="sm" />
                    <div className="flow-row__main">
                      <strong>{labelFor(flow)}</strong>
                      <span className="transaction-meta">
                        {person ? (lang === "ar" ? person.nameAr : person.nameEn) : tr("navMember", lang)}
                        <span className="transaction-meta__dot">·</span>
                        <span className="transaction-date">{relativeDay(flow.date, lang)}</span>
                      </span>
                      <span className={`flow-tag ${flow.destination === "fund" ? "is-fund" : ""}`}>
                        {flow.destination === "fund" ? tr("monthlyDestinationFund", lang) : tr("monthlyDestinationMonthly", lang)}
                      </span>
                    </div>
                    <span className="flow-row__amount is-income" dir="ltr">+ {formatAmount(flow.amount)} <small>{lang === "ar" ? "درهم" : "DH"}</small></span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flow-empty"><ReceiptText size={22} /><span>{tr("monthlyNoContributions", lang)}</span></div>
          )}
        </section>

        <section className="panel monthly-panel reveal-card" style={{ "--delay": "260ms" } as CSSProperties}>
          <header className="panel-heading">
            <div>
              <span className="eyebrow"><span className="eyebrow__line" />{lang === "ar" ? "خارج" : "Outgoing"}</span>
              <h2>{tr("monthlyWithdrawals", lang)}</h2>
              <p>{tr("monthlyWithdrawn", lang)}</p>
            </div>
            <span className="panel-icon"><ArrowUpRight size={19} strokeWidth={1.7} /></span>
          </header>
          {withdrawals.length > 0 ? (
            <ul className="flow-list">
              {withdrawals.map((flow) => {
                const person = memberById.get(flow.memberId);
                return (
                  <li className={`flow-row ${flow.id === newFlowId ? "is-new" : ""}`} key={flow.id}>
                    <Avatar member={person || member} size="sm" />
                    <div className="flow-row__main">
                      <strong>{labelFor(flow)}</strong>
                      <span className="transaction-meta">
                        {person ? (lang === "ar" ? person.nameAr : person.nameEn) : tr("navMember", lang)}
                        <span className="transaction-meta__dot">·</span>
                        <span className="transaction-date">{relativeDay(flow.date, lang)}</span>
                      </span>
                    </div>
                    <span className="flow-row__amount is-expense" dir="ltr">− {formatAmount(flow.amount)} <small>{lang === "ar" ? "درهم" : "DH"}</small></span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flow-empty"><ReceiptText size={22} /><span>{tr("monthlyNoWithdrawals", lang)}</span></div>
          )}
        </section>
      </div>

      <footer className="page-footer">
        <span>{tr("footerNote", lang)}</span>
        <span className="page-footer__mark">M <i /> {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
