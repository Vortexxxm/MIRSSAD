import { ArrowUpRight, Home, LayoutGrid, LogOut, Plus, ReceiptText, Sparkles, Wallet } from "lucide-react";
import type { Language, Member, View } from "../types";
import { BrandLockup } from "./Logo";
import { Avatar } from "./Avatar";
import { LanguageToggle } from "./LanguageToggle";
import { NotificationToggle } from "./NotificationToggle";
import { SoundToggle } from "./SoundToggle";
import { copy, tr } from "../copy";

export function Sidebar({
  member,
  lang,
  view,
  onViewChange,
  onAdd,
  onLogout,
  onLanguageChange,
}: {
  member: Member;
  lang: Language;
  view: View;
  onViewChange: (view: View) => void;
  onAdd: () => void;
  onLogout: () => void;
  onLanguageChange: (lang: Language) => void;
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <BrandLockup lang={lang} />
        <span className="sidebar__family-line">
          <span />
          {lang === "ar" ? "سجل خاص بالعائلة" : "PRIVATE FAMILY LEDGER"}
        </span>
      </div>

      <nav className="sidebar__nav" aria-label={tr("navFamily", lang)}>
        <span className="sidebar__nav-label">{lang === "ar" ? "مساحة العائلة" : "FAMILY SPACE"}</span>
        <button
          type="button"
          className={`nav-item ${view === "overview" ? "is-active" : ""}`}
          onClick={() => onViewChange("overview")}
        >
          <span className="nav-item__icon">
            <LayoutGrid size={19} strokeWidth={1.8} />
          </span>
          <span className="nav-item__copy">
            <span>{tr("navOverview", lang)}</span>
            <small>{lang === "ar" ? "Overview" : "نظرة عامة"}</small>
          </span>
          <span className="nav-item__active-dot" />
        </button>
        <button
          type="button"
          className={`nav-item ${view === "transactions" ? "is-active" : ""}`}
          onClick={() => onViewChange("transactions")}
        >
          <span className="nav-item__icon">
            <ReceiptText size={19} strokeWidth={1.8} />
          </span>
          <span className="nav-item__copy">
            <span>{tr("navTransactions", lang)}</span>
            <small>{lang === "ar" ? "Transactions" : "الحركات المالية"}</small>
          </span>
          <span className="nav-item__active-dot" />
        </button>
        <button
          type="button"
          className={`nav-item ${view === "fund" ? "is-active" : ""}`}
          onClick={() => onViewChange("fund")}
        >
          <span className="nav-item__icon"><Home size={19} strokeWidth={1.8} /></span>
          <span className="nav-item__copy">
            <span>{tr("navFund", lang)}</span>
            <small>{lang === "ar" ? "House fund" : "صندوق المنزل"}</small>
          </span>
          <span className="nav-item__active-dot" />
        </button>
        <button
          type="button"
          className={`nav-item ${view === "monthly" ? "is-active" : ""}`}
          onClick={() => onViewChange("monthly")}
        >
          <span className="nav-item__icon"><Wallet size={19} strokeWidth={1.8} /></span>
          <span className="nav-item__copy">
            <span>{tr("navMonthly", lang)}</span>
            <small>{lang === "ar" ? "Monthly money" : "مال الشهر"}</small>
          </span>
          <span className="nav-item__active-dot" />
        </button>
      </nav>

      <div className="sidebar__insight">
        <span className="sidebar__insight-icon">
          <Sparkles size={16} strokeWidth={1.8} />
        </span>
        <div>
          <strong>{lang === "ar" ? "وضوح، لا تعقيد." : "Clarity, not clutter."}</strong>
          <p>
            {lang === "ar"
              ? "كل حركة موثقة باسم صاحبها، لجميع أفراد العائلة."
              : "Every entry is attributed, for the whole family to see."}
          </p>
        </div>
        <span className="sidebar__insight-arrow" aria-hidden="true">
          <ArrowUpRight size={14} />
        </span>
      </div>

      <button type="button" className="sidebar__add" onClick={onAdd}>
        <span className="sidebar__add-icon">
          <Plus size={18} strokeWidth={2.2} />
        </span>
        <span>
          <strong>{tr("navAdd", lang)}</strong>
          <small>{lang === "ar" ? "Add transaction" : "إضافة حركة"}</small>
        </span>
      </button>

      <div className="sidebar__bottom">
        <NotificationToggle lang={lang} compact />
        <SoundToggle lang={lang} compact />
        <LanguageToggle lang={lang} onChange={onLanguageChange} compact />
        <div className="sidebar-profile">
          <Avatar member={member} size="md" />
          <div className="sidebar-profile__copy">
            <strong>{lang === "ar" ? member.nameAr : member.nameEn}</strong>
            <span>
              <i className="status-dot status-dot--small" />
              {tr("navSignedIn", lang)}
            </span>
          </div>
          <button
            type="button"
            className="icon-button icon-button--quiet"
            onClick={onLogout}
            title={tr("navSignout", lang)}
            aria-label={tr("navSignout", lang)}
          >
            <LogOut size={17} strokeWidth={1.8} />
          </button>
        </div>
        <span className="sidebar__footer">{copy.brandSub[lang]} · {new Date().getFullYear()}</span>
      </div>
    </aside>
  );
}
