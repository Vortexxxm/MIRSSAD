import {
  Bus,
  Car,
  Coffee,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  ReceiptText,
  Shirt,
  ShoppingBasket,
  Utensils,
  Wallet,
  Wifi,
  Wrench,
  Zap,
} from "lucide-react";
import type { Transaction } from "../types";

type Category =
  | "rent"
  | "utilities"
  | "groceries"
  | "fuel"
  | "education"
  | "coffee"
  | "health"
  | "internet"
  | "clothing"
  | "food"
  | "maintenance"
  | "gift"
  | "transport"
  | "income"
  | "other";

const keywords: { category: Category; words: string[] }[] = [
  { category: "rent", words: ["كراء", "إيجار", "rent", "lease"] },
  { category: "utilities", words: ["ماء", "كهرب", "فاتورة", "utilities", "electric", "water", "bill"] },
  { category: "groceries", words: ["تسوق", "خضر", "فواكه", "مشتريات", "سوق", "grocery", "groceries", "shopping"] },
  { category: "fuel", words: ["وقود", "سيارة", "fuel", "gas", "car"] },
  { category: "education", words: ["دراس", "مدرس", "كتب", "school", "education", "books", "tuition"] },
  { category: "coffee", words: ["قهوة", "مقهى", "coffee", "café", "cafe"] },
  { category: "health", words: ["صيدل", "دواء", "طبيب", "pharmacy", "doctor", "health"] },
  { category: "internet", words: ["إنترنت", "انترنت", "internet", "wifi"] },
  { category: "clothing", words: ["ملابس", "أحذية", "clothes", "clothing", "shoes"] },
  { category: "food", words: ["عشاء", "غداء", "مطعم", "dinner", "lunch", "restaurant"] },
  { category: "maintenance", words: ["صيانة", "إصلاح", "maintenance", "repair"] },
  { category: "gift", words: ["هدية", "gift"] },
  { category: "transport", words: ["مواصلات", "تنقل", "حافلة", "transport", "bus", "commute"] },
];

export function categoryFor(transaction: Transaction): Category {
  if (transaction.type === "income") return "income";
  const text = `${transaction.noteAr} ${transaction.noteEn}`.toLowerCase();
  for (const item of keywords) {
    if (item.words.some((word) => text.includes(word.toLowerCase()))) return item.category;
  }
  return "other";
}

const iconMap = {
  rent: Home,
  utilities: Zap,
  groceries: ShoppingBasket,
  fuel: Car,
  education: GraduationCap,
  coffee: Coffee,
  health: HeartPulse,
  internet: Wifi,
  clothing: Shirt,
  food: Utensils,
  maintenance: Wrench,
  gift: Gift,
  transport: Bus,
  income: Wallet,
  other: ReceiptText,
};

export function CategoryIcon({ transaction, size = 18 }: { transaction: Transaction; size?: number }) {
  const Icon = iconMap[categoryFor(transaction)];
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}
