import { useState } from "react";
import { Home, LayoutGrid, LogOut, Plus, ReceiptText, Wallet, X } from "lucide-react";
import type { Language, Member, View } from "../types";
import { Avatar } from "./Avatar";
import { LogoMark } from "./Logo";
import { LanguageToggle } from "./LanguageToggle";
import { NotificationToggle } from "./NotificationToggle";
import { SoundToggle } from "./SoundToggle";
import { tr } from "../copy";

export function MobileHeader({
  member,
  lang,
  onLogout,
  onLanguageChange,
}: {
  member: Member;
  lang: Language;
  onLogout: () => void;
  onLanguageChange: (lang: Language) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="mobile-header">
        <div className="mobile-header__brand">
          <LogoMark size={36} />
          <div>
            <strong>{lang === "ar" ? "ميزانية مرصاد" : "Mirssad Budget"}</strong>
            <span>{lang === "ar" ? "MIRSSAD FAMILY BUDGET" : "ميزانية عائلة مرصاد"}</span>
          </div>
        </div>
        <div className="mobile-header__actions">
          <LanguageToggle lang={lang} onChange={onLanguageChange} compact />
          <button
            type="button"
            className="mobile-header__avatar"
            onClick={() => setOpen(true)}
            aria-label={lang === "ar" ? "حسابي" : "My account"}
          >
            <Avatar member={member} size="sm" />
          </button>
        </div>
      </header>
      {open ? (
        <div className="mobile-sheet-backdrop" onClick={() => setOpen(false)}>
          <div
            className="mobile-account-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={lang === "ar" ? "حسابي" : "My account"}
            onClick={(event) => event.stopPropagation()}
          >
            <span className="sheet-handle" />
            <button type="button" className="mobile-account-sheet__close" onClick={() => setOpen(false)}>
              <X size={18} />
              <span className="sr-only">{tr("modalClose", lang)}</span>
            </button>
            <div className="mobile-account-sheet__profile">
              <Avatar member={member} size="lg" />
              <div>
                <span>{tr("navSignedIn", lang)}</span>
                <strong>{lang === "ar" ? member.nameAr : member.nameEn}</strong>
                <small>{tr("navMember", lang)}</small>
              </div>
            </div>
            <div className="mobile-account-sheet__lang">
              <span>{lang === "ar" ? "اللغة" : "Language"}</span>
              <LanguageToggle lang={lang} onChange={onLanguageChange} />
            </div>
            <div className="mobile-account-sheet__notify">
              <NotificationToggle lang={lang} />
            </div>
            <div className="mobile-account-sheet__sound">
              <SoundToggle lang={lang} />
            </div>
            <button type="button" className="button button--danger-soft" onClick={onLogout}>
              <LogOut size={17} />
              {tr("navSignout", lang)}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export function MobileNav({
  lang,
  view,
  onViewChange,
  onAdd,
}: {
  lang: Language;
  view: View;
  onViewChange: (view: View) => void;
  onAdd: () => void;
}) {
  return (
    <nav className="mobile-nav" aria-label={tr("navFamily", lang)}>
      <button
        type="button"
        className={`mobile-nav__item ${view === "overview" ? "is-active" : ""}`}
        onClick={() => onViewChange("overview")}
      >
        <LayoutGrid size={20} strokeWidth={1.8} />
        <span>{tr("navOverview", lang)}</span>
      </button>
      <button
        type="button"
        className={`mobile-nav__item ${view === "transactions" ? "is-active" : ""}`}
        onClick={() => onViewChange("transactions")}
      >
        <ReceiptText size={20} strokeWidth={1.8} />
        <span>{tr("navTransactions", lang)}</span>
      </button>
      <button
        type="button"
        className="mobile-nav__add"
        onClick={onAdd}
        aria-label={tr("navAdd", lang)}
      >
        <Plus size={24} strokeWidth={2.1} />
      </button>
      <button
        type="button"
        className={`mobile-nav__item ${view === "fund" ? "is-active" : ""}`}
        onClick={() => onViewChange("fund")}
      >
        <Home size={20} strokeWidth={1.8} />
        <span>{tr("navFund", lang)}</span>
      </button>
      <button
        type="button"
        className={`mobile-nav__item ${view === "monthly" ? "is-active" : ""}`}
        onClick={() => onViewChange("monthly")}
      >
        <Wallet size={20} strokeWidth={1.8} />
        <span>{tr("navMonthly", lang)}</span>
      </button>
    </nav>
  );
}
