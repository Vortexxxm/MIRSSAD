import { useEffect, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { ArrowDownLeft, Check, Home, LockKeyhole, PencilLine, Plus, Sparkles, Target } from "lucide-react";
import type { FundSettings, FundSummary, Language, Member } from "../types";
import { tr } from "../copy";
import { formatAmount, relativeDay } from "../format";
import { Avatar } from "./Avatar";
import { AnimatedNumber } from "./AnimatedNumber";

export function FundPage({
  fund,
  member,
  members,
  lang,
  onSaveSettings,
  onAddContribution,
}: {
  fund: FundSummary;
  member: Member;
  members: Member[];
  lang: Language;
  onSaveSettings: (settings: FundSettings) => Promise<void>;
  onAddContribution: () => void;
}) {
  const isAdmin = member.id === "youness";
  const [editing, setEditing] = useState(isAdmin);
  const [goal, setGoal] = useState(String(fund.settings.goal));
  const [monthlyTarget, setMonthlyTarget] = useState(String(fund.settings.monthlyTarget));
  const [collectedBase, setCollectedBase] = useState(String(fund.settings.collectedBase ?? 0));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const ringLength = 2 * Math.PI * 62;
  const progress = Math.min(100, Math.max(0, fund.progress));
  const monthlyProgress = fund.settings.monthlyTarget > 0
    ? Math.min(100, (fund.thisMonth / fund.settings.monthlyTarget) * 100)
    : 0;
  const monthsLeft = fund.remaining > 0 && fund.settings.monthlyTarget > 0
    ? Math.ceil(fund.remaining / fund.settings.monthlyTarget)
    : 0;
  const memberById = new Map(members.map((item) => [item.id, item]));

  useEffect(() => {
    setGoal(String(fund.settings.goal));
    setMonthlyTarget(String(fund.settings.monthlyTarget));
    setCollectedBase(String(fund.settings.collectedBase ?? 0));
  }, [fund.settings.goal, fund.settings.monthlyTarget, fund.settings.collectedBase]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const nextGoal = Number(goal.replace(/,/g, ""));
    const nextTarget = Number(monthlyTarget.replace(/,/g, ""));
    const nextBase = Number(collectedBase.replace(/,/g, ""));
    if (!Number.isFinite(nextGoal) || nextGoal < 1 || nextGoal > 700000 ||
        !Number.isFinite(nextTarget) || nextTarget < 1 || nextTarget > 700000 ||
        !Number.isFinite(nextBase) || nextBase < 0 || nextBase > 700000) {
      setError(tr("flowAmountError", lang));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSaveSettings({ goal: nextGoal, monthlyTarget: nextTarget, collectedBase: nextBase });
      setSaving(false);
      setEditing(false);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2600);
    } catch (errorValue) {
      setSaving(false);
      const code = errorValue instanceof Error ? errorValue.message : "";
      setError(code === "STORAGE_UNAVAILABLE"
        ? tr("storageUnavailable", lang)
        : code === "STORAGE_WRITE_FAILED"
          ? tr("storageWriteFailed", lang)
          : tr("flowSaveFailed", lang));
    }
  }

  return (
    <div className="page fund-page">
      <header className="page-head">
        <div className="page-head__copy">
          <div className="page-head__eyebrow">
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {tr("fundKicker", lang)}
            </span>
          </div>
          <h1 className="page-title page-title--small">{tr("fundTitle", lang)}</h1>
          <p className="page-subtitle">{tr("fundSubtitle", lang)}</p>
        </div>
        <div className="page-head__actions">
          {isAdmin ? (
            <button type="button" className="button button--primary button--add" onClick={onAddContribution}>
              <span className="button__icon"><Plus size={17} strokeWidth={2.1} /></span>
              {tr("fundAddContribution", lang)}
            </button>
          ) : null}
          <span className={`fund-role ${isAdmin ? "is-admin" : ""}`}>
            {isAdmin ? <LockKeyhole size={14} /> : <Sparkles size={14} />}
            {isAdmin ? tr("fundAdminBadge", lang) : tr("fundViewOnly", lang)}
          </span>
        </div>
      </header>

      <section className="fund-hero reveal-card" style={{ "--delay": "40ms" } as CSSProperties}>
        <div className="fund-hero__pattern" aria-hidden="true" />
        <div className="fund-hero__body">
          <div className="fund-hero__heading">
            <span className="metric-heading__icon">
              <Home size={19} strokeWidth={1.7} />
            </span>
            <div>
              <span>{tr("fundGoal", lang)}</span>
              <small>{lang === "ar" ? "HOUSE GOAL" : "هدف المنزل"}</small>
            </div>
          </div>
          <div className="fund-hero__amount" dir="ltr">
            <AnimatedNumber value={fund.settings.goal} format={(value) => formatAmount(value)} />
            <span>{lang === "ar" ? "درهم" : "DH"}</span>
          </div>
          <p className="fund-hero__note">
            {fund.settings.collectedBase > 0
              ? lang === "ar"
                ? `يشمل ${formatAmount(fund.settings.collectedBase)} درهم مسجّلة يدوياً`
                : `Includes ${formatAmount(fund.settings.collectedBase)} DH entered manually`
              : lang === "ar" ? "الهدف المشترك لشراء المنزل" : "The shared goal for the family home"}
          </p>
        </div>
        <div className="fund-hero__ring" aria-hidden="true">
          <svg viewBox="0 0 150 150">
            <circle className="fund-ring__track" cx="75" cy="75" r="62" />
            <circle
              className="fund-ring__fill"
              cx="75"
              cy="75"
              r="62"
              strokeDasharray={ringLength}
              strokeDashoffset={ringLength - (ringLength * progress) / 100}
            />
          </svg>
          <div className="fund-ring__label">
            <strong>{Math.round(progress)}%</strong>
            <span>{tr("fundProgress", lang)}</span>
          </div>
        </div>
        <div className="fund-hero__footer">
          <div>
            <span>{tr("fundCollectedTotal", lang)}</span>
            <strong dir="ltr">
              <AnimatedNumber value={fund.collected} format={(value) => formatAmount(value)} />
              <small>{lang === "ar" ? "درهم" : "DH"}</small>
            </strong>
          </div>
          <div>
            <span>{tr("fundRemaining", lang)}</span>
            <strong dir="ltr">
              <AnimatedNumber value={fund.remaining} format={(value) => formatAmount(value)} />
              <small>{lang === "ar" ? "درهم" : "DH"}</small>
            </strong>
          </div>
          <div>
            <span>{tr("fundMonthlyTarget", lang)}</span>
            <strong dir="ltr">
              {formatAmount(fund.settings.monthlyTarget)}
              <small>{lang === "ar" ? "درهم/شهر" : "DH/mo"}</small>
            </strong>
          </div>
        </div>
      </section>

      <div className="fund-grid">
        <section className="panel fund-target reveal-card" style={{ "--delay": "110ms" } as CSSProperties}>
          <div className="fund-target__head">
            <span className="panel-icon"><Target size={19} strokeWidth={1.7} /></span>
            <div>
              <span className="eyebrow">
                <span className="eyebrow__line" />
                {lang === "ar" ? "هذا الشهر" : "This month"}
              </span>
              <h2>{tr("fundMonthlyCollected", lang)}</h2>
            </div>
          </div>
          <div className="fund-target__amount" dir="ltr">
            <strong>{formatAmount(fund.thisMonth)}</strong>
            <span>/ {formatAmount(fund.settings.monthlyTarget)} {lang === "ar" ? "درهم" : "DH"}</span>
          </div>
          <div className="fund-target__bar">
            <span style={{ width: `${monthlyProgress}%` }} />
          </div>
          <p className="fund-target__hint">
            {fund.remaining === 0
              ? tr("fundTargetReached", lang)
              : lang === "ar"
                ? `نحتاج ${monthsLeft} شهراً متبقية على هذا الوتيرة`
                : `${monthsLeft} ${monthsLeft === 1 ? "month" : "months"} left at this pace`}
          </p>
        </section>

        <section className="panel fund-manage reveal-card" style={{ "--delay": "170ms" } as CSSProperties}>
          <div className="fund-manage__head">
            <div>
              <span className="eyebrow">
                <span className="eyebrow__line" />
                {lang === "ar" ? "الإعدادات" : "Settings"}
              </span>
              <h2>{tr("fundSetGoal", lang)}</h2>
              <p>{isAdmin ? tr("fundGoalHint", lang) : tr("fundAdminNote", lang)}</p>
            </div>
            {isAdmin ? (
              <button type="button" className="icon-button" onClick={() => setEditing((value) => !value)} aria-label={tr("fundSetGoal", lang)}>
                <PencilLine size={17} />
              </button>
            ) : null}
          </div>

          {saved ? <div className="fund-saved"><Check size={15} /> {tr("fundGoalSaved", lang)}</div> : null}

          {isAdmin && editing ? (
            <form className="fund-form" onSubmit={handleSubmit} noValidate>
              <div className="fund-form__row">
                <label>
                  <span>{tr("fundGoal", lang)}</span>
                  <input type="text" inputMode="numeric" dir="ltr" value={goal} onChange={(event) => { setGoal(event.target.value); setError(null); }} />
                </label>
                <label>
                  <span>{tr("fundMonthlyTarget", lang)}</span>
                  <input type="text" inputMode="numeric" dir="ltr" value={monthlyTarget} onChange={(event) => { setMonthlyTarget(event.target.value); setError(null); }} />
                </label>
                <label>
                  <span>{tr("fundCollectedBase", lang)}</span>
                  <input type="text" inputMode="numeric" dir="ltr" value={collectedBase} onChange={(event) => { setCollectedBase(event.target.value); setError(null); }} />
                </label>
              </div>
              {error ? <p className="form-error">{error}</p> : null}
              <button type="submit" className="button button--primary fund-form__submit" disabled={saving}>
                {saving ? "…" : tr("fundGoalSave", lang)}
              </button>
            </form>
          ) : (
            <div className="fund-manage__display">
              <div>
                <span>{tr("fundGoal", lang)}</span>
                <strong dir="ltr">{formatAmount(fund.settings.goal)} {lang === "ar" ? "درهم" : "DH"}</strong>
              </div>
              <div>
                <span>{tr("fundMonthlyTarget", lang)}</span>
                <strong dir="ltr">{formatAmount(fund.settings.monthlyTarget)} {lang === "ar" ? "درهم" : "DH"}</strong>
              </div>
              <div>
                <span>{tr("fundCollectedBase", lang)}</span>
                <strong dir="ltr">{formatAmount(fund.settings.collectedBase ?? 0)} {lang === "ar" ? "درهم" : "DH"}</strong>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="panel fund-history reveal-card" style={{ "--delay": "240ms" } as CSSProperties}>
        <header className="panel-heading fund-history__head">
          <div>
            <span className="eyebrow">
              <span className="eyebrow__line" />
              {lang === "ar" ? "السجل" : "Ledger"}
            </span>
            <h2>{tr("fundHistory", lang)}</h2>
          </div>
          <span className="fund-history__count">{fund.flows.length}</span>
        </header>
        {fund.flows.length > 0 ? (
          <ul className="fund-flow-list">
            {fund.flows.map((flow) => {
              const flowMember = memberById.get(flow.memberId);
              return (
                <li className="fund-flow" key={flow.id}>
                  <span className="transaction-icon is-income"><ArrowDownLeft size={18} strokeWidth={1.8} /></span>
                  <div className="fund-flow__main">
                    <strong>{flow.note}</strong>
                    <span className="transaction-meta">
                      <span className="transaction-member">
                        <Avatar member={flowMember || member} size="xs" />
                        {flowMember ? (lang === "ar" ? flowMember.nameAr : flowMember.nameEn) : tr("navMember", lang)}
                      </span>
                      <span className="transaction-meta__dot">·</span>
                      <span className="transaction-date">{relativeDay(flow.date, lang)}</span>
                    </span>
                  </div>
                  <span className="fund-flow__amount" dir="ltr">+ {formatAmount(flow.amount)} <small>{lang === "ar" ? "درهم" : "DH"}</small></span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="fund-history__empty">{tr("fundHistoryEmpty", lang)}</p>
        )}
      </section>

      <footer className="page-footer">
        <span>{tr("footerNote", lang)}</span>
        <span className="page-footer__mark">M <i /> {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
