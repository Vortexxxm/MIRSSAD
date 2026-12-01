import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  LoaderCircle,
  LockKeyhole,
  X,
} from "lucide-react";
import type { Language, Member, TransactionType } from "../types";
import { Avatar } from "./Avatar";
import { tr } from "../copy";
import { dateKey } from "../format";

type FormError = "amount" | "date" | "member" | "note" | "future" | "save" | "storage" | "storageWrite" | null;

const expenseIdeas: Record<Language, string[]> = {
  ar: ["الكراء", "الماء والكهرباء", "التسوق", "المواصلات", "التعليم", "الإنترنت", "الصيدلية"],
  en: ["Rent", "Water and electricity", "Groceries", "Transport", "Education", "Internet", "Pharmacy"],
};

const incomeIdeas: Record<Language, string[]> = {
  ar: ["الراتب الشهري", "عمل إضافي", "مشروع جانبي", "دعم عائلي", "هدية"],
  en: ["Monthly salary", "Side work", "Side project", "Family support", "Gift"],
};

function groupAmount(value: string): string {
  if (!value) return "";
  const [integer, decimal] = value.split(".");
  const grouped = integer ? new Intl.NumberFormat("en-US").format(Number(integer)) : "";
  return decimal !== undefined ? `${grouped}.${decimal}` : grouped;
}

export function TransactionModal({
  open,
  lang,
  member,
  members,
  onClose,
  onSave,
}: {
  open: boolean;
  lang: Language;
  member: Member;
  members: Member[];
  onClose: () => void;
  onSave: (payload: {
    memberId: string;
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void>;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const closeTimer = useRef<number | null>(null);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [type, setType] = useState<TransactionType>("expense");
  const [memberId, setMemberId] = useState(member.id);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(dateKey(new Date()));
  const [note, setNote] = useState("");
  const [error, setError] = useState<FormError>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (open) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setType("expense");
      setMemberId(member.id);
      setAmount("");
      setDate(dateKey(new Date()));
      setNote("");
      setError(null);
      setSaving(false);
      setSuccess(false);
      setMounted(true);
      const frame = requestAnimationFrame(() => {
        setVisible(true);
        window.setTimeout(() => amountRef.current?.focus(), 260);
      });
      return () => cancelAnimationFrame(frame);
    }

    setVisible(false);
    closeTimer.current = window.setTimeout(() => {
      setMounted(false);
      if (previousFocus.current) previousFocus.current.focus();
    }, 280);
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, [open, member.id]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving && !success) {
        event.preventDefault();
        onClose();
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, saving, success]);

  if (!mounted) return null;

  const today = dateKey(new Date());
  const ideas = type === "income" ? incomeIdeas[lang] : expenseIdeas[lang];

  function amountChange(rawValue: string) {
    let cleaned = rawValue.replace(/,/g, "").replace(/[^\d.]/g, "");
    const firstDot = cleaned.indexOf(".");
    if (firstDot !== -1) {
      cleaned = `${cleaned.slice(0, firstDot + 1)}${cleaned.slice(firstDot + 1).replace(/\./g, "")}`;
      const [integer, decimal] = cleaned.split(".");
      cleaned = `${integer}.${(decimal || "").slice(0, 2)}`;
    }
    cleaned = cleaned.replace(/^0+(?=\d)/, "");
    if (cleaned.length > 12) return;
    setAmount(cleaned);
    if (error) setError(null);
  }

  function validate(): boolean {
    const numeric = Number(amount);
    if (!amount || !Number.isFinite(numeric) || numeric < 1 || numeric > 700000) {
      setError("amount");
      amountRef.current?.focus();
      return false;
    }
    if (!memberId || !members.some((item) => item.id === memberId)) {
      setError("member");
      return false;
    }
    if (!date) {
      setError("date");
      return false;
    }
    if (date > today) {
      setError("future");
      return false;
    }
    if (note.trim().length > 120) {
      setError("note");
      return false;
    }
    return true;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving || success) return;
    setError(null);
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({
        memberId,
        type,
        amount: Number(amount),
        date,
        note: note.trim(),
      });
      setSaving(false);
      setSuccess(true);
      closeTimer.current = window.setTimeout(() => onClose(), 700);
    } catch (errorValue) {
      setSaving(false);
      const code = errorValue instanceof Error ? errorValue.message : "";
      if (code === "INVALID_AMOUNT") {
        setError("amount");
        amountRef.current?.focus();
      } else if (code === "FUTURE_DATE") {
        setError("future");
      } else if (code === "INVALID_DATE") {
        setError("date");
      } else if (code === "INVALID_MEMBER") {
        setError("member");
      } else if (code === "NOTE_TOO_LONG") {
        setError("note");
      } else if (code === "STORAGE_UNAVAILABLE") {
        setError("storage");
      } else if (code === "STORAGE_WRITE_FAILED") {
        setError("storageWrite");
      } else {
        setError("save");
      }
    }
  }

  const selectedMember = members.find((item) => item.id === memberId) || member;
  const currency = tr("modalCurrency", lang);
  const errorText =
    error === "amount"
      ? tr("modalAmountError", lang)
      : error === "date"
        ? tr("modalDateError", lang)
        : error === "member"
          ? tr("modalMemberError", lang)
          : error === "note"
            ? tr("modalNoteError", lang)
            : error === "future"
              ? tr("modalFutureError", lang)
              : error === "save"
                ? tr("toastSaveFailed", lang)
                : error === "storage"
                  ? tr("storageUnavailable", lang)
                  : error === "storageWrite"
                    ? tr("storageWriteFailed", lang)
                    : null;

  const modal = (
    <div
      className={`modal-backdrop ${visible ? "is-visible" : ""}`}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && !saving && !success) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`transaction-modal ${visible ? "is-visible" : ""} ${type === "income" ? "is-income" : "is-expense"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-drag" aria-hidden="true" />
        <header className="modal-head">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {tr("modalKicker", lang)}
            </span>
            <h2 id={titleId}>{tr("modalTitle", lang)}</h2>
            <p>{tr("modalSubtitle", lang)}</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={saving || success}
            aria-label={tr("modalClose", lang)}
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </header>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="type-switch" role="group" aria-label={tr("modalType", lang)}>
              <button
                type="button"
                className={`type-switch__option ${type === "expense" ? "is-active" : ""}`}
                onClick={() => {
                  setType("expense");
                  setError(null);
                }}
                aria-pressed={type === "expense"}
              >
                <span className="type-switch__icon">
                  <ArrowUpRight size={17} strokeWidth={2} />
                </span>
                <span>
                  <strong>{tr("modalExpense", lang)}</strong>
                  <small>{lang === "ar" ? "OUT" : "مصروف"}</small>
                </span>
              </button>
              <button
                type="button"
                className={`type-switch__option ${type === "income" ? "is-active" : ""}`}
                onClick={() => {
                  setType("income");
                  setError(null);
                }}
                aria-pressed={type === "income"}
              >
                <span className="type-switch__icon">
                  <ArrowDownLeft size={17} strokeWidth={2} />
                </span>
                <span>
                  <strong>{tr("modalIncome", lang)}</strong>
                  <small>{lang === "ar" ? "IN" : "مدخول"}</small>
                </span>
              </button>
            </div>

            <div className="amount-section">
              <span className="field-label">
                <span>{tr("modalAmount", lang)}</span>
                <span className="field-label__hint">{tr("modalAmountHint", lang)}</span>
              </span>
              <div className={`amount-input ${error === "amount" ? "has-error" : ""}`}>
                <span className="amount-input__sign" aria-hidden="true">
                  {type === "expense" ? "−" : "+"}
                </span>
                <input
                  ref={amountRef}
                  type="text"
                  inputMode="decimal"
                  value={groupAmount(amount)}
                  onChange={(event) => amountChange(event.target.value)}
                  placeholder={tr("modalAmountPlaceholder", lang)}
                  aria-label={`${tr("modalAmount", lang)} (${currency})`}
                  dir="ltr"
                  autoComplete="off"
                />
                <span className="amount-input__currency">{currency}</span>
              </div>
            </div>

            <div className="form-section">
              <span className="field-label">
                <span>{tr("modalMember", lang)}</span>
                <LockKeyhole size={13} aria-hidden="true" />
              </span>
              <div className="modal-member-picker" role="group" aria-label={tr("modalMember", lang)}>
                {members.map((familyMember) => {
                  const active = memberId === familyMember.id;
                  return (
                    <button
                      key={familyMember.id}
                      type="button"
                      className={`modal-member ${active ? "is-active" : ""}`}
                      onClick={() => {
                        setMemberId(familyMember.id);
                        setError(null);
                      }}
                      aria-pressed={active}
                    >
                      <Avatar member={familyMember} size="sm" />
                      <span>{lang === "ar" ? familyMember.nameAr : familyMember.nameEn}</span>
                      <span className="modal-member__check">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-section">
                <label className="field-label" htmlFor="transaction-date">
                  <span>{tr("modalDate", lang)}</span>
                  <span className="field-label__hint">{tr("modalDateHint", lang)}</span>
                </label>
                <div className={`date-input ${error === "date" || error === "future" ? "has-error" : ""}`}>
                  <CalendarDays size={17} strokeWidth={1.8} aria-hidden="true" />
                  <input
                    id="transaction-date"
                    type="date"
                    value={date}
                    max={today}
                    onChange={(event) => {
                      setDate(event.target.value);
                      if (error) setError(null);
                    }}
                  />
                </div>
              </div>

              <div className="form-section">
                <label className="field-label" htmlFor="transaction-note">
                  <span>{tr("modalNote", lang)}</span>
                  <span className="field-label__hint">{tr("modalOptional", lang)}</span>
                </label>
                <div className={`note-input ${error === "note" ? "has-error" : ""}`}>
                  <input
                    id="transaction-note"
                    type="text"
                    value={note}
                    onChange={(event) => {
                      setNote(event.target.value.slice(0, 120));
                      if (error) setError(null);
                    }}
                    placeholder={tr("modalNotePlaceholder", lang)}
                    maxLength={120}
                  />
                  <span className="note-input__count">{note.length}/120</span>
                </div>
              </div>
            </div>

            <div className="suggestions">
              <span className="suggestions__label">{tr("modalSuggestions", lang)}</span>
              <div className="suggestions__list">
                {ideas.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    className={`suggestion-chip ${note === idea ? "is-active" : ""}`}
                    onClick={() => {
                      setNote(idea);
                      if (error) setError(null);
                    }}
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </div>

            <div className="modal-error-slot" aria-live="polite">
              {errorText ? <p className="form-error">{errorText}</p> : null}
            </div>
          </div>

          <footer className="modal-footer">
            <div className="modal-footer__context">
              <span>{lang === "ar" ? "سيُسجل باسم" : "Recorded for"}</span>
              <strong>
                <Avatar member={selectedMember} size="xs" />
                {lang === "ar" ? selectedMember.nameAr : selectedMember.nameEn}
              </strong>
            </div>
            <div className="modal-footer__actions">
              <button type="button" className="button button--ghost" onClick={onClose} disabled={saving || success}>
                {tr("modalCancel", lang)}
              </button>
              <button
                type="submit"
                className={`button button--primary modal-submit ${success ? "is-success" : ""}`}
                disabled={saving || success}
              >
                {success ? (
                  <>
                    <span className="success-check">
                      <Check size={16} strokeWidth={2.5} />
                    </span>
                    {lang === "ar" ? "تمت الإضافة" : "Added"}
                  </>
                ) : saving ? (
                  <>
                    <LoaderCircle size={17} className="spin" />
                    {tr("modalSaving", lang)}
                  </>
                ) : (
                  <>
                    {tr(type === "income" ? "modalSubmitIncome" : "modalSubmitExpense", lang)}
                    <ArrowUpRight size={17} strokeWidth={2} className="modal-submit__arrow" />
                  </>
                )}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
