import { AlertCircle, Check, Info, WifiOff } from "lucide-react";

export interface ToastData {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

export function Toast({ toast }: { toast: ToastData | null }) {
  if (!toast) return null;
  const Icon = toast.tone === "success" ? Check : toast.tone === "error" ? AlertCircle : Info;
  return (
    <div className={`toast toast--${toast.tone}`} role="status" aria-live="polite" key={toast.id}>
      <span className="toast__icon">
        <Icon size={15} strokeWidth={2.5} />
      </span>
      <span>{toast.message}</span>
      <span className="toast__line" aria-hidden="true" />
    </div>
  );
}

export function ConnectionBadge({ online }: { online: boolean }) {
  if (online) return null;
  return (
    <span className="connection-badge">
      <WifiOff size={12} />
      Offline
    </span>
  );
}
