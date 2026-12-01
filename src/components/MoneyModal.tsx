import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowDownLeft, ArrowUpRight, CalendarDays, Check, LoaderCircle, LockKeyhole, X } from "lucide-react";
import type { FlowDestination, FlowKind, Language, Member } from "../types";
import { tr } from "../copy";
import { dateKey } from "../format";
import { Avatar } from "./Avatar";

type FieldError = "amount" | "date" | "member" | "note" | "save" | "storage" | "storageWrite" | null;

export function MoneyModal({
  open,
  lang,
  member,
  members,
  initialDestination = "monthly",
  onClose,
  onSave,
}: {
  open: boolean;
  lang: Language;
  member: Member;
  members: Member[];
  initialDestination?: FlowDestination;
  onClose: () => void;
  onSave: (payload: {
    kind: FlowKind;
    destination: FlowDestination;
    memberId: string;
    amount: number;
    date: string;
    note: string;
  }) => Promise<void>;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [kind, setKind] = useState<FlowKind>("contribution");
  const [destination, setDestination] = useState<FlowDestination>("monthly");
  const [memberId, setMemberId] = useState(member.id);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(dateKey(new Date()));
  const [note, setNote] = useState("");
  const [error, setError] = useState<FieldError>(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (open) {
      setKind("contribution");
      setDestination(initialDestination);
      setMemberId(member.id);
      setAmount("");
      setDate(dateKey(new Date()));
      setNote("");
      setError(null);
      setSaving(false);
      setSuccess(false);
      setMounted(true);
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    setVisible(false);
    closeTimer.current = window.setTimeout(() => setMounted(false), 280);
    return () => {
      if (closeTimer.current) window.clearTimeout(closeTimer.current);
    };
  }, [open, member.id, initialDestination]);

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = original; };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, saving]);

  if (!mounted) return null;

  const today = dateKey(new Date());
  const errorText =
    error === "amount" ? tr("flowAmountError", lang)
      : error === "date" ? tr("flowDateError", lang)
        : error === "member" ? tr("modalMemberError", lang)
          : error === "note" ? tr("flowNoteError", lang)
            : error === "save" ? tr("flowSaveFailed", lang)
              : error === "storage" ? tr("storageUnavailable", lang)
                : error === "storageWrite" ? tr("storageWriteFailed", lang)
                  : null;

  function validate(): boolean {
    const numeric = Number(amount.replace(/,/g, ""));
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 700000) {
      setError("amount");
      amountRef.current?.focus();
      return false;
    }
    if (!memberId || !members.some((item) => item.id === memberId)) {
      setError("member");
      return false;
    }
    if (!date || date > today) {
      setError("date");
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
        kind,
        destination: kind === "withdrawal" ? "monthly" : destination,
        memberId,
        amount: Number(amount.replace(/,/g, "")),
        date,
        note: note.trim(),
      });
      setSaving(false);
      setSuccess(true);
      closeTimer.current = window.setTimeout(() => onClose(), 650);
    } catch (errorValue) {
      setSaving(false);
      const code = errorValue instanceof Error ? errorValue.message : "";
      setError(code === "STORAGE_UNAVAILABLE" ? "storage" : code === "STORAGE_WRITE_FAILED" ? "storageWrite" : "save");
    }
  }

  const modal = (
    <div
      className={`modal-backdrop ${visible ? "is-visible" : ""}`}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <div
        ref={panelRef}
        className={`transaction-modal money-modal ${visible ? "is-visible" : ""} ${kind === "withdrawal" ? "is-expense" : "is-income"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className="modal-drag" aria-hidden="true" />
        <header className="modal-head">
          <div>
            <span className="eyebrow"><span className="eyebrow__line" />{tr("monthlyKicker", lang)}</span>
            <h2 id={titleId}>{tr("monthlyAddTitle", lang)}</h2>
            <p>{tr("monthlyAddSubtitle", lang)}</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} disabled={saving} aria-label={tr("modalClose", lang)}>
            <X size={18} strokeWidth={1.8} />
          </button>
        </header>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            <div className="type-switch" role="group" aria-label={tr("monthlyAddTitle", lang)}>
              <button type="button" className={`type-switch__option ${kind === "contribution" ? "is-active" : ""}`} onClick={() => { setKind("contribution"); setError(null); }} aria-pressed={kind === "contribution"}>
                <span className="type-switch__icon"><ArrowDownLeft size={17} strokeWidth={2} /></span>
                <span><strong>{tr("monthlyKindContribution", lang)}</strong><small>{lang === "ar" ? "IN" : "واردة"}</small></span>
              </button>
              <button type="button" className={`type-switch__option ${kind === "withdrawal" ? "is-active" : ""}`} onClick={() => { setKind("withdrawal"); setError(null); }} aria-pressed={kind === "withdrawal"}>
                <span className="type-switch__icon"><ArrowUpRight size={17} strokeWidth={2} /></span>
                <span><strong>{tr("monthlyKindWithdrawal", lang)}</strong><small>{lang === "ar" ? "OUT" : "مسحوبة"}</small></span>
              </button>
            </div>

            {kind === "contribution" ? (
              <div className="form-section">
                <span className="field-label"><span>{tr("monthlyDestination", lang)}</span></span>
                <div className="destination-switch" role="group" aria-label={tr("monthlyDestination", lang)}>
                  <button type="button" className={destination === "monthly" ? "is-active" : ""} onClick={() => setDestination("monthly")}>
                    <span className="legend-dot legend-dot--clay" />
                    {tr("monthlyDestinationMonthly", lang)}
                  </button>
                  <button type="button" className={destination === "fund" ? "is-active" : ""} onClick={() => setDestination("fund")}>
                    <span className="legend-dot dot--green" />
                    {tr("monthlyDestinationFund", lang)}
                  </button>
                </div>
              </div>
            ) : null}

            <div className="amount-section">
              <span className="field-label"><span>{tr("monthlyAmount", lang)}</span><span className="field-label__hint">{tr("fundGoalHint", lang)}</span></span>
              <div className={`amount-input ${error === "amount" ? "has-error" : ""}`}>
                <span className="amount-input__sign" aria-hidden="true">{kind === "withdrawal" ? "−" : "+"}</span>
                <input
                  ref={amountRef}
                  type="text"
                  inputMode="decimal"
                  dir="ltr"
                  value={amount ? Number(amount).toLocaleString("en-US") : ""}
                  onChange={(event) => { setAmount(event.target.value.replace(/[^\d.]/g, "").slice(0, 12)); setError(null); }}
                  placeholder="0.00"
                  aria-label={tr("monthlyAmount", lang)}
                  autoComplete="off"
                />
                <span className="amount-input__currency">{tr("modalCurrency", lang)}</span>
              </div>
            </div>

            <div className="form-section">
              <span className="field-label"><span>{tr("monthlyMember", lang)}</span><LockKeyhole size={13} aria-hidden="true" /></span>
              <div className="modal-member-picker" role="group" aria-label={tr("monthlyMember", lang)}>
                {members.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`modal-member ${memberId === item.id ? "is-active" : ""}`}
                    onClick={() => { setMemberId(item.id); setError(null); }}
                    aria-pressed={memberId === item.id}
                  >
                    <Avatar member={item} size="sm" />
                    <span>{lang === "ar" ? item.nameAr : item.nameEn}</span>
                    <span className="modal-member__check"><Check size={10} strokeWidth={3} /></span>
                  </button>
                ))}
              </div>
            </div>

            <div className="form-grid">
              <div className="form-section">
                <label className="field-label" htmlFor="flow-date"><span>{tr("modalDate", lang)}</span></label>
                <div className={`date-input ${error === "date" ? "has-error" : ""}`}>
                  <CalendarDays size={17} aria-hidden="true" />
                  <input id="flow-date" type="date" dir="ltr" value={date} max={today} onChange={(event) => { setDate(event.target.value); setError(null); }} />
                </div>
              </div>
              <div className="form-section">
                <label className="field-label" htmlFor="flow-note"><span>{tr("monthlyNote", lang)}</span><span className="field-label__hint">{tr("modalOptional", lang)}</span></label>
                <div className={`note-input ${error === "note" ? "has-error" : ""}`}>
                  <input id="flow-note" type="text" value={note} maxLength={120} placeholder={tr("monthlyNotePlaceholder", lang)} onChange={(event) => { setNote(event.target.value); setError(null); }} />
                  <span className="note-input__count">{note.length}/120</span>
                </div>
              </div>
            </div>

            <div className="modal-error-slot" aria-live="polite">{errorText ? <p className="form-error">{errorText}</p> : null}</div>
          </div>

          <footer className="modal-footer">
            <div className="modal-footer__context"><span>{tr("monthlyAdminOnly", lang)}</span></div>
            <div className="modal-footer__actions">
              <button type="button" className="button button--ghost" onClick={onClose} disabled={saving}>{tr("modalCancel", lang)}</button>
              <button type="submit" className={`button button--primary modal-submit ${success ? "is-success" : ""}`} disabled={saving || success}>
                {success ? <><span className="success-check"><Check size={16} strokeWidth={2.5} /></span>{lang === "ar" ? "تمت الإضافة" : "Added"}</>
                  : saving ? <><LoaderCircle size={17} className="spin" />{tr("modalSaving", lang)}</>
                    : <>{tr("monthlySubmit", lang)}<ArrowDownLeft size={17} className="modal-submit__arrow" /></>}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
