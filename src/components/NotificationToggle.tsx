import { useEffect, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import type { Language } from "../types";
import { tr } from "../copy";

type State = "idle" | "on" | "off" | "unsupported";

function urlBase64ToUint8Array(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output.buffer;
}

export function NotificationToggle({ lang, compact = false }: { lang: Language; compact?: boolean }) {
  const [state, setState] = useState<State>("idle");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!("serviceWorker" in navigator) || !("Notification" in window) || !("PushManager" in window)) {
        setState("unsupported");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (!cancelled) setState(subscription ? "on" : "off");
    }
    void check().catch(() => { if (!cancelled) setState("unsupported"); });
    return () => { cancelled = true; };
  }, []);

  async function toggle() {
    if (busy || state === "unsupported") return;
    setBusy(true);
    try {
      if (state === "on") {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        if (subscription) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
          await subscription.unsubscribe();
        }
        setState("off");
      } else {
        if (Notification.permission !== "granted") {
          const permission = await Notification.requestPermission();
          if (permission !== "granted") {
            setState("off");
            setBusy(false);
            return;
          }
        }
        const config = await fetch("/api/push/config").then((response) => response.json());
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(config.publicKey),
        });
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ subscription: subscription.toJSON(), lang }),
        });
        setState("on");
      }
    } catch {
      setState("off");
    }
    setBusy(false);
  }

  const Icon = state === "on" ? Bell : BellOff;
  const label = state === "on"
    ? tr("notifyOn", lang)
    : busy
      ? tr("notifyBusy", lang)
      : state === "unsupported"
        ? tr("notifyUnsupported", lang)
        : state === "off"
          ? tr("notifyEnable", lang)
          : tr("notifyEnable", lang);

  return (
    <button
      type="button"
      className={`notification-toggle ${compact ? "notification-toggle--compact" : ""} ${state === "on" ? "is-on" : ""}`}
      onClick={toggle}
      disabled={busy || state === "unsupported"}
      aria-label={label}
      title={label}
    >
      <Icon size={compact ? 15 : 16} strokeWidth={1.8} />
      <span>{label}</span>
    </button>
  );
}
