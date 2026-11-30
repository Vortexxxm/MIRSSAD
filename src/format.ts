import type { Language, Transaction } from "./types";
import { monthNames, weekdayNames } from "./copy";

const numberFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

const numberFormatterWithDecimals = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  return numberFormatter.format(Math.abs(Math.round(value * 100) / 100));
}

export function formatAmount(value: number, withDecimals = false): string {
  return (withDecimals ? numberFormatterWithDecimals : numberFormatter).format(
    Math.abs(Math.round(value * 100) / 100),
  );
}

export function formatCurrency(value: number, language: Language, showCurrency = true): string {
  const amount = formatAmount(value);
  if (!showCurrency) return amount;
  return `${amount} ${language === "ar" ? "درهم" : "DH"}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}

export function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(date: Date, lang: Language): string {
  return `${monthNames[lang][date.getMonth()]} ${date.getFullYear()}`;
}

export function monthLabelShort(date: Date, lang: Language): string {
  return monthNames[lang][date.getMonth()];
}

export function fullDateLabel(key: string, lang: Language): string {
  const date = parseDateKey(key);
  return `${weekdayNames[lang][date.getDay()]}، ${date.getDate()} ${monthNames[lang][date.getMonth()]} ${date.getFullYear()}`.replace(
    "،",
    lang === "ar" ? "،" : ",",
  );
}

export function dateHeaderLabel(key: string, lang: Language, todayKey: string, yesterdayKey: string): string {
  if (key === todayKey) return lang === "ar" ? "اليوم" : "Today";
  if (key === yesterdayKey) return lang === "ar" ? "أمس" : "Yesterday";
  const date = parseDateKey(key);
  const weekday = weekdayNames[lang][date.getDay()];
  const month = monthNames[lang][date.getMonth()];
  return lang === "ar"
    ? `${weekday}، ${date.getDate()} ${month}`
    : `${weekday}, ${month} ${date.getDate()}`;
}

export function longTodayLabel(lang: Language): string {
  const now = new Date();
  return lang === "ar"
    ? `${weekdayNames.ar[now.getDay()]}، ${now.getDate()} ${monthNames.ar[now.getMonth()]} ${now.getFullYear()}`
    : `${weekdayNames.en[now.getDay()]}, ${monthNames.en[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
}

export function relativeDay(key: string, lang: Language): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (key === dateKey(today)) return lang === "ar" ? "اليوم" : "Today";
  if (key === dateKey(yesterday)) return lang === "ar" ? "أمس" : "Yesterday";
  const date = parseDateKey(key);
  const month = monthNames[lang][date.getMonth()];
  return lang === "ar" ? `${date.getDate()} ${month}` : `${month} ${date.getDate()}`;
}

export function sameMonth(dateString: string, month: Date): boolean {
  const date = parseDateKey(dateString);
  return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
}

export function getMonthTransactions(transactions: Transaction[], month: Date): Transaction[] {
  return transactions.filter((transaction) => sameMonth(transaction.date, month));
}

export function sortTransactions(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    return dateCompare !== 0 ? dateCompare : b.createdAt.localeCompare(a.createdAt);
  });
}

export function sumByType(transactions: Transaction[]): { income: number; expense: number; balance: number } {
  let income = 0;
  let expense = 0;
  for (const transaction of transactions) {
    if (transaction.type === "income") income += transaction.amount;
    else expense += transaction.amount;
  }
  return { income, expense, balance: income - expense };
}

export function getDaysInMonth(month: Date): number {
  return new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1, 12, 0, 0);
}

export function getInitials(name: string): string {
  return name.slice(0, 1);
}

export function noteFor(transaction: Transaction, lang: Language): string {
  const preferred = lang === "ar" ? transaction.noteAr : transaction.noteEn;
  const fallback = lang === "ar" ? transaction.noteEn : transaction.noteAr;
  return preferred?.trim() || fallback?.trim() || (lang === "ar" ? "حركة مالية" : "Transaction");
}

export function greetingFor(date = new Date()): "morning" | "afternoon" {
  return date.getHours() < 17 ? "morning" : "afternoon";
}

export function pctChange(current: number, previous: number): number | null {
  if (!previous) return current ? null : 0;
  return ((current - previous) / Math.abs(previous)) * 100;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
