import type {
  FamilyFlow,
  FlowDestination,
  FlowKind,
  FundSettings,
  FundSummary,
  Member,
  MonthlySummary,
  Transaction,
  TransactionType,
} from "../types";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, status: number) {
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", 0);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload?.error || "REQUEST_FAILED", response.status);
  }
  return payload as T;
}

export async function login(memberId: string, password: string): Promise<{ member: Member; members: Member[] }> {
  return request("/api/login", {
    method: "POST",
    body: JSON.stringify({ memberId, password }),
  });
}

export async function logout(): Promise<void> {
  await request("/api/logout", { method: "POST" });
}

export async function getSession(): Promise<{ member: Member; members: Member[] }> {
  return request("/api/session");
}

export async function getHealth(): Promise<{ ok: boolean; storage: "supabase" | "github" | "file"; persistent: boolean }> {
  return request("/api/health");
}

export async function getTransactions(): Promise<{ transactions: Transaction[] }> {
  return request("/api/transactions");
}

export async function addTransaction(payload: {
  memberId: string;
  type: TransactionType;
  amount: number;
  date: string;
  note: string;
  requestId?: string;
}): Promise<{ transaction: Transaction }> {
  return request("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getFund(): Promise<FundSummary> {
  return request("/api/fund");
}

export async function updateFundSettings(settings: FundSettings): Promise<{ settings: FundSettings }> {
  return request("/api/fund/settings", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

export async function getPool(month: string): Promise<MonthlySummary> {
  return request(`/api/pool?month=${encodeURIComponent(month)}`);
}

export async function addFlow(payload: {
  kind: FlowKind;
  destination: FlowDestination;
  memberId: string;
  amount: number;
  date: string;
  note: string;
  requestId?: string;
}): Promise<{ flow: FamilyFlow }> {
  return request("/api/pool", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
