import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PLAN_NAMES: Record<number, string> = {
  1: "FREE",
  2: "PLUS",
  3: "PRO",
  4: "MAX",
};

interface SubscriptionPlanSpec {
  tier: number;
  code: string;
  name: string;
  price_jpy: number;
  monthly_credits: number;
  tagline: string;
  highlight?: boolean;
  features: string[];
}

const SUBSCRIPTION_PLANS: SubscriptionPlanSpec[] = [
  {
    tier: 1,
    code: "FREE",
    name: "Free",
    price_jpy: 0,
    monthly_credits: 100,
    tagline: "まずは気軽に始める基本プラン",
    features: [
      "初回 100 cr ＋ 毎日 +30 cr ボーナス",
      "Meteor / Meteor Lite が利用可能",
      "思考レベル Lv.0〜Lv.9 まで対応",
      "クラウドチャット履歴同期",
    ],
  },
  {
    tier: 2,
    code: "PLUS",
    name: "Plus",
    price_jpy: 980,
    monthly_credits: 600,
    tagline: "学習・リサーチ・日常制作を快適に",
    features: [
      "毎月 600 cr 自動付与",
      "Meteor Pro / Meteor Ultra を解放",
      "論理分解特化 Deep Path Query を解放",
      "Artifacts ライブプレビュー対応",
    ],
  },
  {
    tier: 3,
    code: "PRO",
    name: "Pro",
    price_jpy: 2480,
    monthly_credits: 2000,
    tagline: "本格的な開発・執筆・設計向け",
    highlight: true,
    features: [
      "毎月 2,000 cr 自動付与",
      "上位モデル Meteor Max を解放",
      "文章・プロンプト特化 Writer X Pro を解放",
      "高レベル思考（Lv.7〜9）の余裕ある利用",
    ],
  },
  {
    tier: 4,
    code: "MAX",
    name: "Max",
    price_jpy: 4980,
    monthly_credits: 6000,
    tagline: "最上位 Sereor を含む全モデル完全解放",
    features: [
      "毎月 6,000 cr 自動付与",
      "最上位フラッグシップ Sereor を解放",
      "3D・映像特化 Malton Nano / Ultra を解放",
      "今後の新モデル優先アクセス",
    ],
  },
];

interface ThinkingSpec {
  level: number;
  code: string;
  label: string;
  description: string;
  target_think_tokens: number;
  num_candidates: number;
  self_critique: boolean;
  rounds: number;
  credit_multiplier: number;
  owner_only: boolean;
  ui_color: string;
}

const THINKING_LEVELS: ThinkingSpec[] = [
  { level: 0, code: "instant", label: "Lv.0 Instant", description: "思考をスキップして最速で即答します。", target_think_tokens: 0, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.0, owner_only: false, ui_color: "#64748b" },
  { level: 1, code: "flash", label: "Lv.1 Flash", description: "要点だけ短く確認して素早く回答します。", target_think_tokens: 24, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.1, owner_only: false, ui_color: "#38bdf8" },
  { level: 2, code: "light", label: "Lv.2 Light", description: "意図とポイントを軽く整理してから回答します。", target_think_tokens: 40, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.2, owner_only: false, ui_color: "#22d3ee" },
  { level: 3, code: "standard", label: "Lv.3 Standard", description: "普段使いの標準思考。手順を組み立てて回答します。", target_think_tokens: 64, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.5, owner_only: false, ui_color: "#818cf8" },
  { level: 4, code: "focused", label: "Lv.4 Focused", description: "問題を整理し、回答前に1回チェックします。", target_think_tokens: 80, num_candidates: 1, self_critique: true, rounds: 1, credit_multiplier: 2.0, owner_only: false, ui_color: "#a855f7" },
  { level: 5, code: "deep", label: "Lv.5 Deep", description: "2つの思考経路を比較して確度の高い答えを選びます。", target_think_tokens: 96, num_candidates: 2, self_critique: false, rounds: 1, credit_multiplier: 3.0, owner_only: false, ui_color: "#c026d3" },
  { level: 6, code: "critical", label: "Lv.6 Critical", description: "自己批判ループで弱点を見直し精度を高めます。", target_think_tokens: 96, num_candidates: 2, self_critique: true, rounds: 1, credit_multiplier: 4.0, owner_only: false, ui_color: "#f59e0b" },
  { level: 7, code: "multi_path", label: "Lv.7 Multi-Path", description: "3つのアプローチを検討して最良案を採用します。", target_think_tokens: 112, num_candidates: 3, self_critique: true, rounds: 1, credit_multiplier: 6.0, owner_only: false, ui_color: "#f97316" },
  { level: 8, code: "master", label: "Lv.8 Master", description: "Best-of-Nで4候補を採点し最高スコアのみ返します。", target_think_tokens: 112, num_candidates: 4, self_critique: true, rounds: 1, credit_multiplier: 8.0, owner_only: false, ui_color: "#fb7185" },
  { level: 9, code: "ultra", label: "Lv.9 Ultra", description: "多経路生成と自己検証を2周回す一般向け最高峰。", target_think_tokens: 128, num_candidates: 3, self_critique: true, rounds: 2, credit_multiplier: 12.0, owner_only: false, ui_color: "#ef4444" },
  { level: 10, code: "overdrive", label: "Lv.∞ Overdrive", description: "【オーナー専用】納得のいく確信度まで徹底検証します。", target_think_tokens: 160, num_candidates: 4, self_critique: true, rounds: 3, credit_multiplier: 0.0, owner_only: true, ui_color: "linear-gradient(90deg, #38bdf8, #818cf8, #c084fc, #f472b6)" },
];

interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: "OWNER" | "USER";
  plan_tier: number;
  credits: number | null;
  is_unlimited_credits: boolean;
  is_banned: boolean;
  last_daily_bonus_at: string | null;
  created_at: string;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  subscription_status?: string | null;
  current_period_end?: string | null;
}

interface ModelRow {
  id: number;
  model_key: string;
  display_name: string;
  category: "general" | "specialized";
  model_type: "text" | "media";
  description: string;
  required_plan_tier: number;
  base_credit_cost: number;
  status: "DRAFT" | "BETA" | "PUBLIC";
  weight_filename: string;
  tokenizer_filename: string | null;
  default_temperature: number;
  sort_order: number;
}

interface EventRow {
  id: number;
  title: string;
  description: string;
  banner_text: string;
  is_active: boolean;
  unlock_all_public_models: boolean;
  unlock_beta_models: boolean;
  credit_multiplier: number;
  start_at: string;
  end_at: string;
  created_at: string;
}

interface FeatureRow {
  id: number;
  flag_key: string;
  label: string;
  description: string;
  visibility: "OFF" | "OWNER_ONLY" | "ALL_USERS";
  updated_at: string | null;
}

interface ChatRow {
  id: number;
  user_id: number;
  title: string;
  model_key: string;
  thinking_level: number;
  created_at: string;
  updated_at: string;
}

interface MessageRow {
  id: number;
  chat_id: number;
  role: "user" | "assistant";
  content: string;
  thinking_content: string;
  model_key: string;
  thinking_level: number;
  credits_used: number;
  meta_json: Record<string, unknown> | null;
  created_at: string;
}

interface CheckpointRow {
  id: number;
  filename: string;
  file_kind: "weight" | "tokenizer";
  size_mb: number;
  modified_at: number;
}

interface HistoryTurn {
  role: "user" | "assistant";
  content: string;
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function getSupabaseConfig(): { url: string; key: string } {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    ""
  ).trim();
  if (!url || !key) {
    throw new ApiError(
      500,
      "Vercelの環境変数 SUPABASE_URL と SUPABASE_SECRET_KEY が未設定です。"
    );
  }
  return { url, key };
}

function getJwtSecret(): string {
  return (
    process.env.SECRET_KEY || "astralia_vercel_fallback_secret_change_me_2027"
  ).trim();
}

function getAppOrigin(req: Request): string {
  const configured = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const u = new URL(req.url);
  return `${u.protocol}//${u.host}`;
}

async function sbRequest<T>(
  tableAndQuery: string,
  options: {
    method?: string;
    body?: unknown;
    prefer?: string;
  } = {}
): Promise<T> {
  const { url, key } = getSupabaseConfig();
  const headers: Record<string, string> = {
    apikey: key,
    "Content-Type": "application/json",
  };
  if (key.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${key}`;
  }
  if (options.prefer) {
    headers.Prefer = options.prefer;
  }

  const res = await fetch(`${url}/rest/v1/${tableAndQuery}`, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    cache: "no-store",
  });

  if (!res.ok) {
    let errText = await res.text();
    try {
      const parsed = JSON.parse(errText) as { message?: string; hint?: string };
      if (parsed.message) {
        errText = parsed.hint ? `${parsed.message} (${parsed.hint})` : parsed.message;
      }
    } catch {
      // keep raw text
    }
    throw new ApiError(500, `Supabaseエラー: ${errText}`);
  }

  const text = await res.text();
  if (!text) return null as T;
  return JSON.parse(text) as T;
}

// ==========================================
// Stripe REST API ヘルパー（追加ライブラリ不要）
// ==========================================
function getStripeSecretKey(): string {
  const key = (process.env.STRIPE_SECRET_KEY || "").trim();
  if (!key) {
    throw new ApiError(
      503,
      "Stripe決済はまだ有効化されていません。Vercelの環境変数に STRIPE_SECRET_KEY を設定してRedeployしてください。"
    );
  }
  return key;
}

function getStripePriceIdForTier(tier: number): string | null {
  if (tier === 2) return (process.env.STRIPE_PRICE_PLUS || "").trim() || null;
  if (tier === 3) return (process.env.STRIPE_PRICE_PRO || "").trim() || null;
  if (tier === 4) return (process.env.STRIPE_PRICE_MAX || "").trim() || null;
  return null;
}

function getTierFromStripePriceId(priceId?: string | null): number | null {
  if (!priceId) return null;
  if (priceId === (process.env.STRIPE_PRICE_PLUS || "").trim()) return 2;
  if (priceId === (process.env.STRIPE_PRICE_PRO || "").trim()) return 3;
  if (priceId === (process.env.STRIPE_PRICE_MAX || "").trim()) return 4;
  return null;
}

async function stripeRequest<T>(
  endpoint: string,
  method: "GET" | "POST" = "GET",
  formParams?: Record<string, string>
): Promise<T> {
  const secretKey = getStripeSecretKey();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${secretKey}`,
  };
  let body: string | undefined;
  if (method === "POST" && formParams) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(formParams).toString();
  }

  const res = await fetch(`https://api.stripe.com/v1/${endpoint}`, {
    method,
    headers,
    body,
    cache: "no-store",
  });

  const rawText = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    // keep empty
  }

  if (!res.ok) {
    const stripeErr = parsed.error as { message?: string } | undefined;
    throw new ApiError(
      res.status >= 400 && res.status < 500 ? res.status : 502,
      `Stripeエラー: ${stripeErr?.message || rawText.slice(0, 160)}`
    );
  }
  return parsed as T;
}

function verifyStripeWebhookSignature(
  payloadText: string,
  sigHeader: string,
  webhookSecret: string
): boolean {
  const parts = sigHeader.split(",").map((s) => s.trim());
  const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2);
  const signatures = parts
    .filter((p) => p.startsWith("v1="))
    .map((p) => p.slice(3));

  if (!timestamp || signatures.length === 0) return false;
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) return false;

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${payloadText}`, "utf8")
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  return signatures.some((sig) => {
    try {
      const sigBuf = Buffer.from(sig, "hex");
      return (
        sigBuf.length === expectedBuf.length &&
        crypto.timingSafeEqual(sigBuf, expectedBuf)
      );
    } catch {
      return false;
    }
  });
}

async function applySubscriptionToUser(params: {
  userId: number;
  planTier: number;
  customerId?: string | null;
  subscriptionId?: string | null;
  status?: string;
  currentPeriodEndUnix?: number | null;
  grantCreditsIfNewSub?: boolean;
}): Promise<UserRow | null> {
  const rows = await sbRequest<UserRow[]>(
    `astralia_users?id=eq.${params.userId}&limit=1`
  );
  const user = rows[0];
  if (!user) return null;

  const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === params.planTier);
  const nextTier = user.role === "OWNER" ? 4 : Math.max(1, Math.min(4, params.planTier));
  const patch: Record<string, unknown> = {
    plan_tier: nextTier,
    subscription_status: params.status || "active",
  };
  if (params.customerId) patch.stripe_customer_id = params.customerId;
  if (params.subscriptionId) patch.stripe_subscription_id = params.subscriptionId;
  if (params.currentPeriodEndUnix) {
    patch.current_period_end = new Date(
      params.currentPeriodEndUnix * 1000
    ).toISOString();
  }

  const isNewSubGrant =
    params.grantCreditsIfNewSub &&
    plan &&
    plan.monthly_credits > 0 &&
    !user.is_unlimited_credits &&
    (!params.subscriptionId || user.stripe_subscription_id !== params.subscriptionId || user.plan_tier < nextTier);

  if (isNewSubGrant && plan) {
    patch.credits = Number(
      (Number(user.credits ?? 0) + plan.monthly_credits).toFixed(2)
    );
  }

  const updated = await sbRequest<UserRow[]>(
    `astralia_users?id=eq.${user.id}`,
    {
      method: "PATCH",
      prefer: "return=representation",
      body: patch,
    }
  );
  return updated[0] || user;
}

// ==========================================
// パスワードハッシュ & JWT（Node標準cryptoのみ）
// ==========================================
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const dk = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  return `pbkdf2_sha256$${salt}$${dk}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3 || parts[0] !== "pbkdf2_sha256") return false;
  const [, salt, expected] = parts;
  const dk = crypto.pbkdf2Sync(password, salt, 120000, 32, "sha256").toString("hex");
  const a = Buffer.from(dk, "hex");
  const b = Buffer.from(expected, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  const padLen = (4 - (str.length % 4)) % 4;
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat(padLen);
  return Buffer.from(padded, "base64").toString("utf8");
}

function signJwt(userId: number): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30;
  const payload = base64UrlEncode(JSON.stringify({ sub: String(userId), exp }));
  const signingInput = `${header}.${payload}`;
  const sig = crypto
    .createHmac("sha256", getJwtSecret())
    .update(signingInput)
    .digest();
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

function verifyJwt(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;
    const expected = base64UrlEncode(
      crypto.createHmac("sha256", getJwtSecret()).update(`${header}.${payload}`).digest()
    );
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(base64UrlDecode(payload)) as { sub?: string; exp?: number };
    if (!decoded.sub || !decoded.exp) return null;
    if (decoded.exp < Math.floor(Date.now() / 1000)) return null;
    const uid = Number(decoded.sub);
    return Number.isFinite(uid) ? uid : null;
  } catch {
    return null;
  }
}

function extractToken(req: Request): string | null {
  const auth = req.headers.get("authorization") || "";
  if (auth.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }
  const url = new URL(req.url);
  const queryToken = url.searchParams.get("token");
  if (queryToken && queryToken.trim()) {
    return queryToken.trim();
  }
  const cookieHeader = req.headers.get("cookie") || "";
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith("astralia_access_token=")) {
      return decodeURIComponent(trimmed.slice("astralia_access_token=".length));
    }
  }
  return null;
}

async function getOptionalUser(req: Request): Promise<UserRow | null> {
  const token = extractToken(req);
  if (!token) return null;
  const uid = verifyJwt(token);
  if (!uid) return null;
  const rows = await sbRequest<UserRow[]>(
    `astralia_users?id=eq.${uid}&limit=1`
  );
  const user = rows[0] || null;
  if (!user || user.is_banned) return null;
  return user;
}

async function requireUser(req: Request): Promise<UserRow> {
  const user = await getOptionalUser(req);
  if (!user) {
    throw new ApiError(401, "認証が必要です。再度ログインしてください。");
  }
  return user;
}

async function requireOwner(req: Request): Promise<UserRow> {
  const user = await requireUser(req);
  if (user.role !== "OWNER") {
    throw new ApiError(403, "オーナー権限が必要です。");
  }
  return user;
}

// ==========================================
// シリアライザー & ビジネスロジック
// ==========================================
function serializeUser(u: UserRow) {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    plan_tier: u.plan_tier,
    plan_name: PLAN_NAMES[u.plan_tier] || "FREE",
    credits: u.is_unlimited_credits ? null : Number(Number(u.credits ?? 0).toFixed(2)),
    is_unlimited_credits: Boolean(u.is_unlimited_credits),
    is_banned: Boolean(u.is_banned),
    last_daily_bonus_at: u.last_daily_bonus_at,
    created_at: u.created_at,
  };
}

async function getActiveEventsAndEffects() {
  const rows = await sbRequest<EventRow[]>(
    "astralia_events?is_active=eq.true&order=id.desc"
  );
  const now = Date.now();
  const active = rows.filter((e) => {
    const start = Date.parse(e.start_at);
    const end = Date.parse(e.end_at);
    return (!isNaN(start) ? now >= start : true) && (!isNaN(end) ? now <= end : true);
  });
  const effects = {
    unlock_all_public_models: active.some((e) => e.unlock_all_public_models),
    unlock_beta_models: active.some((e) => e.unlock_beta_models),
    credit_multiplier: active.reduce(
      (min, e) => Math.min(min, Number(e.credit_multiplier)),
      1.0
    ),
  };
  return { active, effects };
}

function serializeModel(
  m: ModelRow,
  user: UserRow | null,
  effects: {
    unlock_all_public_models: boolean;
    unlock_beta_models: boolean;
    credit_multiplier: number;
  }
) {
  const isOwner = user?.role === "OWNER";
  const userTier = user?.plan_tier ?? 1;
  let canUse = true;
  let lockedReason: string | null = null;

  if (!isOwner) {
    if (m.status === "DRAFT") {
      canUse = false;
      lockedReason = "オーナー限定テスト中";
    } else if (m.status === "BETA" && !effects.unlock_beta_models) {
      canUse = false;
      lockedReason = "BETA公開待ち";
    } else if (m.required_plan_tier > userTier && !effects.unlock_all_public_models) {
      canUse = false;
      lockedReason = `${PLAN_NAMES[m.required_plan_tier] || "上位"}プラン以上が必要`;
    }
  }

  return {
    id: m.id,
    model_key: m.model_key,
    display_name: m.display_name,
    category: m.category,
    model_type: m.model_type,
    description: m.description,
    required_plan_tier: m.required_plan_tier,
    required_plan_name: PLAN_NAMES[m.required_plan_tier] || "FREE",
    base_credit_cost: Number(m.base_credit_cost),
    status: m.status,
    weight_filename: m.weight_filename,
    tokenizer_filename: m.tokenizer_filename,
    default_temperature: Number(m.default_temperature),
    sort_order: m.sort_order,
    can_use: canUse,
    locked_reason: lockedReason,
    checkpoint_ready: true,
    using_fallback_weight: false,
    resolved_weight_file: m.weight_filename,
  };
}

// ==========================================
// 自前モデルAPI + 内蔵フォールバック推論
// ==========================================
class ThinkStreamParser {
  private mode: "detect" | "thinking" | "answer";
  private buf = "";
  private onThinking: (t: string) => void;
  private onAnswer: (t: string) => void;

  constructor(
    expectThinking: boolean,
    onThinking: (t: string) => void,
    onAnswer: (t: string) => void
  ) {
    this.mode = expectThinking ? "detect" : "answer";
    this.onThinking = onThinking;
    this.onAnswer = onAnswer;
  }

  push(chunk: string): void {
    if (!chunk) return;
    if (this.mode === "answer") {
      this.onAnswer(chunk);
      return;
    }
    this.buf += chunk;
    if (this.mode === "detect") {
      const trimmed = this.buf.trimStart();
      if (!trimmed) return;
      if (trimmed.startsWith("<think>")) {
        const idx = this.buf.indexOf("<think>");
        this.buf = this.buf.slice(idx + 7).replace(/^\r?\n/, "");
        this.mode = "thinking";
        this.drainThinking();
        return;
      }
      if ("<think>".startsWith(trimmed) && trimmed.length < 7) return;
      this.mode = "answer";
      const out = this.buf;
      this.buf = "";
      if (out) this.onAnswer(out);
      return;
    }
    if (this.mode === "thinking") this.drainThinking();
  }

  private drainThinking(): void {
    const closeIdx = this.buf.indexOf("</think>");
    if (closeIdx !== -1) {
      const before = this.buf.slice(0, closeIdx);
      const after = this.buf.slice(closeIdx + 8).replace(/^\r?\n+/, "");
      this.buf = "";
      this.mode = "answer";
      if (before) this.onThinking(before);
      if (after) this.onAnswer(after);
      return;
    }
    if (this.buf.length > 10) {
      const safeEmit = this.buf.slice(0, this.buf.length - 10);
      this.buf = this.buf.slice(this.buf.length - 10);
      if (safeEmit) this.onThinking(safeEmit);
    }
  }

  flush(): void {
    if (!this.buf) return;
    if (this.mode === "thinking") this.onThinking(this.buf);
    else this.onAnswer(this.buf);
    this.buf = "";
  }
}

function evaluateMathExpression(raw: string): number | null {
  const cleaned = raw
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[=？?は\s]/g, "");
  if (!cleaned || !/^[\d+\-*/().]+$/.test(cleaned) || cleaned.length > 64) {
    return null;
  }
  let pos = 0;
  function parseExpression(): number {
    let val = parseTerm();
    while (pos < cleaned.length && (cleaned[pos] === "+" || cleaned[pos] === "-")) {
      const op = cleaned[pos++];
      const rhs = parseTerm();
      val = op === "+" ? val + rhs : val - rhs;
    }
    return val;
  }
  function parseTerm(): number {
    let val = parseFactor();
    while (pos < cleaned.length && (cleaned[pos] === "*" || cleaned[pos] === "/")) {
      const op = cleaned[pos++];
      const rhs = parseFactor();
      if (op === "/") {
        if (rhs === 0) throw new Error("zero");
        val /= rhs;
      } else {
        val *= rhs;
      }
    }
    return val;
  }
  function parseFactor(): number {
    if (cleaned[pos] === "-") {
      pos++;
      return -parseFactor();
    }
    if (cleaned[pos] === "+") {
      pos++;
      return parseFactor();
    }
    if (cleaned[pos] === "(") {
      pos++;
      const val = parseExpression();
      if (cleaned[pos] !== ")") throw new Error("paren");
      pos++;
      return val;
    }
    const start = pos;
    while (pos < cleaned.length && /[\d.]/.test(cleaned[pos])) pos++;
    if (start === pos) throw new Error("num");
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error("nan");
    return num;
  }
  try {
    const result = parseExpression();
    if (pos !== cleaned.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}

function createInteractive3DHtml(title: string, isUltra: boolean): string {
  const safeTitle = title.replace(/[<>&"']/g, "").slice(0, 28) || "Astralia 3D Scene";
  const particleCount = isUltra ? 120 : 50;
  return [
    "```html",
    "<!DOCTYPE html>",
    "<html lang=\"ja\">",
    "<head>",
    "<meta charset=\"UTF-8\" />",
    "<style>",
    "  html, body { margin: 0; height: 100%; overflow: hidden; background: #07090f; font-family: sans-serif; }",
    "  canvas { display: block; width: 100%; height: 100%; }",
    "  .hud { position: fixed; top: 14px; left: 14px; color: #ececec; background: rgba(15,18,28,0.78); border: 1px solid rgba(255,255,255,0.16); padding: 8px 12px; border-radius: 10px; font-size: 12px; }",
    "</style>",
    "</head>",
    "<body>",
    `<div class="hud"><strong>${isUltra ? "Malton Nano Ultra · 3D VFX" : "Malton Nano · 3D Scene"}</strong> · ${safeTitle}</div>`,
    "<canvas id=\"c\"></canvas>",
    "<script>",
    "const canvas = document.getElementById('c');",
    "const ctx = canvas.getContext('2d');",
    "let w, h, t = 0;",
    "function resize(){ w = canvas.width = innerWidth; h = canvas.height = innerHeight; }",
    "addEventListener('resize', resize); resize();",
    `const pts = Array.from({length: ${particleCount}}, (_, i) => ({ a: i * 0.42, r: 70 + (i % 7) * 26, z: (i - ${particleCount / 2}) * 5 }));`,
    "const cube = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];",
    "const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];",
    "function proj(x, y, z){ const s = 360 / (z + 440); return [w/2 + x*s, h/2 + y*s, s]; }",
    "function rot(x, y, z, ax, ay){",
    "  let cy = Math.cos(ay), sy = Math.sin(ay), nx = x*cy - z*sy, nz = x*sy + z*cy;",
    "  let cx = Math.cos(ax), sx = Math.sin(ax), ny = y*cx - nz*sx; nz = y*sx + nz*cx;",
    "  return [nx, ny, nz];",
    "}",
    "function loop(){",
    "  t += 0.018;",
    `  ctx.fillStyle = '${isUltra ? "rgba(7, 9, 15, 0.16)" : "rgba(7, 9, 15, 0.28)"}';`,
    "  ctx.fillRect(0, 0, w, h);",
    "  for (const p of pts){",
    "    const [x,y,z] = rot(Math.cos(p.a + t)*p.r, Math.sin(p.a*1.3 + t*0.8)*p.r*0.65, p.z, t*0.45, t*0.8);",
    "    const [px,py,s] = proj(x,y,z);",
    "    ctx.fillStyle = `hsla(${(p.a*45 + t*85)%360}, 92%, 68%, ${Math.min(1, s)})`;",
    "    ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, s*3.4), 0, Math.PI*2); ctx.fill();",
    "  }",
    "  const v = cube.map(([x,y,z]) => proj(...rot(x*90, y*90, z*90, t*0.7, t*1.1)));",
    `  ctx.strokeStyle = '${isUltra ? "#ec4899" : "#38bdf8"}'; ctx.lineWidth = ${isUltra ? 2.4 : 1.8};`,
    "  for (const [i,j] of edges){ ctx.beginPath(); ctx.moveTo(v[i][0], v[i][1]); ctx.lineTo(v[j][0], v[j][1]); ctx.stroke(); }",
    "  requestAnimationFrame(loop);",
    "}",
    "loop();",
    "</script>",
    "</body>",
    "</html>",
    "```",
  ].join("\n");
}

function buildBuiltinFallbackReply(
  prompt: string,
  model: ModelRow,
  level: ThinkingSpec,
  toolId?: string | null
): { thinking: string; answer: string } {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const key = model.model_key;
  const thinkLines: string[] = [];

  if (level.level > 0) {
    thinkLines.push(`入力解析: 「${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}」`);
    thinkLines.push(`実行モデル: ${model.display_name} / ${level.label}`);
    if (toolId) thinkLines.push(`専用モード: ${toolId}`);
    if (level.level >= 4) thinkLines.push("構成と整合性を検証しました。");
    if (level.level === 10) thinkLines.push("[Lv.∞ Overdrive] オーナー専用モードで最終検証を完了しました。");
  }

  if (
    trimmed.includes("あなたは誰") ||
    trimmed.includes("何ができる") ||
    lower.includes("who are you") ||
    lower.includes("astralia")
  ) {
    return {
      thinking: thinkLines.join("\n"),
      answer:
        `私は **Astralia 1** シリーズの **${model.display_name}** です。\n\n` +
        `${model.description}\n\n` +
        `現在、自前学習モデル（\`CUSTOM_MODEL_API_URL\`）の接続待ちモードで稼働しています。学習済み重みを接続すると、そのままこのUI上で推論が切り替わります。`,
    };
  }

  const mathVal = evaluateMathExpression(trimmed);
  if (mathVal !== null) {
    const cleanExpr = trimmed.replace(/[？?は=]/g, "").trim();
    const resStr = Number.isInteger(mathVal)
      ? String(mathVal)
      : Number(mathVal.toFixed(6)).toString();
    return {
      thinking: thinkLines.join("\n"),
      answer: `**${cleanExpr} = ${resStr}** です。`,
    };
  }

  if (toolId === "scene_3d_ultra" || toolId === "scene_3d" || key === "malton-nano" || key === "malton-nano-ultra") {
    const isUltra = toolId === "scene_3d_ultra" || key === "malton-nano-ultra";
    return {
      thinking: thinkLines.join("\n"),
      answer:
        `**${model.display_name}** で3Dプレビューを生成しました。下の「プレビューを開く」から動作を確認できます。\n\n` +
        createInteractive3DHtml(trimmed, isUltra),
    };
  }

  if (toolId === "code_build" || trimmed.includes("コード") || lower.includes("html")) {
    const safeHeading = trimmed.replace(/[<>&"']/g, "").slice(0, 26) || "astralia Preview";
    return {
      thinking: thinkLines.join("\n"),
      answer:
        `**${model.display_name}** でサンプルHTMLを作成しました。\n\n` +
        "```html\n<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"UTF-8\" />\n<style>\n" +
        "  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#141414; color:#ececec; font-family:sans-serif; }\n" +
        "  .card { width:min(420px,88vw); padding:24px; border-radius:20px; background:#212121; border:1px solid rgba(255,255,255,0.12); }\n" +
        "  button { margin-top:14px; padding:10px 16px; border:0; border-radius:12px; background:#fff; color:#111; font-weight:700; cursor:pointer; }\n" +
        "</style>\n</head>\n<body>\n  <div class=\"card\">\n    <h2 style=\"margin:0 0 8px\">" +
        safeHeading +
        "</h2>\n    <p style=\"color:#9b9b9b;font-size:13px;margin:0\">Generated by " +
        model.display_name +
        "</p>\n    <button onclick=\"this.textContent='実行OK!'\">動作確認</button>\n  </div>\n</body>\n</html>\n```",
    };
  }

  return {
    thinking: thinkLines.join("\n"),
    answer:
      `「${trimmed}」を受け付けました（**${model.display_name}** · 待機エンジン）。\n\n` +
      `自作学習モデルの推論URLを Vercel の環境変数 \`CUSTOM_MODEL_API_URL\` に設定すると、この画面からそのまま学習済み **${model.display_name}** の応答に切り替わります。`,
  };
}

async function streamFromCustomModelEndpoint(params: {
  endpointUrl: string;
  apiKey: string;
  model: ModelRow;
  level: ThinkingSpec;
  history: HistoryTurn[];
  onThinking: (t: string) => void;
  onAnswer: (t: string) => void;
}): Promise<{ providerLabel: string }> {
  const base = params.endpointUrl.replace(/\/+$/, "");
  const url = base.endsWith("/chat/completions") ? base : `${base}/v1/chat/completions`;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (params.apiKey) headers.Authorization = `Bearer ${params.apiKey}`;

  const systemPrompt =
    `あなたは Astralia 1 シリーズの「${params.model.display_name}」です。` +
    (params.level.level > 0
      ? "回答の前に <think>...</think> で思考を整理してから日本語で答えてください。"
      : "簡潔かつ正確に日本語で答えてください。");

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: (process.env.CUSTOM_MODEL_NAME || params.model.model_key).trim(),
      messages: [
        { role: "system", content: systemPrompt },
        ...params.history.map((h) => ({ role: h.role, content: h.content })),
      ],
      temperature: Number(params.model.default_temperature || 0.7),
      max_tokens: 1536,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`自前モデルサーバー HTTP ${res.status}`);
  }

  const parser = new ThinkStreamParser(
    params.level.level > 0,
    params.onThinking,
    params.onAnswer
  );
  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let sseBuf = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    sseBuf += decoder.decode(value, { stream: true });
    const lines = sseBuf.split(/\r?\n/);
    sseBuf = lines.pop() || "";

    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      try {
        const parsed = JSON.parse(raw) as {
          choices?: Array<{ delta?: { content?: string; reasoning?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta;
        if (!delta) continue;
        if (delta.reasoning && params.level.level > 0) params.onThinking(delta.reasoning);
        if (delta.content) parser.push(delta.content);
      } catch {
        // ignore partial chunk
      }
    }
  }
  parser.flush();
  return { providerLabel: "Astralia Self-Hosted" };
}

async function buildDistillationDataset(modelFilter?: string | null) {
  const allMsgs = await sbRequest<MessageRow[]>(
    "astralia_messages?order=chat_id.asc,id.asc"
  );
  const byChat = new Map<number, MessageRow[]>();
  for (const m of allMsgs) {
    const list = byChat.get(m.chat_id) || [];
    list.push(m);
    byChat.set(m.chat_id, list);
  }
  const records: Array<{
    chat_id: number;
    message_id: number;
    model_key: string;
    thinking_level: number;
    instruction: string;
    thinking: string;
    output: string;
    created_at: string;
  }> = [];

  for (const [chatId, msgs] of byChat.entries()) {
    for (let i = 0; i < msgs.length - 1; i++) {
      const u = msgs[i];
      const a = msgs[i + 1];
      if (u.role !== "user" || a.role !== "assistant") continue;
      if (!u.content.trim() || !a.content.trim()) continue;
      if (modelFilter && a.model_key !== modelFilter) continue;
      records.push({
        chat_id: chatId,
        message_id: a.id,
        model_key: a.model_key,
        thinking_level: a.thinking_level,
        instruction: u.content.trim(),
        thinking: (a.thinking_content || "").trim(),
        output: a.content.trim(),
        created_at: a.created_at,
      });
    }
  }
  return records;
}

// ==========================================
// メインルーター (/api/...)
// ==========================================
async function handleApi(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = req.method.toUpperCase();

  // Stripe Webhook（署名検証のため最初に生テキストを処理）
  if (path === "/api/billing/webhook" && method === "POST") {
    const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
    const rawBody = await req.text();
    const sigHeader = req.headers.get("stripe-signature") || "";

    if (webhookSecret) {
      const ok = verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
      if (!ok) {
        throw new ApiError(400, "Invalid Stripe signature");
      }
    }

    const event = JSON.parse(rawBody) as {
      type: string;
      data?: { object?: Record<string, unknown> };
    };
    const obj = event.data?.object || {};

    if (event.type === "checkout.session.completed") {
      const meta = (obj.metadata as Record<string, string> | undefined) || {};
      const userId = Number(meta.user_id || 0);
      const planTier = Number(meta.plan_tier || 2);
      const customerId = typeof obj.customer === "string" ? obj.customer : null;
      const subscriptionId =
        typeof obj.subscription === "string" ? obj.subscription : null;

      if (userId > 0) {
        await applySubscriptionToUser({
          userId,
          planTier,
          customerId,
          subscriptionId,
          status: "active",
          grantCreditsIfNewSub: true,
        });
      }
    } else if (
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted"
    ) {
      const customerId = typeof obj.customer === "string" ? obj.customer : null;
      const subscriptionId = typeof obj.id === "string" ? obj.id : null;
      const subStatus = typeof obj.status === "string" ? obj.status : "canceled";
      const meta = (obj.metadata as Record<string, string> | undefined) || {};
      const itemsData = (
        obj.items as { data?: Array<{ price?: { id?: string } }> } | undefined
      )?.data;
      const priceId = itemsData?.[0]?.price?.id;
      const periodEnd =
        typeof obj.current_period_end === "number" ? obj.current_period_end : null;

      let targetUser: UserRow | undefined;
      if (meta.user_id) {
        const rows = await sbRequest<UserRow[]>(
          `astralia_users?id=eq.${Number(meta.user_id)}&limit=1`
        );
        targetUser = rows[0];
      } else if (customerId) {
        const rows = await sbRequest<UserRow[]>(
          `astralia_users?stripe_customer_id=eq.${encodeURIComponent(customerId)}&limit=1`
        );
        targetUser = rows[0];
      }

      if (targetUser) {
        const isDeleted =
          event.type === "customer.subscription.deleted" ||
          subStatus === "canceled" ||
          subStatus === "unpaid";
        const resolvedTier = isDeleted
          ? 1
          : getTierFromStripePriceId(priceId) ||
            Number(meta.plan_tier || targetUser.plan_tier || 2);

        await applySubscriptionToUser({
          userId: targetUser.id,
          planTier: resolvedTier,
          customerId,
          subscriptionId,
          status: isDeleted ? "canceled" : subStatus,
          currentPeriodEndUnix: periodEnd,
          grantCreditsIfNewSub: false,
        });
      }
    } else if (event.type === "invoice.paid") {
      const billingReason = typeof obj.billing_reason === "string" ? obj.billing_reason : "";
      const customerId = typeof obj.customer === "string" ? obj.customer : null;
      if (billingReason === "subscription_cycle" && customerId) {
        const rows = await sbRequest<UserRow[]>(
          `astralia_users?stripe_customer_id=eq.${encodeURIComponent(customerId)}&limit=1`
        );
        const user = rows[0];
        if (user && !user.is_unlimited_credits) {
          const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === user.plan_tier);
          if (plan && plan.monthly_credits > 0) {
            const nextCredits = Number(
              (Number(user.credits ?? 0) + plan.monthly_credits).toFixed(2)
            );
            await sbRequest(`astralia_users?id=eq.${user.id}`, {
              method: "PATCH",
              body: { credits: nextCredits, subscription_status: "active" },
            });
          }
        }
      }
    }

    return jsonResponse({ received: true });
  }

  // ヘルスチェック
  if (path === "/api/health" && method === "GET") {
    await sbRequest<Array<{ id: number }>>("astralia_models?select=id&limit=1");
    return jsonResponse({
      status: "ok",
      mode: "vercel-supabase",
      stripe_configured: Boolean((process.env.STRIPE_SECRET_KEY || "").trim()),
      custom_model_connected: Boolean((process.env.CUSTOM_MODEL_API_URL || "").trim()),
    });
  }

  // 課金・サブスク状況取得
  if (path === "/api/billing/status" && method === "GET") {
    const user = await requireUser(req);
    return jsonResponse({
      plan_tier: user.plan_tier,
      plan_name: PLAN_NAMES[user.plan_tier] || "FREE",
      subscription_status: user.subscription_status || "inactive",
      current_period_end: user.current_period_end || null,
      has_stripe_customer: Boolean(user.stripe_customer_id),
      stripe_configured: Boolean((process.env.STRIPE_SECRET_KEY || "").trim()),
      plans: SUBSCRIPTION_PLANS,
    });
  }

  // Stripe Checkout セッション作成
  if (path === "/api/billing/checkout" && method === "POST") {
    const user = await requireUser(req);
    const body = (await req.json()) as { plan_tier?: number };
    const tier = Number(body.plan_tier ?? 0);
    const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === tier && p.price_jpy > 0);
    if (!plan) {
      throw new ApiError(400, "有効な有料プラン（PLUS / PRO / MAX）を選択してください。");
    }

    const origin = getAppOrigin(req);
    let customerId = user.stripe_customer_id || "";

    if (!customerId) {
      const customer = await stripeRequest<{ id: string }>("customers", "POST", {
        email: user.email,
        name: user.username,
        "metadata[user_id]": String(user.id),
      });
      customerId = customer.id;
      await sbRequest(`astralia_users?id=eq.${user.id}`, {
        method: "PATCH",
        body: { stripe_customer_id: customerId },
      });
    }

    const params: Record<string, string> = {
      mode: "subscription",
      customer: customerId,
      success_url: `${origin}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/?checkout=cancel`,
      "metadata[user_id]": String(user.id),
      "metadata[plan_tier]": String(plan.tier),
      "subscription_data[metadata][user_id]": String(user.id),
      "subscription_data[metadata][plan_tier]": String(plan.tier),
      allow_promotion_codes: "true",
    };

    const configuredPriceId = getStripePriceIdForTier(plan.tier);
    if (configuredPriceId) {
      params["line_items[0][price]"] = configuredPriceId;
      params["line_items[0][quantity]"] = "1";
    } else {
      params["line_items[0][price_data][currency]"] = "jpy";
      params["line_items[0][price_data][unit_amount]"] = String(plan.price_jpy);
      params["line_items[0][price_data][recurring][interval]"] = "month";
      params["line_items[0][price_data][product_data][name]"] = `Astralia ${plan.name} プラン`;
      params["line_items[0][price_data][product_data][description]"] =
        `${plan.tagline}（毎月 ${plan.monthly_credits.toLocaleString()} cr 付与）`;
      params["line_items[0][quantity]"] = "1";
    }

    const session = await stripeRequest<{ id: string; url: string }>(
      "checkout/sessions",
      "POST",
      params
    );
    return jsonResponse({ url: session.url, session_id: session.id });
  }

  // Stripe Checkout 完了後の即時検証・反映
  if (path === "/api/billing/verify" && method === "POST") {
    const user = await requireUser(req);
    const body = (await req.json()) as { session_id?: string };
    const sessionId = (body.session_id || "").trim();
    if (!sessionId) throw new ApiError(400, "session_id が必要です。");

    const session = await stripeRequest<{
      id: string;
      status?: string;
      payment_status?: string;
      customer?: string;
      subscription?: string;
      metadata?: Record<string, string>;
    }>(`checkout/sessions/${encodeURIComponent(sessionId)}`, "GET");

    if (session.metadata?.user_id && Number(session.metadata.user_id) !== user.id) {
      throw new ApiError(403, "この決済セッションは別アカウントのものです。");
    }

    const isPaid =
      session.payment_status === "paid" ||
      session.payment_status === "no_payment_required" ||
      session.status === "complete";
    if (!isPaid) {
      throw new ApiError(400, "決済の完了が確認できませんでした。");
    }

    const planTier = Number(session.metadata?.plan_tier || 2);
    let periodEnd: number | null = null;
    if (session.subscription) {
      try {
        const sub = await stripeRequest<{ current_period_end?: number }>(
          `subscriptions/${encodeURIComponent(session.subscription)}`,
          "GET"
        );
        if (typeof sub.current_period_end === "number") {
          periodEnd = sub.current_period_end;
        }
      } catch {
        // ignore optional lookup
      }
    }

    const updated = await applySubscriptionToUser({
      userId: user.id,
      planTier,
      customerId: session.customer || user.stripe_customer_id,
      subscriptionId: session.subscription || user.stripe_subscription_id,
      status: "active",
      currentPeriodEndUnix: periodEnd,
      grantCreditsIfNewSub: true,
    });

    return jsonResponse({
      verified: true,
      user: updated ? serializeUser(updated) : serializeUser(user),
    });
  }

  // Stripe カスタマーポータル（解約・カード変更・領収書）
  if (path === "/api/billing/portal" && method === "POST") {
    const user = await requireUser(req);
    if (!user.stripe_customer_id) {
      throw new ApiError(400, "まだStripeのご契約履歴がありません。");
    }
    const origin = getAppOrigin(req);
    const portal = await stripeRequest<{ url: string }>(
      "billing_portal/sessions",
      "POST",
      {
        customer: user.stripe_customer_id,
        return_url: origin,
      }
    );
    return jsonResponse({ url: portal.url });
  }

  if (path === "/api/thinking-levels" && method === "GET") {
    return jsonResponse({ levels: THINKING_LEVELS });
  }

  if (path === "/api/auth/register" && method === "POST") {
    const body = (await req.json()) as {
      username?: string;
      email?: string;
      password?: string;
    };
    const uname = (body.username || "").trim();
    const mail = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (uname.length < 2 || uname.length > 32) {
      throw new ApiError(400, "ユーザー名は2〜32文字にしてください。");
    }
    if (!mail.includes("@")) {
      throw new ApiError(400, "正しいメールアドレスを入力してください。");
    }
    if (password.length < 6) {
      throw new ApiError(400, "パスワードは6文字以上にしてください。");
    }

    const existing = await sbRequest<Array<{ id: number; username: string; email: string }>>(
      "astralia_users?select=id,username,email"
    );
    if (existing.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw new ApiError(400, "このユーザー名はすでに登録されています。");
    }
    if (existing.some((u) => u.email.toLowerCase() === mail)) {
      throw new ApiError(400, "このメールアドレスはすでに登録されています。");
    }

    const isFirst = existing.length === 0;
    const inserted = await sbRequest<UserRow[]>("astralia_users", {
      method: "POST",
      prefer: "return=representation",
      body: {
        username: uname,
        email: mail,
        password_hash: hashPassword(password),
        role: isFirst ? "OWNER" : "USER",
        plan_tier: isFirst ? 4 : 1,
        credits: isFirst ? null : 100,
        is_unlimited_credits: isFirst,
        is_banned: false,
      },
    });
    const created = inserted[0];
    return jsonResponse({
      access_token: signJwt(created.id),
      token_type: "bearer",
      is_owner_assigned: isFirst,
      user: serializeUser(created),
    });
  }

  if (path === "/api/auth/login" && method === "POST") {
    const body = (await req.json()) as { identifier?: string; password?: string };
    const idKey = (body.identifier || "").trim().toLowerCase();
    const password = body.password || "";
    if (!idKey || !password) {
      throw new ApiError(400, "ユーザー名（またはメール）とパスワードを入力してください。");
    }

    const allUsers = await sbRequest<UserRow[]>("astralia_users?select=*");
    const found = allUsers.find(
      (u) => u.username.toLowerCase() === idKey || u.email.toLowerCase() === idKey
    );
    if (!found || !verifyPassword(password, found.password_hash)) {
      throw new ApiError(401, "ユーザー名（またはメール）かパスワードが違います。");
    }
    if (found.is_banned) {
      throw new ApiError(403, "このアカウントは利用停止されています。");
    }

    return jsonResponse({
      access_token: signJwt(found.id),
      token_type: "bearer",
      user: serializeUser(found),
    });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const user = await requireUser(req);
    return jsonResponse({ user: serializeUser(user) });
  }

  if (path === "/api/auth/daily-bonus" && method === "POST") {
    const user = await requireUser(req);
    if (user.is_unlimited_credits) {
      return jsonResponse({
        claimed: false,
        message: "無限クレジットアカウントのため不要です。",
        user: serializeUser(user),
      });
    }
    const today = new Date().toISOString().slice(0, 10);
    if (user.last_daily_bonus_
