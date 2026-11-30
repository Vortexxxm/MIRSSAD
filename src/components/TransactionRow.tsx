import type { Language, Member, Transaction } from "../types";
import { Avatar } from "./Avatar";
import { CategoryIcon } from "./CategoryIcon";
import { tr } from "../copy";
import { formatAmount, noteFor, relativeDay } from "../format";

export function TransactionRow({
  transaction,
  member,
  lang,
  compact = false,
  isNew = false,
}: {
  transaction: Transaction;
  member: Member | undefined;
  lang: Language;
  compact?: boolean;
  isNew?: boolean;
}) {
  const income = transaction.type === "income";
  const label = noteFor(transaction, lang);

  return (
    <li className={`transaction-row ${compact ? "transaction-row--compact" : ""} ${isNew ? "is-new" : ""}`}>
      <span className={`transaction-icon ${income ? "is-income" : "is-expense"}`} aria-hidden="true">
        <CategoryIcon transaction={transaction} size={compact ? 17 : 18} />
      </span>

      <div className="transaction-main">
        <span className="transaction-note">{label}</span>
        <span className="transaction-meta">
          <span className="transaction-member">
            <Avatar member={member || { id: "unknown", nameAr: "عضو", nameEn: "Member", tone: "olive" }} size="xs" />
            {member ? (lang === "ar" ? member.nameAr : member.nameEn) : tr("navMember", lang)}
          </span>
          <span className="transaction-meta__dot" aria-hidden="true">
            ·
          </span>
          <span className="transaction-date">{relativeDay(transaction.date, lang)}</span>
        </span>
      </div>

      {!compact ? (
        <span className={`transaction-type ${income ? "is-income" : "is-expense"}`}>
          <span className="transaction-type__dot" />
          {tr(income ? "txIncomeLabel" : "txExpenseLabel", lang)}
        </span>
      ) : null}

      <span className={`transaction-amount ${income ? "is-income" : "is-expense"}`} dir="ltr">
        <span className="transaction-amount__sign">{income ? "+" : "-"}</span>
        {formatAmount(transaction.amount)}
        <small>{lang === "ar" ? "درهم" : "DH"}</small>
      </span>
    </li>
  );
}
