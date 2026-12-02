import { useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { Avatar } from "./Avatar";
import { BrandLockup, LogoMark } from "./Logo";
import { LanguageToggle } from "./LanguageToggle";
import { FAMILY_MEMBERS, type Language } from "../types";
import { tr } from "../copy";
import { monthLabel } from "../format";
import { playSound } from "../lib/sound";

interface AuthScreenProps {
  lang: Language;
  onLanguageChange: (lang: Language) => void;
  onLogin: (memberId: string, password: string) => Promise<void>;
}

export function AuthScreen({ lang, onLanguageChange, onLogin }: AuthScreenProps) {
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorTick, setErrorTick] = useState(0);
  const Arrow = lang === "ar" ? ArrowLeft : ArrowRight;

  const currentMonth = useMemo(() => monthLabel(new Date(), lang), [lang]);

  function fail(message: string) {
    setError(message);
    setErrorTick((value) => value + 1);
    playSound("error");
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (loading) return;
    if (!selectedMember) {
      fail(tr("authSelectError", lang));
      return;
    }
    if (!password) {
      fail(tr("authPasswordError", lang));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onLogin(selectedMember, password);
    } catch (errorValue) {
      const code = errorValue instanceof Error ? errorValue.message : "";
      if (code === "INVALID_PASSWORD" || code === "INVALID_MEMBER") {
        fail(tr("authPasswordError", lang));
      } else if (code === "TOO_MANY_ATTEMPTS") {
        fail(tr("authTooMany", lang));
      } else {
        fail(tr("authNetworkError", lang));
      }
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-form-panel">
        <div className="auth-glow auth-glow--one" aria-hidden="true" />
        <div className="auth-glow auth-glow--two" aria-hidden="true" />

        <header className="auth-topbar">
          <BrandLockup lang={lang} />
          <LanguageToggle lang={lang} onChange={onLanguageChange} />
        </header>

        <div className="auth-form-area">
          <div className="auth-form-content">
            <div className="auth-intro">
              <span className="eyebrow">
                <span className="eyebrow__line" />
                {tr("authKicker", lang)}
              </span>
              <h1>{tr("authWelcome", lang)}</h1>
              <p>{tr("authIntro", lang)}</p>
            </div>

            <form className="auth-form" onSubmit={handleSubmit} noValidate>
              <fieldset className="member-fieldset">
                <legend className="field-heading">
                  <span>{tr("authChoose", lang)}</span>
                  <span className="field-heading__hint">{tr("authChooseHint", lang)}</span>
                </legend>
                <div className="member-picker" role="group" aria-label={tr("authChoose", lang)}>
                  {FAMILY_MEMBERS.map((member, index) => {
                    const active = selectedMember === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        className={`member-option ${active ? "is-active" : ""}`}
                        onClick={() => {
                          setSelectedMember(member.id);
                          setError(null);
                        }}
                        aria-pressed={active}
                        style={{ "--member-index": index } as CSSProperties}
                      >
                        <span className="member-option__avatar">
                          <Avatar member={member} size="md" />
                          <span className="member-option__check">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        </span>
                        <span className="member-option__name">{lang === "ar" ? member.nameAr : member.nameEn}</span>
                        <span className="member-option__alt">{lang === "ar" ? member.nameEn : member.nameAr}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="auth-field">
                <label htmlFor="family-password" className="field-label">
                  <span>{tr("authPassword", lang)}</span>
                  <LockKeyhole size={15} aria-hidden="true" />
                </label>
                <div className={`password-input ${error ? "has-error" : ""}`}>
                  <input
                    id="family-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={tr("authPasswordPlaceholder", lang)}
                    autoComplete="current-password"
                    dir="ltr"
                    spellCheck={false}
                  />
                  <button
                    type="button"
                    className="password-input__reveal"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={tr(showPassword ? "authHidePassword" : "authShowPassword", lang)}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="auth-error-slot" aria-live="polite">
                {error ? (
                  <p key={errorTick} className="form-error auth-error">
                    {error}
                  </p>
                ) : null}
              </div>

              <button type="submit" className="button button--primary auth-submit" disabled={loading}>
                <span>{loading ? tr("authVerifying", lang) : tr("authSubmit", lang)}</span>
                {loading ? <LoaderCircle size={19} className="spin" /> : <Arrow size={19} className="auth-submit__arrow" />}
              </button>
            </form>

            <div className="auth-assurances" aria-label={tr("authPrivate", lang)}>
              <span>
                <Check size={13} strokeWidth={2.4} />
                {tr("authNoEmail", lang)}
              </span>
              <span>
                <Check size={13} strokeWidth={2.4} />
                {tr("authShared", lang)}
              </span>
              <span>
                <Check size={13} strokeWidth={2.4} />
                {tr("authAttribution", lang)}
              </span>
            </div>
          </div>

          <footer className="auth-form-footer">
            <span>{tr("authFooter", lang)}</span>
            <span className="auth-form-footer__dash" aria-hidden="true" />
            <span>MIRSSAD</span>
          </footer>
        </div>
      </section>

      <aside className="auth-visual" aria-label={tr("authKicker", lang)}>
        <div className="auth-visual__grain" aria-hidden="true" />
        <svg className="auth-arch" viewBox="0 0 520 680" fill="none" aria-hidden="true">
          <path
            d="M76 640V270C76 150 162 64 260 64C358 64 444 150 444 270V640"
            stroke="rgba(238,226,204,.12)"
            strokeWidth="1.4"
          />
          <path
            d="M128 640V284C128 192 193 126 260 126C327 126 392 192 392 284V640"
            stroke="rgba(238,226,204,.08)"
            strokeWidth="1.4"
          />
          <path d="M260 64V640" stroke="rgba(238,226,204,.05)" strokeWidth="1" />
          <path d="M76 450H444" stroke="rgba(238,226,204,.06)" strokeWidth="1" />
        </svg>
        <div className="auth-zellige" aria-hidden="true" />

        <div className="auth-visual__top">
          <span className="brand-stamp">
            <LogoMark size={34} inverted />
            <span>MIRSSAD · FAMILY LEDGER</span>
          </span>
          <span className="auth-visual__year">PRIVATE · {new Date().getFullYear()}</span>
        </div>

        <div className="auth-visual__content">
          <span className="eyebrow eyebrow--light">
            <span className="eyebrow__line" />
            {tr("authKicker", lang)}
          </span>
          <h2>
            {tr("authTitle", lang)
              .split("\n")
              .map((line) => (
                <span key={line}>{line}</span>
              ))}
          </h2>
          <p>{tr("authBody", lang)}</p>
        </div>

        <div className="auth-preview" aria-hidden="true">
          <div className="auth-preview__top">
            <div>
              <span className="auth-preview__eyebrow">{tr("authCardCaption", lang)}</span>
              <span className="auth-preview__month">{currentMonth}</span>
            </div>
            <span className="auth-preview__badge">
              <span className="status-dot" />
              {lang === "ar" ? "مشترك" : "Shared"}
            </span>
          </div>

          <div className="auth-preview__balance">
            <span>{tr("authCardBalance", lang)}</span>
            <div className="auth-preview__amount">
              <strong>11,215</strong>
              <span>{tr("currency", lang)}</span>
            </div>
          </div>

          <svg className="auth-preview__chart" viewBox="0 0 360 64" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="previewFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#D9A37D" stopOpacity=".32" />
                <stop offset="100%" stopColor="#D9A37D" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 51 C20 49 29 31 48 35 C65 39 75 48 94 42 C112 36 120 20 139 25 C158 30 167 45 186 40 C207 35 216 16 237 19 C257 22 265 37 284 33 C306 28 319 11 337 15 C349 18 355 22 360 21 L360 64 L0 64 Z"
              fill="url(#previewFill)"
            />
            <path
              d="M0 51 C20 49 29 31 48 35 C65 39 75 48 94 42 C112 36 120 20 139 25 C158 30 167 45 186 40 C207 35 216 16 237 19 C257 22 265 37 284 33 C306 28 319 11 337 15 C349 18 355 22 360 21"
              stroke="#DCA982"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>

          <div className="auth-preview__footer">
            <div className="auth-preview__stats">
              <span>
                <i className="dot dot--green" />
                {tr("authCardIncome", lang)}
                <b>24,300</b>
              </span>
              <span>
                <i className="dot dot--clay" />
                {tr("authCardExpenses", lang)}
                <b>13,085</b>
              </span>
            </div>
            <div className="avatar-line" aria-hidden="true">
              {FAMILY_MEMBERS.map((member) => (
                <Avatar key={member.id} member={member} size="xs" />
              ))}
            </div>
          </div>
        </div>

        <div className="auth-visual__footer">
          <span>{tr("authPrivate", lang)}</span>
          <span className="auth-visual__footer-line" />
          <span>{new Date().getFullYear()}</span>
        </div>
      </aside>
    </main>
  );
}
