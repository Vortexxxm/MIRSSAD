import { useMemo, useState } from "react";
import type { CSSProperties } from "react";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Plus,
  Search,
  SearchX,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import type { Language, Member, Transaction, TransactionType } from "../types";
import { Avatar } from "./Avatar";
import { MonthNavigator } from "./MonthNavigator";
import { TransactionRow } from "./TransactionRow";
import { tr } from "../copy";
import {
  dateHeaderLabel,
  dateKey,
  formatAmount,
  getMonthTransactions,
  longTodayLabel,
  monthLabel,
  sortTransactions,
  sumByType,
} from "../format";

type TypeFilter = "all" | TransactionType;

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim();
}

export function TransactionsPage({
  lang,
  member,
  members,
  month,
  transactions,
  newTransactionId,
  onMonthChange,
  onAdd,
}: {
  lang: Language;
  member: Member;
  members: Member[];
  month: Date;
  transactions: Transaction[];
  newTransactionId: string | null;
  onMonthChange: (month: Date) => void;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const memberById = useMemo(() => new Map(members.map((item) => [item.id, item])), [members]);
  const monthly = useMemo(() => sortTransactions(getMonthTransactions(transactions, month)), [transactions, month]);
  const filtered = useMemo(() => {
    const normalizedQuery = normalize(query);
    return monthly.filter((transaction) => {
      if (memberFilter !== "all" && transaction.memberId !== memberFilter) return false;
      if (typeFilter !== "all" && transaction.type !== typeFilter) return false;
      if (!normalizedQuery) return true;
      const haystack = normalize(`${transaction.noteAr} ${transaction.noteEn}`);
      return haystack.includes(normalizedQuery);
    });
  }, [monthly, memberFilter, typeFilter, query]);

  const groups = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    for (const transaction of filtered) {
      const existing = map.get(transaction.date);
      if (existing) existing.push(transaction);
      else map.set(transaction.date, [transaction]);
    }
    return [...map.entries()];
  }, [filtered]);

  const today = dateKey(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = dateKey(yesterdayDate);
  const hasFilters = query.trim() !== "" || memberFilter !== "all" || typeFilter !== "all";
  const countLabel =
    filtered.length === 0
      ? tr("txCountZero", lang)
      : filtered.length === 1
        ? tr("txCountOne", lang)
        : tr("txCountMany", lang).replace("{{count}}", String(filtered.length));
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  function clearFilters() {
    setQuery("");
    setMemberFilter("all");
    setTypeFilter("all");
  }

  return (
    <div className="page transactions-page">
      <header className="page-head page-head--transactions">
        <div className="page-head__copy">
          <div className="page-head__eyebrow">
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {tr("txKicker", lang)}
            </span>
            <span className="page-date">
              <CalendarDays size={13} strokeWidth={1.8} />
              {longTodayLabel(lang)}
            </span>
          </div>
          <h1 className="page-title page-title--small">{tr("txTitle", lang)}</h1>
          <p className="page-subtitle">{tr("txSubtitle", lang)}</p>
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

      <section className="panel filter-panel reveal-card" style={{ "--delay": "80ms" } as CSSProperties}>
        <div className="filter-panel__top">
          <div className="search-box">
            <Search size={18} strokeWidth={1.8} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={tr("txSearch", lang)}
              aria-label={tr("txSearch", lang)}
              spellCheck={false}
            />
            {query ? (
              <button
                type="button"
                className="search-box__clear"
                onClick={() => setQuery("")}
                aria-label={lang === "ar" ? "مسح البحث" : "Clear search"}
              >
                <X size={14} />
              </button>
            ) : (
              <span className="search-box__hint">{lang === "ar" ? "بحث فوري" : "Instant"}</span>
            )}
          </div>

          <div className="type-filter" role="group" aria-label={tr("modalType", lang)}>
            <button
              type="button"
              className={typeFilter === "all" ? "is-active" : ""}
              onClick={() => setTypeFilter("all")}
            >
              {tr("txAll", lang)}
            </button>
            <button
              type="button"
              className={typeFilter === "expense" ? "is-active" : ""}
              onClick={() => setTypeFilter("expense")}
            >
              <ArrowUpRight size={14} strokeWidth={2} />
              {tr("txExpenseFilter", lang)}
            </button>
            <button
              type="button"
              className={typeFilter === "income" ? "is-active" : ""}
              onClick={() => setTypeFilter("income")}
            >
              <ArrowDownLeft size={14} strokeWidth={2} />
              {tr("txIncomeFilter", lang)}
            </button>
          </div>
        </div>

        <div className="filter-panel__bottom">
          <div className="filter-panel__label">
            <SlidersHorizontal size={14} strokeWidth={1.8} />
            {tr("txFilters", lang)}
          </div>
          <div className="member-filters" role="group" aria-label={tr("modalMember", lang)}>
            <button
              type="button"
              className={`member-filter member-filter--all ${memberFilter === "all" ? "is-active" : ""}`}
              onClick={() => setMemberFilter("all")}
            >
              <span className="member-filter__icon">
                <UsersRound size={15} strokeWidth={1.8} />
              </span>
              {tr("txAllMembers", lang)}
            </button>
            {members.map((familyMember) => (
              <button
                type="button"
                key={familyMember.id}
                className={`member-filter ${memberFilter === familyMember.id ? "is-active" : ""}`}
                onClick={() => setMemberFilter(familyMember.id)}
              >
                <Avatar member={familyMember} size="xs" />
                {lang === "ar" ? familyMember.nameAr : familyMember.nameEn}
              </button>
            ))}
          </div>
          {hasFilters ? (
            <button type="button" className="filter-panel__clear" onClick={clearFilters}>
              <X size={13} />
              {tr("txClear", lang)}
            </button>
          ) : null}
        </div>
      </section>

      <div className="ledger-heading">
        <div>
          <span className="eyebrow">
            <span className="eyebrow__line" />
            {lang === "ar" ? "سجل الشهر" : "Monthly ledger"}
          </span>
          <span className="ledger-heading__count">{countLabel}</span>
        </div>
        <span className="ledger-heading__month">{monthLabel(month, lang)}</span>
      </div>

      {groups.length > 0 ? (
        <div className="ledger">
          {groups.map(([date, items], groupIndex) => {
            const net = sumByType(items).balance;
            return (
              <section
                className="ledger-group reveal-card"
                key={date}
                style={{ "--delay": `${Math.min(groupIndex * 45, 220)}ms` } as CSSProperties}
              >
                <header className="ledger-group__head">
                  <span className="ledger-group__line" />
                  <h3>{dateHeaderLabel(date, lang, today, yesterday)}</h3>
                  <span className="ledger-group__line" />
                  <span className={`ledger-group__net ${net >= 0 ? "is-positive" : "is-negative"}`} dir="ltr">
                    {net >= 0 ? "+" : "-"} {formatAmount(net)} <small>{lang === "ar" ? "درهم" : "DH"}</small>
                  </span>
                </header>
                <ul className="transaction-list ledger-group__list">
                  {items.map((transaction) => (
                    <TransactionRow
                      key={transaction.id}
                      transaction={transaction}
                      member={memberById.get(transaction.memberId)}
                      lang={lang}
                      isNew={transaction.id === newTransactionId}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      ) : monthly.length === 0 ? (
        <section className="panel empty-ledger">
          <span className="empty-ledger__icon">
            <CalendarDays size={28} strokeWidth={1.5} />
          </span>
          <span className="eyebrow">
            <span className="eyebrow__line" />
            {hasFilters ? tr("txSearchResults", lang) : tr("txThisMonth", lang)}
          </span>
          <h2>{tr("txNoActivityTitle", lang)}</h2>
          <p>{tr("txNoActivityBody", lang)}</p>
          <button type="button" className="button button--primary" onClick={onAdd}>
            <Plus size={16} />
            {tr("txEmptyAdd", lang)}
          </button>
        </section>
      ) : (
        <section className="panel empty-ledger">
          <span className="empty-ledger__icon">
            <SearchX size={28} strokeWidth={1.5} />
          </span>
          <span className="eyebrow">
            <span className="eyebrow__line" />
            {tr("txSearchResults", lang)}
          </span>
          <h2>{tr("txEmptyTitle", lang)}</h2>
          <p>{tr("txEmptyBody", lang)}</p>
          <button type="button" className="button button--soft" onClick={clearFilters}>
            <X size={16} />
            {tr("txClear", lang)}
          </button>
        </section>
      )}

      {groups.length > 0 ? (
        <div className="ledger-footer">
          <span>{member ? (lang === "ar" ? `${member.nameAr} — ${tr("navSignedIn", lang)}` : `${member.nameEn} — ${tr("navSignedIn", lang)}`) : ""}</span>
          <button type="button" className="text-link" onClick={onAdd}>
            {tr("navAdd", lang)}
            <Arrow size={15} />
          </button>
        </div>
      ) : null}

      <footer className="page-footer">
        <span>{tr("authFooter", lang)}</span>
        <span className="page-footer__mark">
          M <i /> {new Date().getFullYear()}
        </span>
      </footer>
    </div>
  );
}
