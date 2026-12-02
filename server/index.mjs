import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import webpush from "web-push";

import { createClient } from "@supabase/supabase-js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DATA_DIR = process.env.MIRSSAD_DATA_DIR || path.join(ROOT, "server", "data");
const DATA_FILE = path.join(DATA_DIR, "ledger.json");
const DIST_DIR = path.join(ROOT, "dist");

const PORT = Number(process.env.PORT || 3001);
const SHARED_PASSWORD = process.env.FAMILY_PASSWORD || "mirssad";
const COOKIE_NAME = "mirssad_session";
const SESSION_DAYS = 180;
const IS_VERCEL = Boolean(process.env.VERCEL || process.env.VERCEL_ENV);
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || "";
const GITHUB_REPO = process.env.GITHUB_REPO || "";
const GITHUB_DATA_PATH = process.env.GITHUB_DATA_PATH || "server/data/ledger.json";
const GITHUB_BRANCH = process.env.GITHUB_BRANCH || "";
const REMOTE_ENABLED = IS_VERCEL && Boolean(GITHUB_TOKEN && GITHUB_REPO);
const SUPABASE_URL = process.env.SUPABASE_URL || "";
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SUPABASE_ENABLED = Boolean(SUPABASE_URL && SUPABASE_SERVICE_KEY);
const supabase = SUPABASE_ENABLED
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, { auth: { persistSession: false } })
  : null;
let remoteSha = null;

function withTimeout(promise, milliseconds, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out`)), milliseconds);
    Promise.resolve(promise).then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

function githubHeaders() {
  return {
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
}

function githubUrl() {
  const path = GITHUB_DATA_PATH.split("/").map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${GITHUB_REPO}/contents/${path}`;
}

async function readRemoteData() {
  const response = await fetch(githubUrl(), { headers: githubHeaders() });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub read failed: ${response.status}`);
  const payload = await response.json();
  remoteSha = payload.sha;
  return JSON.parse(Buffer.from(payload.content, "base64").toString("utf8"));
}

async function writeRemoteData(value) {
  const url = githubUrl();
  const headers = githubHeaders();
  const body = {
    message: `Update family ledger ${new Date().toISOString()}`,
    content: Buffer.from(JSON.stringify(value, null, 2)).toString("base64"),
  };
  if (GITHUB_BRANCH) body.branch = GITHUB_BRANCH;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (remoteSha) body.sha = remoteSha;
    const response = await fetch(url, { method: "PUT", headers, body: JSON.stringify(body) });
    if (response.ok) {
      const payload = await response.json();
      remoteSha = payload.content?.sha || remoteSha;
      return;
    }
    if (response.status === 409 && attempt === 0) {
      await readRemoteData();
      continue;
    }
    throw new Error(`GitHub write failed: ${response.status}`);
  }
}

const MEMBERS = [
  { id: "ahmed", nameAr: "أحمد", nameEn: "Ahmed", tone: "olive" },
  { id: "youness", nameAr: "يونس", nameEn: "Youness", tone: "terracotta" },
  { id: "ayoub", nameAr: "أيوب", nameEn: "Ayoub", tone: "sand" },
  { id: "hamza", nameAr: "حمزة", nameEn: "Hamza", tone: "plum" },
  { id: "fatiha", nameAr: "فتيحة", nameEn: "Fatiha", tone: "rose" },
];
const MEMBER_IDS = new Set(MEMBERS.map((member) => member.id));
const ADMIN_ID = "youness";

const seedItems = [
  { memberId: "youness", type: "income", amount: 18500, noteAr: "الراتب الشهري", noteEn: "Monthly salary" },
  { memberId: "ahmed", type: "expense", amount: 3800, noteAr: "كراء المنزل", noteEn: "House rent" },
  { memberId: "fatiha", type: "expense", amount: 680, noteAr: "فاتورة الماء والكهرباء", noteEn: "Water and electricity" },
  { memberId: "fatiha", type: "expense", amount: 1240, noteAr: "تسوق الأسبوع", noteEn: "Weekly groceries" },
  { memberId: "ayoub", type: "expense", amount: 280, noteAr: "وقود السيارة", noteEn: "Car fuel" },
  { memberId: "hamza", type: "expense", amount: 540, noteAr: "مستلزمات الدراسة", noteEn: "School supplies" },
  { memberId: "youness", type: "expense", amount: 160, noteAr: "قهوة الصباح", noteEn: "Morning coffee" },
  { memberId: "ayoub", type: "income", amount: 2300, noteAr: "عمل حر إضافي", noteEn: "Freelance work" },
  { memberId: "fatiha", type: "expense", amount: 890, noteAr: "أدوية من الصيدلية", noteEn: "Pharmacy" },
  { memberId: "ahmed", type: "expense", amount: 420, noteAr: "اشتراك الإنترنت", noteEn: "Internet bill" },
  { memberId: "fatiha", type: "expense", amount: 1280, noteAr: "أجهزة منزلية", noteEn: "Home appliance" },
  { memberId: "hamza", type: "expense", amount: 360, noteAr: "خروج عائلي", noteEn: "Family outing" },
  { memberId: "fatiha", type: "expense", amount: 760, noteAr: "ملابس", noteEn: "Clothing" },
  { memberId: "ahmed", type: "expense", amount: 410, noteAr: "مستلزمات المنزل", noteEn: "Home supplies" },
  { memberId: "ahmed", type: "income", amount: 3500, noteAr: "دعم عائلي", noteEn: "Family support" },
  { memberId: "ayoub", type: "expense", amount: 1200, noteAr: "صيانة المطبخ", noteEn: "Kitchen maintenance" },
  { memberId: "hamza", type: "expense", amount: 300, noteAr: "هدية عائلية", noteEn: "Family gift" },
  { memberId: "fatiha", type: "expense", amount: 620, noteAr: "خضر وفواكه", noteEn: "Fruit and vegetables" },
  { memberId: "youness", type: "expense", amount: 145, noteAr: "عشاء عائلي", noteEn: "Family dinner" },
  { memberId: "ayoub", type: "expense", amount: 90, noteAr: "مواصلات", noteEn: "Transport" },
];

const previousSeed = [
  { memberId: "youness", type: "income", amount: 18500, noteAr: "الراتب الشهري", noteEn: "Monthly salary" },
  { memberId: "ahmed", type: "expense", amount: 3800, noteAr: "كراء المنزل", noteEn: "House rent" },
  { memberId: "fatiha", type: "expense", amount: 760, noteAr: "فاتورة الماء والكهرباء", noteEn: "Water and electricity" },
  { memberId: "fatiha", type: "expense", amount: 1410, noteAr: "تسوق الشهر", noteEn: "Monthly groceries" },
  { memberId: "ayoub", type: "expense", amount: 310, noteAr: "وقود السيارة", noteEn: "Car fuel" },
  { memberId: "hamza", type: "expense", amount: 690, noteAr: "كتب ومستلزمات", noteEn: "Books and supplies" },
  { memberId: "youness", type: "expense", amount: 185, noteAr: "مقاهي", noteEn: "Coffee shops" },
  { memberId: "fatiha", type: "expense", amount: 1050, noteAr: "صيدلية وطبيب", noteEn: "Pharmacy and doctor" },
  { memberId: "ahmed", type: "expense", amount: 420, noteAr: "الإنترنت", noteEn: "Internet" },
  { memberId: "fatiha", type: "expense", amount: 870, noteAr: "ملابس وأحذية", noteEn: "Clothes and shoes" },
  { memberId: "hamza", type: "expense", amount: 520, noteAr: "مصاريف مدرسية", noteEn: "School fees" },
  { memberId: "ayoub", type: "income", amount: 1200, noteAr: "مشروع جانبي", noteEn: "Side project" },
  { memberId: "ahmed", type: "expense", amount: 950, noteAr: "صيانة المنزل", noteEn: "Home maintenance" },
  { memberId: "fatiha", type: "expense", amount: 640, noteAr: "مشتريات أسبوعية", noteEn: "Weekly shopping" },
  { memberId: "youness", type: "expense", amount: 220, noteAr: "تنقلات", noteEn: "Commuting" },
];

const previousDays = [1, 2, 4, 5, 7, 8, 10, 12, 13, 15, 17, 19, 21, 24, 27];
const currentDayPattern = [1, 2, 3, 5, 6, 8, 9, 11, 13, 15, 17, 18, 19, 22, 24, 26, 28, 29, 30];

const DEFAULT_FUND = { goal: 450000, monthlyTarget: 22000, collectedBase: 0 };

function buildSeedFlow(now) {
  const items = [];
  const add = (offset, day, kind, destination, memberId, amount, note, index) => {
    const date = toDateKey(monthDate(now.getFullYear(), now.getMonth() + offset, day));
    items.push({
      id: crypto.randomUUID(),
      kind,
      destination,
      memberId,
      amount,
      date,
      note,
      createdAt: new Date(now.getFullYear(), now.getMonth() + offset, day, 10 + (index % 5), (index * 9) % 60, 0).toISOString(),
    });
  };
  for (const offset of [-1, 0]) {
    add(offset, 2, "contribution", "fund", "hamza", 12000, "نصيب العائلة للدار", 0);
    add(offset, 3, "contribution", "fund", "ayoub", 10000, "نصيب العائلة للدار", 1);
    add(offset, 5, "contribution", "monthly", "hamza", 6000, "مال الشهر", 2);
    add(offset, 6, "withdrawal", "monthly", "youness", 2000, "كراء الدار", 3);
    add(offset, 7, "withdrawal", "monthly", "ahmed", 600, "مصروف شخصي", 4);
  }
  return items.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function monthDate(year, monthIndex, day) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  return new Date(year, monthIndex, Math.min(day, daysInMonth), 12, 0, 0);
}

function buildSeedTransactions(now) {
  const items = [];
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();
  const dayLimit = Math.max(now.getDate(), 1);

  currentDayPattern.forEach((day, index) => {
    if (day > dayLimit || !seedItems[index]) return;
    const createdAt = monthDate(currentYear, currentMonth, day);
    createdAt.setHours(8 + (index % 9), (index * 7) % 60, 0, 0);
    items.push({
      id: crypto.randomUUID(),
      ...seedItems[index],
      date: toDateKey(createdAt),
      createdAt: createdAt.toISOString(),
    });
  });

  const previous = new Date(currentYear, currentMonth - 1, 1);
  previousSeed.forEach((item, index) => {
    const createdAt = monthDate(previous.getFullYear(), previous.getMonth(), previousDays[index] || 1);
    createdAt.setHours(9 + (index % 8), (index * 11) % 60, 0, 0);
    items.push({
      id: crypto.randomUUID(),
      ...item,
      date: toDateKey(createdAt),
      createdAt: createdAt.toISOString(),
    });
  });

  return items.sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    return dateCompare !== 0 ? dateCompare : b.createdAt.localeCompare(a.createdAt);
  });
}

function initialData() {
  return {
    version: 3,
    sessionSecret: crypto.randomBytes(32).toString("hex"),
    transactions: [],
    fund: { ...DEFAULT_FUND },
    familyFlow: [],
  };
}

async function readSupabaseData() {
  const [appResult, settingsResult, txResult, flowResult, subResult] = await Promise.all([
    supabase.from("app_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("fund_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("transactions").select("*"),
    supabase.from("family_flow").select("*"),
    supabase.from("push_subscriptions").select("*"),
  ]);
  const errors = [appResult.error, settingsResult.error, txResult.error, flowResult.error, subResult.error].filter(Boolean);
  if (errors.length) throw new Error(errors.map((item) => item.message).join("; "));
  if (!settingsResult.data) return null;
  const app = appResult.data || {};
  return {
    version: 3,
    sessionSecret: app.session_secret || crypto.randomBytes(32).toString("hex"),
    pushKeys: app.push_keys || undefined,
    fund: {
      goal: Number(settingsResult.data.goal),
      monthlyTarget: Number(settingsResult.data.monthly_target),
      collectedBase: Number(settingsResult.data.collected_base || 0),
    },
    transactions: (txResult.data || []).map((row) => ({
      id: row.id,
      memberId: row.member_id,
      type: row.type,
      amount: Number(row.amount),
      date: row.date,
      noteAr: row.note_ar || "",
      noteEn: row.note_en || "",
      createdAt: row.created_at,
    })),
    familyFlow: (flowResult.data || []).map((row) => ({
      id: row.id,
      kind: row.kind,
      destination: row.destination,
      memberId: row.member_id,
      amount: Number(row.amount),
      date: row.date,
      note: row.note || "",
      createdAt: row.created_at,
    })),
    pushSubscriptions: (subResult.data || []).map((row) => ({
      endpoint: row.endpoint,
      keys: row.keys,
      memberId: row.member_id,
      lang: row.lang || "ar",
      createdAt: row.created_at,
    })),
  };
}

async function writeSupabaseData(value) {
  const appError = await supabase.from("app_settings").upsert({
    id: 1,
    session_secret: value.sessionSecret,
    push_keys: value.pushKeys || null,
  });
  if (appError.error) throw new Error(appError.error.message);
  const fundError = await supabase.from("fund_settings").upsert({
    id: 1,
    goal: value.fund.goal,
    monthly_target: value.fund.monthlyTarget,
    collected_base: value.fund.collectedBase || 0,
    updated_at: new Date().toISOString(),
  });
  if (fundError.error) throw new Error(fundError.error.message);
  if (value.transactions?.length) {
    const result = await supabase.from("transactions").upsert(value.transactions.map((row) => ({
      id: row.id,
      member_id: row.memberId,
      type: row.type,
      amount: row.amount,
      date: row.date,
      note_ar: row.noteAr,
      note_en: row.noteEn,
      created_at: row.createdAt,
    })));
    if (result.error) throw new Error(result.error.message);
  }
  if (value.familyFlow?.length) {
    const result = await supabase.from("family_flow").upsert(value.familyFlow.map((row) => ({
      id: row.id,
      kind: row.kind,
      destination: row.destination,
      member_id: row.memberId,
      amount: row.amount,
      date: row.date,
      note: row.note,
      created_at: row.createdAt,
    })));
    if (result.error) throw new Error(result.error.message);
  }
  const existingSubs = await supabase.from("push_subscriptions").select("endpoint");
  if (!existingSubs.error) {
    const wanted = new Set((value.pushSubscriptions || []).map((row) => row.endpoint));
    const stale = (existingSubs.data || []).filter((row) => !wanted.has(row.endpoint)).map((row) => row.endpoint);
    if (stale.length) await supabase.from("push_subscriptions").delete().in("endpoint", stale);
  }
  if (value.pushSubscriptions?.length) {
    const result = await supabase.from("push_subscriptions").upsert(value.pushSubscriptions.map((row) => ({
      endpoint: row.endpoint,
      keys: row.keys,
      member_id: row.memberId,
      lang: row.lang || "ar",
      created_at: row.createdAt || new Date().toISOString(),
    })));
    if (result.error) throw new Error(result.error.message);
  }
}

async function loadData() {
  if (SUPABASE_ENABLED) {
    // Never fall back to a local/empty ledger when Supabase is configured:
    // a transient read failure must not overwrite the shared family ledger.
    const parsed = await withTimeout(readSupabaseData(), 6000, "Supabase read");
    if (!parsed || !Array.isArray(parsed.transactions) || !parsed.sessionSecret) {
      throw new Error("Supabase ledger is incomplete");
    }
    return normalizeData(parsed);
  }
  if (REMOTE_ENABLED) {
    try {
      const parsed = await withTimeout(readRemoteData(), 6000, "GitHub read");
      if (parsed && Array.isArray(parsed.transactions) && parsed.sessionSecret) return normalizeData(parsed);
    } catch (error) {
      console.error("Unable to read GitHub ledger:", error.message);
    }
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (!Array.isArray(parsed.transactions) || !parsed.sessionSecret) throw new Error("Invalid ledger");
    return normalizeData(parsed);
  } catch {
    const fresh = initialData();
    await saveData(fresh);
    return fresh;
  }
}

function normalizeData(parsed) {
  let changed = false;
  if (parsed.version !== 3) {
    parsed.transactions = [];
    parsed.familyFlow = [];
    parsed.version = 3;
    changed = true;
  }
  if (!parsed.fund || !Number.isFinite(Number(parsed.fund.goal)) || !Number.isFinite(Number(parsed.fund.monthlyTarget))) {
    parsed.fund = { ...DEFAULT_FUND };
    changed = true;
  }
  if (!Number.isFinite(Number(parsed.fund.collectedBase))) {
    parsed.fund.collectedBase = 0;
    changed = true;
  }
  if (!Array.isArray(parsed.familyFlow)) {
    parsed.familyFlow = [];
    changed = true;
  }
  if (changed) {
    void saveData(parsed).catch((error) => {
      console.error("Ledger normalization save failed:", error?.message || error);
    });
  }
  return parsed;
}

async function saveData(value) {
  try {
    if (IS_VERCEL && !SUPABASE_ENABLED) {
      // Vercel functions have a read-only bundle and ephemeral instances:
      // without a shared database nothing can be persisted safely.
      const error = new Error("Persistent storage is not configured");
      error.code = "STORAGE_UNAVAILABLE";
      throw error;
    }
    if (SUPABASE_ENABLED) {
      await withTimeout(writeSupabaseData(value), 7000, "Supabase write");
      return;
    }
    if (REMOTE_ENABLED) {
      await withTimeout(writeRemoteData(value), 7000, "GitHub write");
      return;
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const temporary = `${DATA_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2), "utf8");
    fs.renameSync(temporary, DATA_FILE);
  } catch (error) {
    if (error?.code === "STORAGE_UNAVAILABLE") throw error;
    console.error("Storage write failed:", error?.message || error);
    const failure = new Error(error?.message || "Storage write failed");
    failure.code = "STORAGE_WRITE_FAILED";
    failure.cause = error;
    throw failure;
  }
}

function storagePersistent() {
  return !IS_VERCEL || SUPABASE_ENABLED;
}

function sanitizeRequestId(value) {
  const text = String(value || "");
  return /^[a-zA-Z0-9-]{8,64}$/.test(text) ? text : "";
}

function deterministicId(requestId, scope) {
  if (!requestId) return null;
  const hash = crypto.createHash("sha256").update(`mirssad:${scope}:${requestId}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

let data = null;
let initialization = null;
const PUSH_SUBJECT = process.env.VAPID_SUBJECT || "mailto:family@mirssad.local";

async function ensurePushKeys() {
  let changed = false;
  if (!data.pushKeys?.publicKey || !data.pushKeys?.privateKey) {
    const keys = webpush.generateVAPIDKeys();
    data.pushKeys = { publicKey: keys.publicKey, privateKey: keys.privateKey };
    changed = true;
  }
  if (!Array.isArray(data.pushSubscriptions)) {
    data.pushSubscriptions = [];
    changed = true;
  }
  if (changed) {
    if (SUPABASE_ENABLED) {
      await saveData(data);
    } else {
      void saveData(data).catch((error) => {
        console.error("Unable to persist ledger keys:", error?.message || error);
      });
    }
  }
  webpush.setVapidDetails(PUSH_SUBJECT, data.pushKeys.publicKey, data.pushKeys.privateKey);
}

async function initialize() {
  if (SUPABASE_ENABLED) {
    // Vercel can run several function instances concurrently. Always reload
    // the shared ledger so a write made by another instance is never hidden
    // behind this instance's in-memory snapshot.
    data = await withTimeout(loadData(), 9000, "ledger load");
    await ensurePushKeys();
    return data;
  }
  if (initialization) return initialization;
  initialization = (async () => {
    data = await withTimeout(loadData(), 9000, "ledger load");
    await ensurePushKeys();
    return data;
  })();
  return initialization;
}

function pushToFamily(message) {
  if (!data?.pushSubscriptions) return;
  for (const subscription of data.pushSubscriptions) {
    const lang = subscription.lang === "en" ? "en" : "ar";
    const payload = JSON.stringify({
      title: lang === "ar" ? message.titleAr : message.titleEn,
      body: lang === "ar" ? message.bodyAr : message.bodyEn,
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: "mirssad-family-update",
      renotify: true,
      data: { url: message.url || "/" },
    });
    void webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: subscription.keys },
      payload,
    ).catch((error) => {
      if (error.statusCode === 404 || error.statusCode === 410) {
        data.pushSubscriptions = data.pushSubscriptions.filter((item) => item.endpoint !== subscription.endpoint);
        void saveData(data);
      }
    });
  }
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "64kb" }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Cache-Control", "no-store");
  next();
});

function parseCookies(header = "") {
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        return index === -1 ? [part, ""] : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}

function encode(value) {
  return Buffer.from(value).toString("base64url");
}

let cachedSessionKey = "";
function sessionKey() {
  if (cachedSessionKey) return cachedSessionKey;
  if (process.env.SESSION_SECRET) {
    cachedSessionKey = process.env.SESSION_SECRET;
  } else if (IS_VERCEL && !SUPABASE_ENABLED && !REMOTE_ENABLED) {
    // No shared persistent storage on this deployment: derive a stable key from
    // the family password so signed cookies stay valid across function instances.
    cachedSessionKey = crypto.createHash("sha256").update(`mirssad-session:${SHARED_PASSWORD}`).digest("hex");
  } else {
    cachedSessionKey = data.sessionSecret;
  }
  return cachedSessionKey;
}

function signToken(memberId) {
  const payload = encode(JSON.stringify({
    sub: memberId,
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  }));
  const signature = crypto.createHmac("sha256", sessionKey()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = crypto.createHmac("sha256", sessionKey()).update(payload).digest("base64url");
  const provided = Buffer.from(signature);
  const wanted = Buffer.from(expected);
  if (provided.length !== wanted.length || !crypto.timingSafeEqual(provided, wanted)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed.sub || !MEMBER_IDS.has(parsed.sub) || Number(parsed.exp) < Date.now()) return null;
    return MEMBERS.find((member) => member.id === parsed.sub) || null;
  } catch {
    return null;
  }
}

function currentMember(req) {
  const cookieToken = parseCookies(req.headers.cookie)[COOKIE_NAME];
  return verifyToken(cookieToken);
}

function setSessionCookie(req, res, memberId) {
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  const cookie = [
    `${COOKIE_NAME}=${encodeURIComponent(signToken(memberId))}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${SESSION_DAYS * 24 * 60 * 60}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
  res.setHeader("Set-Cookie", cookie);
}

function clearSessionCookie(req, res) {
  const secure = req.secure || req.headers["x-forwarded-proto"] === "https";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`,
  );
}

const eventClients = new Set();

function broadcast(eventName, payload) {
  const message = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of eventClients) {
    try {
      client.write(message);
    } catch {
      eventClients.delete(client);
    }
  }
}

const loginAttempts = new Map();
function allowedAttempt(ip) {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.startedAt > windowMs) {
    loginAttempts.set(ip, { count: 1, startedAt: now });
    return true;
  }
  entry.count += 1;
  return entry.count <= 40;
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    storage: SUPABASE_ENABLED ? "supabase" : REMOTE_ENABLED ? "github" : "file",
    persistent: storagePersistent(),
  });
});

app.get("/api/push/config", (req, res) => {
  if (!requireMember(req, res)) return;
  res.json({ publicKey: data.pushKeys.publicKey, enabled: data.pushSubscriptions.length > 0 });
});

app.post("/api/push/subscribe", async (req, res) => {
  const member = requireMember(req, res);
  if (!member) return;
  const subscription = req.body?.subscription;
  if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    return res.status(400).json({ error: "INVALID_SUBSCRIPTION" });
  }
  const record = {
    endpoint: subscription.endpoint,
    keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    memberId: member.id,
    lang: req.body?.lang === "en" ? "en" : "ar",
  };
  const existing = data.pushSubscriptions.findIndex((item) => item.endpoint === record.endpoint);
  const nextSubscriptions = [...data.pushSubscriptions];
  if (existing >= 0) nextSubscriptions[existing] = { ...nextSubscriptions[existing], ...record };
  else nextSubscriptions.push(record);
  await saveData({ ...data, pushSubscriptions: nextSubscriptions });
  data.pushSubscriptions = nextSubscriptions;
  res.json({ ok: true });
});

app.delete("/api/push/subscribe", async (req, res) => {
  if (!requireMember(req, res)) return;
  const endpoint = String(req.body?.endpoint || "");
  const nextSubscriptions = data.pushSubscriptions.filter((item) => item.endpoint !== endpoint);
  await saveData({ ...data, pushSubscriptions: nextSubscriptions });
  data.pushSubscriptions = nextSubscriptions;
  res.json({ ok: true });
});

app.get("/api/members", (_req, res) => {
  res.json({ members: MEMBERS });
});

app.post("/api/login", (req, res) => {
  const ip = req.ip || "unknown";
  if (!allowedAttempt(ip)) {
    return res.status(429).json({ error: "TOO_MANY_ATTEMPTS" });
  }
  const memberId = String(req.body?.memberId || "");
  const password = String(req.body?.password || "");
  if (!MEMBER_IDS.has(memberId)) {
    return res.status(400).json({ error: "INVALID_MEMBER" });
  }
  const expected = Buffer.from(SHARED_PASSWORD.toLowerCase());
  const supplied = Buffer.from(password.toLowerCase());
  const passwordMatches =
    expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
  if (!passwordMatches) {
    return res.status(401).json({ error: "INVALID_PASSWORD" });
  }
  const member = MEMBERS.find((item) => item.id === memberId);
  setSessionCookie(req, res, memberId);
  return res.json({ member, members: MEMBERS });
});

app.post("/api/logout", (req, res) => {
  clearSessionCookie(req, res);
  res.json({ ok: true });
});

app.get("/api/session", (req, res) => {
  const member = currentMember(req);
  if (!member) return res.status(401).json({ error: "UNAUTHORIZED" });
  return res.json({ member, members: MEMBERS });
});

app.get("/api/events", (req, res) => {
  const member = currentMember(req);
  if (!member) return res.status(401).json({ error: "UNAUTHORIZED" });
  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  res.write(`retry: 4000\nevent: ready\ndata: ${JSON.stringify({ memberId: member.id })}\n\n`);
  eventClients.add(res);
  const heartbeat = setInterval(() => {
    try {
      res.write(": keep-alive\n\n");
    } catch {
      clearInterval(heartbeat);
    }
  }, 25000);
  req.on("close", () => {
    clearInterval(heartbeat);
    eventClients.delete(res);
  });
});

app.get("/api/transactions", (req, res) => {
  const member = currentMember(req);
  if (!member) return res.status(401).json({ error: "UNAUTHORIZED" });
  const transactions = [...data.transactions].sort((a, b) => {
    const byDate = String(b.date).localeCompare(String(a.date));
    if (byDate !== 0) return byDate;
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  res.json({ transactions });
});

app.post("/api/transactions", async (req, res) => {
  const member = currentMember(req);
  if (!member) return res.status(401).json({ error: "UNAUTHORIZED" });

  const memberId = String(req.body?.memberId || "");
  const type = String(req.body?.type || "");
  const amount = Number(req.body?.amount);
  const date = String(req.body?.date || "");
  const note = String(req.body?.note || "").trim();

  if (!MEMBER_IDS.has(memberId)) return res.status(400).json({ error: "INVALID_MEMBER" });
  if (!["expense", "income"].includes(type)) return res.status(400).json({ error: "INVALID_TYPE" });
  if (!Number.isFinite(amount) || amount < 1 || amount > 700000) {
    return res.status(400).json({ error: "INVALID_AMOUNT" });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T12:00:00`))) {
    return res.status(400).json({ error: "INVALID_DATE" });
  }
  if (note.length > 120) return res.status(400).json({ error: "NOTE_TOO_LONG" });

  const now = new Date();
  const today = toDateKey(now);
  if (date > today) return res.status(400).json({ error: "FUTURE_DATE" });

  const requestId = sanitizeRequestId(req.body?.requestId);
  const requestedId = deterministicId(requestId, "transaction");
  if (requestedId) {
    const existing = data.transactions.find((item) => item.id === requestedId);
    if (existing) return res.json({ transaction: existing });
  }

  const transaction = {
    id: requestedId || crypto.randomUUID(),
    memberId,
    type,
    amount: Math.round(amount * 100) / 100,
    date,
    noteAr: note,
    noteEn: note,
    createdAt: new Date().toISOString(),
  };
  const nextTransactions = [...data.transactions, transaction];
  await saveData({ ...data, transactions: nextTransactions });
  data.transactions = nextTransactions;
  broadcast("transaction", { transaction, by: member.id });
  const actor = MEMBERS.find((item) => item.id === member.id);
  const amountText = Number(transaction.amount).toLocaleString("en-US");
  pushToFamily({
    titleAr: "حركة جديدة في الميزانية",
    titleEn: "New budget entry",
    bodyAr: `${actor?.nameAr || "عضو"} ${type === "income" ? "أضاف" : "سجّل"} ${amountText} درهم${note ? ` — ${note}` : ""}`,
    bodyEn: `${actor?.nameEn || "Member"} ${type === "income" ? "added" : "recorded"} ${amountText} DH${note ? ` — ${note}` : ""}`,
    url: "/",
  });
  res.status(201).json({ transaction });
});

function validFlowAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 1 || amount > 700000) return null;
  return Math.round(amount * 100) / 100;
}

function validFlowDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (Number.isNaN(Date.parse(`${value}T12:00:00`))) return false;
  return value <= toDateKey(new Date());
}

function requireMember(req, res) {
  const member = currentMember(req);
  if (!member) res.status(401).json({ error: "UNAUTHORIZED" });
  return member;
}

function requireAdmin(req, res) {
  const member = requireMember(req, res);
  if (!member) return null;
  if (member.id !== ADMIN_ID) {
    res.status(403).json({ error: "ADMIN_ONLY" });
    return null;
  }
  return member;
}

function sortedFlows(flows) {
  return [...flows].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

app.get("/api/fund", (req, res) => {
  if (!requireMember(req, res)) return;
  const flows = sortedFlows(data.familyFlow.filter((flow) => flow.destination === "fund"));
  const collected = Number(data.fund.collectedBase) + flows
    .filter((flow) => flow.kind === "contribution")
    .reduce((sum, flow) => sum + flow.amount, 0);
  const thisMonthKey = toDateKey(new Date()).slice(0, 7);
  const thisMonth = flows
    .filter((flow) => flow.kind === "contribution" && flow.date.startsWith(thisMonthKey))
    .reduce((sum, flow) => sum + flow.amount, 0);
  const goal = Number(data.fund.goal);
  res.json({
    settings: data.fund,
    collected,
    remaining: Math.max(0, goal - collected),
    progress: goal > 0 ? Math.min(100, (collected / goal) * 100) : 0,
    thisMonth,
    flows,
  });
});

app.put("/api/fund/settings", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const goal = validFlowAmount(req.body?.goal);
  const monthlyTarget = validFlowAmount(req.body?.monthlyTarget);
  const collectedBase = Number(req.body?.collectedBase ?? 0);
  if (goal === null || monthlyTarget === null ||
      !Number.isFinite(collectedBase) || collectedBase < 0 || collectedBase > 700000) {
    return res.status(400).json({ error: "INVALID_AMOUNT" });
  }
  const nextFund = { goal, monthlyTarget, collectedBase: Math.round(collectedBase * 100) / 100 };
  await saveData({ ...data, fund: nextFund });
  data.fund = nextFund;
  broadcast("fund", { settings: data.fund });
  pushToFamily({
    titleAr: "تم تحديث صندوق المنزل",
    titleEn: "House fund updated",
    bodyAr: `الهدف ${goal.toLocaleString("en-US")} درهم · المساهمة الشهرية ${monthlyTarget.toLocaleString("en-US")} درهم`,
    bodyEn: `Goal ${goal.toLocaleString("en-US")} DH · monthly target ${monthlyTarget.toLocaleString("en-US")} DH`,
    url: "/",
  });
  res.json({ settings: data.fund });
});

app.get("/api/pool", (req, res) => {
  if (!requireMember(req, res)) return;
  const month = String(req.query.month || toDateKey(new Date()).slice(0, 7));
  if (!/^\d{4}-\d{2}$/.test(month)) return res.status(400).json({ error: "INVALID_MONTH" });
  const flows = sortedFlows(data.familyFlow.filter((flow) => flow.date.startsWith(month)));
  const contributions = flows
    .filter((flow) => flow.kind === "contribution" && flow.destination === "monthly")
    .reduce((sum, flow) => sum + flow.amount, 0);
  const withdrawals = flows
    .filter((flow) => flow.kind === "withdrawal")
    .reduce((sum, flow) => sum + flow.amount, 0);
  const monthlyTransactions = data.transactions.filter((transaction) => String(transaction.date).startsWith(month));
  const income = monthlyTransactions
    .filter((transaction) => transaction.type === "income")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  const expenses = monthlyTransactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((sum, transaction) => sum + Number(transaction.amount), 0);
  res.json({
    month,
    contributions,
    income,
    expenses,
    withdrawals,
    available: income + contributions - expenses - withdrawals,
    flows,
  });
});

app.post("/api/pool", async (req, res) => {
  const member = requireAdmin(req, res);
  if (!member) return;
  const kind = String(req.body?.kind || "");
  const destination = String(req.body?.destination || "monthly");
  const memberId = String(req.body?.memberId || "");
  const amount = validFlowAmount(req.body?.amount);
  const date = String(req.body?.date || "");
  const note = String(req.body?.note || "").trim();
  if (kind !== "contribution" && kind !== "withdrawal") return res.status(400).json({ error: "INVALID_KIND" });
  if (kind === "contribution" && destination !== "fund" && destination !== "monthly") {
    return res.status(400).json({ error: "INVALID_DESTINATION" });
  }
  if (!MEMBER_IDS.has(memberId)) return res.status(400).json({ error: "INVALID_MEMBER" });
  if (amount === null) return res.status(400).json({ error: "INVALID_AMOUNT" });
  if (!validFlowDate(date)) return res.status(400).json({ error: "INVALID_DATE" });
  if (note.length > 120) return res.status(400).json({ error: "NOTE_TOO_LONG" });

  const requestId = sanitizeRequestId(req.body?.requestId);
  const requestedId = deterministicId(requestId, "flow");
  if (requestedId) {
    const existing = data.familyFlow.find((item) => item.id === requestedId);
    if (existing) return res.json({ flow: existing });
  }

  const flow = {
    id: requestedId || crypto.randomUUID(),
    kind,
    destination: kind === "withdrawal" ? "monthly" : destination,
    memberId,
    amount,
    date,
    note: note || (kind === "withdrawal" ? "سحب من مال الشهر" : "مساهمة العائلة"),
    createdAt: new Date().toISOString(),
  };
  const nextFlow = [...data.familyFlow, flow];
  await saveData({ ...data, familyFlow: nextFlow });
  data.familyFlow = nextFlow;
  broadcast("flow", { flow, by: ADMIN_ID });
  const actor = MEMBERS.find((item) => item.id === member.id);
  const amountText = Number(flow.amount).toLocaleString("en-US");
  const nameAr = actor?.nameAr || "عضو";
  const nameEn = actor?.nameEn || "Member";
  const isContribution = kind === "contribution";
  const isFund = flow.destination === "fund";
  pushToFamily({
    titleAr: "حركة أموال العائلة",
    titleEn: "Family money update",
    bodyAr: isContribution
      ? `${nameAr} أضاف ${amountText} درهم إلى ${isFund ? "صندوق المنزل" : "مال الشهر"}${flow.note ? ` — ${flow.note}` : ""}`
      : `${nameAr} سحب ${amountText} درهم من مال الشهر${flow.note ? ` — ${flow.note}` : ""}`,
    bodyEn: isContribution
      ? `${nameEn} added ${amountText} DH to ${isFund ? "the house fund" : "the monthly money"}${flow.note ? ` — ${flow.note}` : ""}`
      : `${nameEn} withdrew ${amountText} DH from the monthly money${flow.note ? ` — ${flow.note}` : ""}`,
    url: isFund ? "/" : "/",
  });
  res.status(201).json({ flow });
});

if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR, { maxAge: "1h", etag: true }));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: "NOT_FOUND" });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error?.code === "STORAGE_UNAVAILABLE" || error?.code === "STORAGE_WRITE_FAILED") {
    return res.status(503).json({ error: error.code });
  }
  res.status(500).json({ error: "SERVER_ERROR" });
});

export function apiHandler(path) {
  return async (req, res) => {
    if (path !== "/api/health") {
      try {
        await initialize();
      } catch (error) {
        console.error("Ledger initialization failed:", error?.message || error);
        return res.status(503).json({ error: "STORAGE_UNAVAILABLE" });
      }
    }
    const queryIndex = req.url ? req.url.indexOf("?") : -1;
    const query = queryIndex >= 0 ? req.url.slice(queryIndex) : "";
    const currentPath = queryIndex >= 0 ? req.url.slice(0, queryIndex) : req.url;
    if (currentPath !== path) req.url = `${path}${query}`;
    return app(req, res);
  };
}

if (!IS_VERCEL) {
  void initialize().then(() => {
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`\n  Mirssad family ledger listening on http://localhost:${PORT}\n`);
    });
    function shutdown() {
      server.close(() => process.exit(0));
    }
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  }).catch((error) => {
    console.error("Unable to start Mirssad ledger:", error);
    process.exit(1);
  });
}
