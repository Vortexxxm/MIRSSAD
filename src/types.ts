export type Language = "ar" | "en";
export type TransactionType = "expense" | "income";
export type MemberTone = "olive" | "terracotta" | "sand" | "plum" | "rose";

export interface Member {
  id: string;
  nameAr: string;
  nameEn: string;
  tone: MemberTone;
}

export interface Transaction {
  id: string;
  memberId: string;
  type: TransactionType;
  amount: number;
  date: string;
  noteAr: string;
  noteEn: string;
  createdAt: string;
}

export type View = "overview" | "transactions" | "fund" | "monthly";

export type FlowKind = "contribution" | "withdrawal";
export type FlowDestination = "fund" | "monthly";

export interface FamilyFlow {
  id: string;
  kind: FlowKind;
  destination: FlowDestination;
  memberId: string;
  amount: number;
  date: string;
  note: string;
  createdAt: string;
}

export interface FundSettings {
  goal: number;
  monthlyTarget: number;
  collectedBase: number;
}

export interface FundSummary {
  settings: FundSettings;
  collected: number;
  remaining: number;
  progress: number;
  thisMonth: number;
  flows: FamilyFlow[];
}

export interface MonthlySummary {
  contributions: number;
  income: number;
  expenses: number;
  withdrawals: number;
  available: number;
  flows: FamilyFlow[];
}

export const FAMILY_MEMBERS: Member[] = [
  { id: "ahmed", nameAr: "أحمد", nameEn: "Ahmed", tone: "olive" },
  { id: "youness", nameAr: "يونس", nameEn: "Youness", tone: "terracotta" },
  { id: "ayoub", nameAr: "أيوب", nameEn: "Ayoub", tone: "sand" },
  { id: "hamza", nameAr: "حمزة", nameEn: "Hamza", tone: "plum" },
  { id: "fatiha", nameAr: "فتيحة", nameEn: "Fatiha", tone: "rose" },
];

export const collator = new Intl.Collator("en");
