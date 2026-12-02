import { useCallback, useEffect, useRef, useState } from "react";
import { FAMILY_MEMBERS, type FamilyFlow, type FundSettings, type Language, type Member, type Transaction, type TransactionType, type View } from "./types";
import { ApiError, addFlow, addTransaction, getFund, getHealth, getPool, getSession, getTransactions, login, logout, updateFundSettings } from "./lib/api";
import { AuthScreen } from "./components/AuthScreen";
import { Sidebar } from "./components/Sidebar";
import { MobileHeader, MobileNav } from "./components/MobileChrome";
import { OverviewPage } from "./components/OverviewPage";
import { TransactionsPage } from "./components/TransactionsPage";
import { TransactionModal } from "./components/TransactionModal";
import { MoneyModal } from "./components/MoneyModal";
import { FundPage } from "./components/FundPage";
import { MonthlyPage } from "./components/MonthlyPage";
import { Toast, type ToastData } from "./components/Toast";
import { LogoMark } from "./components/Logo";
import { tr } from "./copy";
import { dateKey, monthKey, parseDateKey, sortTransactions } from "./format";
import { isSoundEnabled, playSound, primeSound } from "./lib/sound";

type Status = "booting" | "signedOut" | "signedIn";

function newRequestId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getInitialLanguage(): Language {
  const stored = window.localStorage.getItem("mirssad_lang");
  return stored === "en" ? "en" : "ar";
}

function BootScreen({ lang }: { lang: Language }) {
  return (
    <div className="boot-screen">
      <div className="boot-screen__grain" aria-hidden="true" />
      <div className="boot-orbit boot-orbit--one" aria-hidden="true" />
      <div className="boot-orbit boot-orbit--two" aria-hidden="true" />
      <div className="boot-content">
        <LogoMark size={62} />
        <div className="boot-wordmark">
          <strong>{lang === "ar" ? "ميزانية عائلة مرصاد" : "Mirssad Family Budget"}</strong>
          <span>{lang === "ar" ? "MIRSSAD FAMILY BUDGET" : "ميزانية عائلة مرصاد"}</span>
        </div>
        <div className="boot-loader" aria-hidden="true">
          <span />
        </div>
        <p>{tr("loadingLedger", lang)}</p>
      </div>
      <span className="boot-footer">PRIVATE FAMILY LEDGER · {new Date().getFullYear()}</span>
    </div>
  );
}

export default function App() {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const [status, setStatus] = useState<Status>("booting");
  const [member, setMember] = useState<Member | null>(null);
  const [members, setMembers] = useState<Member[]>(FAMILY_MEMBERS);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [view, setView] = useState<View>("overview");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0);
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [moneyModalOpen, setMoneyModalOpen] = useState(false);
  const [moneyPreset, setMoneyPreset] = useState<"monthly" | "fund">("monthly");
  const [fund, setFund] = useState<{ settings: FundSettings; collected: number; remaining: number; progress: number; thisMonth: number; flows: FamilyFlow[] } | null>(null);
  const [pool, setPool] = useState<Awaited<ReturnType<typeof getPool>> | null>(null);
  const [newFlowId, setNewFlowId] = useState<string | null>(null);
  const [storagePersistent, setStoragePersistent] = useState<boolean | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [newTransactionId, setNewTransactionId] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const newIdTimer = useRef<number | null>(null);
  const newFlowTimer = useRef<number | null>(null);
  const pendingSaveIds = useRef<Record<string, { signature: string; requestId: string }>>({});

  const showToast = useCallback((message: string, tone: ToastData["tone"] = "success") => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    if (tone === "success") playSound("success");
    else if (tone === "error") playSound("error");
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const markNew = useCallback((id: string) => {
    if (newIdTimer.current) window.clearTimeout(newIdTimer.current);
    setNewTransactionId(id);
    newIdTimer.current = window.setTimeout(() => setNewTransactionId(null), 3000);
  }, []);

  const markNewFlow = useCallback((id: string) => {
    if (newFlowTimer.current) window.clearTimeout(newFlowTimer.current);
    setNewFlowId(id);
    newFlowTimer.current = window.setTimeout(() => setNewFlowId(null), 3000);
  }, []);

  const endSession = useCallback(() => {
    setMember(null);
    setTransactions([]);
    setFund(null);
    setPool(null);
    setNewFlowId(null);
    setModalOpen(false);
    setMoneyModalOpen(false);
    setView("overview");
    setStatus("signedOut");
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    window.localStorage.setItem("mirssad_lang", lang);
  }, [lang]);

  useEffect(() => {
    let lastTap = 0;
    function handlePointerDown(event: PointerEvent) {
      if (!isSoundEnabled() || event.button !== 0) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest<HTMLElement>("button, a, [role='button'], .member-option");
      if (!control) return;
      if (control.closest("[data-sound='off']")) return;
      if (control instanceof HTMLButtonElement && control.disabled) return;
      if (control.getAttribute("aria-disabled") === "true") return;
      const now = performance.now();
      if (now - lastTap < 45) return;
      lastTap = now;
      playSound("tap");
    }
    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Enter" || event.key === " ") primeSound();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getHealth()
      .then((result) => {
        if (!cancelled) setStoragePersistent(result.persistent !== false);
      })
      .catch(() => {
        // Keep the neutral state when health cannot be reached.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        const result = await getSession();
        if (cancelled) return;
        setMember(result.member);
        setMembers(result.members?.length ? result.members : FAMILY_MEMBERS);
        try {
          const ledger = await getTransactions();
          if (!cancelled) setTransactions(sortTransactions(ledger.transactions));
        } catch (errorValue) {
          if (errorValue instanceof ApiError && errorValue.status === 401) {
            if (!cancelled) setStatus("signedOut");
            return;
          }
        }
        try {
          const [fundResult, poolResult] = await Promise.all([getFund(), getPool(monthKey(month))]);
          if (!cancelled) {
            setFund(fundResult);
            setPool(poolResult);
          }
        } catch {
          // The fund panels stay in their neutral state until the next sync.
        }
        if (!cancelled) setStatus("signedIn");
      } catch {
        if (!cancelled) setStatus("signedOut");
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      if (newIdTimer.current) window.clearTimeout(newIdTimer.current);
      if (newFlowTimer.current) window.clearTimeout(newFlowTimer.current);
    };
  }, []);

  useEffect(() => {
    if (status !== "signedIn" || !member) return;
    let disposed = false;
    const eventSource = new EventSource("/api/events");

    function handleTransaction(event: MessageEvent) {
      try {
        const payload = JSON.parse(event.data) as { transaction: Transaction; by: string };
        if (disposed || !payload?.transaction) return;
        setTransactions((previous) => {
          if (previous.some((item) => item.id === payload.transaction.id)) return previous;
          return sortTransactions([payload.transaction, ...previous]);
        });
        markNew(payload.transaction.id);
        if (payload.by !== member?.id) {
          const actor = members.find((item) => item.id === payload.by);
          const name = actor ? (lang === "ar" ? actor.nameAr : actor.nameEn) : "";
          showToast(tr("toastAddedBy", lang).replace("{{name}}", name), "info");
        }
      } catch {
        // Ignore malformed events; the next sync will reconcile the ledger.
      }
    }

    function handleFlow(event: MessageEvent) {
      try {
        const payload = JSON.parse(event.data) as { flow: FamilyFlow; by: string };
        if (disposed || !payload?.flow) return;
        markNewFlow(payload.flow.id);
        void getFund().then((next) => { if (!disposed) setFund(next); }).catch(() => {});
        void getPool(monthKey(month)).then((next) => { if (!disposed) setPool(next); }).catch(() => {});
        if (payload.by !== member?.id) {
          const actor = members.find((item) => item.id === payload.by);
          const name = actor ? (lang === "ar" ? actor.nameAr : actor.nameEn) : "";
          showToast(tr("flowSavedBy", lang).replace("{{name}}", name), "info");
        }
      } catch {
        // Malformed events are reconciled by the next sync.
      }
    }

    function handleFund() {
      if (disposed) return;
      void getFund().then((next) => { if (!disposed) setFund(next); }).catch(() => {});
    }

    eventSource.addEventListener("transaction", handleTransaction as EventListener);
    eventSource.addEventListener("flow", handleFlow as EventListener);
    eventSource.addEventListener("fund", handleFund as EventListener);
    return () => {
      disposed = true;
      eventSource.removeEventListener("transaction", handleTransaction as EventListener);
      eventSource.removeEventListener("flow", handleFlow as EventListener);
      eventSource.removeEventListener("fund", handleFund as EventListener);
      eventSource.close();
    };
  }, [status, member, members, lang, month, markNew, markNewFlow, showToast]);

  useEffect(() => {
    if (status !== "signedIn" || !member) return;
    let refreshing = false;

    async function refreshLedger() {
      if (refreshing || document.visibilityState === "hidden") return;
      refreshing = true;
      try {
        const ledger = await getTransactions();
        setTransactions(sortTransactions(ledger.transactions));
        const [fundResult, poolResult] = await Promise.all([getFund(), getPool(monthKey(month))]);
        setFund(fundResult);
        setPool(poolResult);
      } catch (errorValue) {
        if (errorValue instanceof ApiError && errorValue.status === 401) endSession();
      } finally {
        refreshing = false;
      }
    }

    function handleFocus() {
      void refreshLedger();
    }

    const interval = window.setInterval(() => void refreshLedger(), 20000);
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleFocus);
    };
  }, [status, member, month, endSession]);

  useEffect(() => {
    if (status !== "signedIn" || !member) return;
    let cancelled = false;
    void getPool(monthKey(month))
      .then((next) => { if (!cancelled) setPool(next); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [status, member, month, transactions]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  async function handleLogin(memberId: string, password: string) {
    const result = await login(memberId, password);
    setMembers(result.members?.length ? result.members : FAMILY_MEMBERS);
    setMember(result.member);
    try {
      const ledger = await getTransactions();
      setTransactions(sortTransactions(ledger.transactions));
    } catch {
      setTransactions([]);
    }
    try {
      const [fundResult, poolResult] = await Promise.all([getFund(), getPool(monthKey(month))]);
      setFund(fundResult);
      setPool(poolResult);
    } catch {
      setFund(null);
      setPool(null);
    }
    setToast(null);
    setStatus("signedIn");
    setView("overview");
    playSound("success");
  }

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Local sign-out still completes if the network is unavailable.
    }
    endSession();
    showToast(tr("toastSignedOut", lang), "info");
  }

  async function handleSave(payload: {
    memberId: string;
    type: TransactionType;
    amount: number;
    date: string;
    note: string;
  }) {
    const signature = JSON.stringify(payload);
    const pending = pendingSaveIds.current.transaction;
    const requestId = pending?.signature === signature ? pending.requestId : newRequestId();
    pendingSaveIds.current.transaction = { signature, requestId };
    try {
      const { transaction } = await addTransaction({ ...payload, requestId });
      delete pendingSaveIds.current.transaction;
      setTransactions((previous) => {
        if (previous.some((item) => item.id === transaction.id)) return previous;
        return sortTransactions([transaction, ...previous]);
      });
      markNew(transaction.id);
      setMonth(new Date(parseInt(transaction.date.slice(0, 4), 10), parseInt(transaction.date.slice(5, 7), 10) - 1, 1, 12));
      showToast(tr(payload.type === "income" ? "modalIncomeSaved" : "modalExpenseSaved", lang), "success");
    } catch (errorValue) {
      if (errorValue instanceof ApiError && errorValue.status === 401) {
        endSession();
        showToast(tr("toastSession", lang), "error");
      } else {
        playSound("error");
      }
      throw errorValue;
    }
  }

  async function handleSaveSettings(settings: FundSettings) {
    try {
      await updateFundSettings(settings);
      const next = await getFund();
      setFund(next);
      showToast(tr("fundGoalSaved", lang), "success");
    } catch (errorValue) {
      if (errorValue instanceof ApiError && errorValue.status === 401) endSession();
      else playSound("error");
      throw errorValue;
    }
  }

  async function handleSaveFlow(payload: {
    kind: "contribution" | "withdrawal";
    destination: "fund" | "monthly";
    memberId: string;
    amount: number;
    date: string;
    note: string;
  }) {
    const signature = JSON.stringify(payload);
    const pending = pendingSaveIds.current.flow;
    const requestId = pending?.signature === signature ? pending.requestId : newRequestId();
    pendingSaveIds.current.flow = { signature, requestId };
    try {
      const { flow } = await addFlow({ ...payload, requestId });
      delete pendingSaveIds.current.flow;
      markNewFlow(flow.id);
      const flowMonth = new Date(parseDateKey(flow.date));
      setMonth(new Date(flowMonth.getFullYear(), flowMonth.getMonth(), 1, 12));
      const [fundResult, poolResult] = await Promise.all([getFund(), getPool(monthKey(flowMonth))]);
      setFund(fundResult);
      setPool(poolResult);
      showToast(tr(payload.kind === "contribution" ? "monthlySavedContribution" : "monthlySavedWithdrawal", lang), "success");
    } catch (errorValue) {
      if (errorValue instanceof ApiError && errorValue.status === 401) endSession();
      else playSound("error");
      throw errorValue;
    }
  }

  function changeView(nextView: View) {
    setView(nextView);
  }

  const fundData = fund || {
    settings: { goal: 450000, monthlyTarget: 22000, collectedBase: 0 },
    collected: 0,
    remaining: 450000,
    progress: 0,
    thisMonth: 0,
    flows: [],
  };

  if (status === "booting") {
    return <BootScreen lang={lang} />;
  }

  if (status === "signedOut" || !member) {
    return (
      <>
        <AuthScreen lang={lang} onLanguageChange={setLang} onLogin={handleLogin} />
        <Toast toast={toast} />
      </>
    );
  }

  return (
    <div className="app-shell">
      <div className="app-ambient" aria-hidden="true">
        <span className="app-ambient__orb app-ambient__orb--gold" />
        <span className="app-ambient__orb app-ambient__orb--sage" />
        <span className="app-ambient__orb app-ambient__orb--clay" />
      </div>
      <Sidebar
        member={member}
        lang={lang}
        view={view}
        onViewChange={changeView}
        onAdd={() => setModalOpen(true)}
        onLogout={handleLogout}
        onLanguageChange={setLang}
      />

      <div className="app-main">
        <MobileHeader
          member={member}
          lang={lang}
          onLogout={handleLogout}
          onLanguageChange={setLang}
        />

        <main className="app-content" id="main-content">
          {storagePersistent === false ? (
            <div className="storage-banner" role="status">
              <span className="storage-banner__title">{tr("storageBannerTitle", lang)}</span>
              <span className="storage-banner__body">{tr("storageBannerBody", lang)}</span>
            </div>
          ) : null}
          <div className="page-transition" key={view}>
            {view === "overview" ? (
              <OverviewPage
                member={member}
                members={members}
                lang={lang}
                month={month}
                transactions={transactions}
                newTransactionId={newTransactionId}
                onMonthChange={setMonth}
                onAdd={() => setModalOpen(true)}
                onViewChange={changeView}
                fund={fundData}
              />
            ) : view === "transactions" ? (
              <TransactionsPage
                member={member}
                members={members}
                lang={lang}
                month={month}
                transactions={transactions}
                newTransactionId={newTransactionId}
                onMonthChange={setMonth}
                onAdd={() => setModalOpen(true)}
              />
            ) : view === "fund" ? (
              <FundPage
                fund={fundData}
                member={member}
                members={members}
                lang={lang}
                onSaveSettings={handleSaveSettings}
                onAddContribution={() => { setMoneyPreset("fund"); setMoneyModalOpen(true); }}
              />
            ) : (
              <MonthlyPage
                lang={lang}
                member={member}
                members={members}
                month={month}
                pool={pool}
                newFlowId={newFlowId}
                onMonthChange={setMonth}
                onAdd={() => { setMoneyPreset("monthly"); setMoneyModalOpen(true); }}
              />
            )}
          </div>
        </main>

        <MobileNav lang={lang} view={view} onViewChange={changeView} onAdd={() => setModalOpen(true)} />
      </div>

      <TransactionModal
        open={modalOpen}
        lang={lang}
        member={member}
        members={members}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
      />
      <MoneyModal
        open={moneyModalOpen}
        lang={lang}
        member={member}
        members={members}
        initialDestination={moneyPreset}
        onClose={() => setMoneyModalOpen(false)}
        onSave={handleSaveFlow}
      />
      <Toast toast={toast} />
    </div>
  );
}
