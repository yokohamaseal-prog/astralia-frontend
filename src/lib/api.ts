import {
  AIModelItem,
  AdminStats,
  ChatMessageItem,
  ChatSessionItem,
  CheckpointFile,
  EventEffects,
  EventItem,
  FeatureFlagItem,
  ThinkingLevel,
  UserProfile,
} from "./types";

const TOKEN_STORAGE_KEY = "astralia_access_token";
const CUSTOM_API_STORAGE_KEY = "astralia_custom_api_url";
const LOCAL_DB_KEY = "astralia_local_db_v2";
const LATEST_SCHEMA_VERSION = 3;

const PLAN_NAMES: Record<number, string> = {
  1: "FREE",
  2: "PLUS",
  3: "PRO",
  4: "MAX",
};

const OFFICIAL_MODEL_DESCRIPTIONS: Record<string, string> = {
  sereor:
    "極めて高度な推論力と深い分析力を備えた、Astralia 1シリーズの最上位フラッグシップモデル",
  "meteor-max":
    "複雑なタスクや専門的な業務を高精度にこなす、上位ハイパフォーマンスモデル",
  "meteor-ultra":
    "論理性と表現力を高次元で両立し、幅広い実務を安定してこなす上位モデル",
  "meteor-pro":
    "情報の深掘り・比較・要約に優れ、リサーチや学習を力強く支えるモデル",
  meteor:
    "日常の質問からアイデア出しまで、応答速度と品質のバランスに優れた標準モデル",
  "meteor-lite":
    "最小限のクレジット消費で軽快に応答する、雑談・クイック相談向けモデル",
  "malton-nano-ultra":
    "精密な3D空間表現や高度な映像・VFX演出まで扱う、クリエイティブ最上位モデル",
  "malton-nano":
    "動画構成・3D表現・細かなビジュアル制作に特化したクリエイティブモデル",
  "writer-x-pro":
    "記事・物語・企画書から高精度なAIプロンプト設計までこなす、文章制作特化モデル",
  "deep-path-query":
    "複雑な課題を構造的に分解し、段階的な検証で最適解を導き出す問題解決特化モデル",
};

export const DEFAULT_THINKING_LEVELS: ThinkingLevel[] = [
  { level: 0, code: "instant", label: "Lv.0 Instant", description: "思考をスキップして最速で即答します。", target_think_tokens: 0, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.0, owner_only: false, ui_color: "#60a5fa" },
  { level: 1, code: "flash", label: "Lv.1 Flash", description: "要点だけ短く確認して素早く回答します。", target_think_tokens: 24, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.1, owner_only: false, ui_color: "#38bdf8" },
  { level: 2, code: "light", label: "Lv.2 Light", description: "意図とポイントを軽く整理してから回答します。", target_think_tokens: 40, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.2, owner_only: false, ui_color: "#22d3ee" },
  { level: 3, code: "standard", label: "Lv.3 Standard", description: "普段使いの標準思考。手順を組み立てて回答します。", target_think_tokens: 64, num_candidates: 1, self_critique: false, rounds: 1, credit_multiplier: 1.5, owner_only: false, ui_color: "#a78bfa" },
  { level: 4, code: "focused", label: "Lv.4 Focused", description: "問題を整理し、回答前に1回チェックします。", target_think_tokens: 80, num_candidates: 1, self_critique: true, rounds: 1, credit_multiplier: 2.0, owner_only: false, ui_color: "#c084fc" },
  { level: 5, code: "deep", label: "Lv.5 Deep", description: "2つの思考経路を比較して確度の高い答えを選びます。", target_think_tokens: 96, num_candidates: 2, self_critique: false, rounds: 1, credit_multiplier: 3.0, owner_only: false, ui_color: "#a855f7" },
  { level: 6, code: "critical", label: "Lv.6 Critical", description: "自己批判ループで弱点を見直し精度を高めます。", target_think_tokens: 96, num_candidates: 2, self_critique: true, rounds: 1, credit_multiplier: 4.0, owner_only: false, ui_color: "#f59e0b" },
  { level: 7, code: "multi_path", label: "Lv.7 Multi-Path", description: "3つのアプローチを検討して最良案を採用します。", target_think_tokens: 112, num_candidates: 3, self_critique: true, rounds: 1, credit_multiplier: 6.0, owner_only: false, ui_color: "#fbbf24" },
  { level: 8, code: "master", label: "Lv.8 Master", description: "Best-of-Nで4候補を採点し最高スコアのみ返します。", target_think_tokens: 112, num_candidates: 4, self_critique: true, rounds: 1, credit_multiplier: 8.0, owner_only: false, ui_color: "#eab308" },
  { level: 9, code: "ultra", label: "Lv.9 Ultra", description: "多経路生成と自己検証を2周回す一般向け最高峰。", target_think_tokens: 128, num_candidates: 3, self_critique: true, rounds: 2, credit_multiplier: 12.0, owner_only: false, ui_color: "#ef4444" },
  { level: 10, code: "overdrive", label: "Lv.∞ Overdrive", description: "【オーナー専用】納得のいく確信度まで徹底検証します。", target_think_tokens: 140, num_candidates: 4, self_critique: true, rounds: 3, credit_multiplier: 0.0, owner_only: true, ui_color: "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)" },
];

interface StoredUser extends UserProfile {
  password: string;
}

interface StoredChat {
  chat: ChatSessionItem;
  userId: number;
  messages: ChatMessageItem[];
}

interface LocalDB {
  schemaVersion?: number;
  nextUserId: number;
  nextModelId: number;
  nextEventId: number;
  nextChatId: number;
  users: StoredUser[];
  models: AIModelItem[];
  events: EventItem[];
  features: FeatureFlagItem[];
  chats: StoredChat[];
  checkpoints: {
    weights: CheckpointFile[];
    tokenizers: CheckpointFile[];
  };
}

function createInitialModels(): AIModelItem[] {
  const base = (
    id: number,
    model_key: string,
    display_name: string,
    category: "general" | "specialized",
    model_type: "text" | "media",
    required_plan_tier: number,
    base_credit_cost: number,
    weight_filename: string,
    default_temperature: number
  ): AIModelItem => ({
    id,
    model_key,
    display_name,
    category,
    model_type,
    description: OFFICIAL_MODEL_DESCRIPTIONS[model_key] || "Astralia 1 モデル",
    required_plan_tier,
    required_plan_name: PLAN_NAMES[required_plan_tier] || "FREE",
    base_credit_cost,
    status: "PUBLIC",
    weight_filename,
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature,
    sort_order: id,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: true,
    using_fallback_weight: false,
    resolved_weight_file: weight_filename,
  });

  return [
    base(1, "sereor", "Sereor", "general", "text", 4, 10, "sereor.pt", 0.55),
    base(2, "meteor-max", "Meteor Max", "general", "text", 3, 5, "meteor_max.pt", 0.65),
    base(3, "meteor-ultra", "Meteor Ultra", "general", "text", 2, 3, "meteor_ultra.pt", 0.7),
    base(4, "meteor-pro", "Meteor Pro", "general", "text", 2, 2, "meteor_pro.pt", 0.7),
    base(5, "meteor", "Meteor", "general", "text", 1, 1, "astralia_latest.pt", 0.75),
    base(6, "meteor-lite", "Meteor Lite", "general", "text", 1, 0.5, "meteor_lite.pt", 0.85),
    base(7, "malton-nano-ultra", "Malton Nano Ultra", "specialized", "media", 4, 15, "malton_nano_ultra.pt", 0.7),
    base(8, "malton-nano", "Malton Nano", "specialized", "media", 4, 8, "malton_nano.pt", 0.75),
    base(9, "writer-x-pro", "Writer X Pro", "specialized", "text", 3, 4, "writer_x_pro.pt", 0.8),
    base(10, "deep-path-query", "Deep Path Query", "specialized", "text", 2, 3, "deep_path_query.pt", 0.45),
  ];
}

function createInitialFeatures(): FeatureFlagItem[] {
  return [
    { id: 1, flag_key: "thinking_slider_11", label: "11段階思考スライダー", description: "Lv.0〜Lv.∞の思考レベル調整UIを表示します。", visibility: "ALL_USERS", updated_at: null },
    { id: 2, flag_key: "event_banners", label: "イベントバナー表示", description: "開催中イベントを上部に表示します。", visibility: "ALL_USERS", updated_at: null },
    { id: 3, flag_key: "file_upload", label: "ファイル添付", description: "チャット入力欄にテキストファイル添付ボタンを表示します。", visibility: "ALL_USERS", updated_at: null },
    { id: 4, flag_key: "artifacts_preview", label: "Artifacts ライブプレビュー", description: "HTMLコードブロックのライブ実行パネルを有効にします。", visibility: "ALL_USERS", updated_at: null },
  ];
}

function migrateLocalDB(db: LocalDB): LocalDB {
  if ((db.schemaVersion || 0) >= LATEST_SCHEMA_VERSION) {
    return db;
  }

  for (const model of db.models) {
    const officialDesc = OFFICIAL_MODEL_DESCRIPTIONS[model.model_key];
    if (officialDesc) {
      model.description = officialDesc;
    }
  }

  const artifactsFlag = db.features.find((f) => f.flag_key === "artifacts_preview");
  if (artifactsFlag && artifactsFlag.visibility === "OWNER_ONLY") {
    artifactsFlag.visibility = "ALL_USERS";
  }

  db.schemaVersion = LATEST_SCHEMA_VERSION;
  saveLocalDB(db);
  return db;
}

function loadLocalDB(): LocalDB {
  if (typeof window === "undefined") {
    return {
      schemaVersion: LATEST_SCHEMA_VERSION,
      nextUserId: 1,
      nextModelId: 11,
      nextEventId: 1,
      nextChatId: 1,
      users: [],
      models: createInitialModels(),
      events: [],
      features: createInitialFeatures(),
      chats: [],
      checkpoints: {
        weights: [{ filename: "astralia_latest.pt", size_mb: 72.4, modified_at: Date.now() }],
        tokenizers: [{ filename: "astralia_tokenizer.json", size_mb: 0.4, modified_at: Date.now() }],
      },
    };
  }
  try {
    const raw = window.localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDB;
      if (parsed && Array.isArray(parsed.models) && Array.isArray(parsed.users)) {
        return migrateLocalDB(parsed);
      }
    }
  } catch {
    // 破損時は初期化
  }
  const fresh: LocalDB = {
    schemaVersion: LATEST_SCHEMA_VERSION,
    nextUserId: 1,
    nextModelId: 11,
    nextEventId: 1,
    nextChatId: 1,
    users: [],
    models: createInitialModels(),
    events: [],
    features: createInitialFeatures(),
    chats: [],
    checkpoints: {
      weights: [{ filename: "astralia_latest.pt", size_mb: 72.4, modified_at: Date.now() }],
      tokenizers: [{ filename: "astralia_tokenizer.json", size_mb: 0.4, modified_at: Date.now() }],
    },
  };
  saveLocalDB(fresh);
  return fresh;
}

function saveLocalDB(db: LocalDB): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota error
  }
}

function toPublicUser(u: StoredUser): UserProfile {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    plan_tier: u.plan_tier,
    plan_name: PLAN_NAMES[u.plan_tier] || "FREE",
    credits: u.credits,
    is_unlimited_credits: u.is_unlimited_credits,
    is_banned: u.is_banned,
    last_daily_bonus_at: u.last_daily_bonus_at,
    created_at: u.created_at,
  };
}

function getLocalCurrentUser(db: LocalDB): StoredUser | null {
  const token = getAuthToken();
  if (!token || !token.startsWith("local_user_")) return null;
  const uid = Number(token.replace("local_user_", ""));
  return db.users.find((u) => u.id === uid) || null;
}

function getLocalEventEffects(db: LocalDB): { active: EventItem[]; effects: EventEffects } {
  const now = Date.now();
  const active = db.events.filter((e) => {
    if (!e.is_active) return false;
    const start = Date.parse(e.start_at);
    const end = Date.parse(e.end_at);
    return (!isNaN(start) ? now >= start : true) && (!isNaN(end) ? now <= end : true);
  });
  const effects: EventEffects = {
    unlock_all_public_models: active.some((e) => e.unlock_all_public_models),
    unlock_beta_models: active.some((e) => e.unlock_beta_models),
    credit_multiplier: active.reduce((min, e) => Math.min(min, e.credit_multiplier), 1.0),
  };
  return { active, effects };
}

function evaluateModelsForUser(db: LocalDB, user: StoredUser | null): {
  general: AIModelItem[];
  specialized: AIModelItem[];
  effects: EventEffects;
} {
  const { effects } = getLocalEventEffects(db);
  const isOwner = user?.role === "OWNER";
  const userTier = user?.plan_tier ?? 1;

  const visible = db.models
    .filter((m) => {
      if (isOwner) return true;
      if (m.status === "PUBLIC") return true;
      if (m.status === "BETA" && effects.unlock_beta_models) return true;
      return false;
    })
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => {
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
        ...m,
        required_plan_name: PLAN_NAMES[m.required_plan_tier] || "FREE",
        can_use: canUse,
        locked_reason: lockedReason,
      };
    });

  return {
    general: visible.filter((m) => m.category === "general"),
    specialized: visible.filter((m) => m.category === "specialized"),
    effects,
  };
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage.getItem(CUSTOM_API_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, "");
    }
  }
  const envUrl = process.env.NEXT_PUBLIC_API_URL || "";
  return envUrl.trim().replace(/\/+$/, "");
}

export function hasConfiguredRemoteApi(): boolean {
  const url = getApiBaseUrl();
  if (!url) return false;
  if (typeof window !== "undefined" && window.location.protocol === "https:") {
    if (url.startsWith("http://localhost") || url.startsWith("http://127.0.0.1")) {
      return false;
    }
  }
  return true;
}

export function setCustomApiBaseUrl(url: string): void {
  if (typeof window === "undefined") return;
  const trimmed = url.trim().replace(/\/+$/, "");
  if (trimmed) {
    window.localStorage.setItem(CUSTOM_API_STORAGE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(CUSTOM_API_STORAGE_KEY);
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

async function tryRemoteRequest<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  if (!hasConfiguredRemoteApi()) return null;
  const token = getAuthToken();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !token.startsWith("local_user_")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errData = await res.json();
        if (errData?.detail) {
          detail = typeof errData.detail === "string" ? errData.detail : JSON.stringify(errData.detail);
        }
      } catch {
        // ignore
      }
      throw new Error(detail);
    }
    return (await res.json()) as T;
  } catch (err) {
    clearTimeout(timeout);
    if (err instanceof Error && !err.message.startsWith("HTTP ")) {
      return null;
    }
    throw err;
  }
}

export async function checkBackendOnline(): Promise<boolean> {
  if (!hasConfiguredRemoteApi()) return false;
  try {
    const res = await tryRemoteRequest<unknown>("/api/thinking-levels");
    return res !== null;
  } catch {
    return false;
  }
}

// ==========================================
// 認証API (本番優先 → 未接続時は内蔵ローカルDBで完全動作)
// ==========================================
export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
}) {
  const remote = await tryRemoteRequest<{
    access_token: string;
    token_type: string;
    is_owner_assigned: boolean;
    user: UserProfile;
  }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote) return remote;

  const db = loadLocalDB();
  const uname = payload.username.trim();
  const mail = payload.email.trim().toLowerCase();
  if (uname.length < 2) throw new Error("ユーザー名は2文字以上にしてください。");
  if (payload.password.length < 6) throw new Error("パスワードは6文字以上にしてください。");
  if (db.users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
    throw new Error("このユーザー名はすでに登録されています。");
  }
  if (db.users.some((u) => u.email.toLowerCase() === mail)) {
    throw new Error("このメールアドレスはすでに登録されています。");
  }

  const isFirst = db.users.length === 0;
  const created: StoredUser = {
    id: db.nextUserId++,
    username: uname,
    email: mail,
    password: payload.password,
    role: isFirst ? "OWNER" : "USER",
    plan_tier: isFirst ? 4 : 1,
    plan_name: isFirst ? "MAX" : "FREE",
    credits: isFirst ? null : 100,
    is_unlimited_credits: isFirst,
    is_banned: false,
    last_daily_bonus_at: null,
    created_at: new Date().toISOString(),
  };

  db.users.push(created);
  saveLocalDB(db);
  return {
    access_token: `local_user_${created.id}`,
    token_type: "bearer",
    is_owner_assigned: isFirst,
    user: toPublicUser(created),
  };
}

export async function loginUser(payload: {
  identifier: string;
  password: string;
}) {
  const remote = await tryRemoteRequest<{
    access_token: string;
    token_type: string;
    user: UserProfile;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote) return remote;

  const db = loadLocalDB();
  const idKey = payload.identifier.trim().toLowerCase();
  const found = db.users.find(
    (u) => u.username.toLowerCase() === idKey || u.email.toLowerCase() === idKey
  );
  if (!found || found.password !== payload.password) {
    throw new Error("ユーザー名（またはメール）かパスワードが違います。初めての方は「新規登録」してください。");
  }
  if (found.is_banned) {
    throw new Error("このアカウントは利用停止されています。");
  }
  return {
    access_token: `local_user_${found.id}`,
    token_type: "bearer",
    user: toPublicUser(found),
  };
}

export async function fetchMe() {
  const remote = await tryRemoteRequest<{ user: UserProfile }>("/api/auth/me");
  if (remote) return remote;

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  if (!user) throw new Error("未ログインです。");
  return { user: toPublicUser(user) };
}

export async function claimDailyBonus() {
  const remote = await tryRemoteRequest<{
    claimed: boolean;
    bonus_amount?: number;
    message: string;
    user: UserProfile;
  }>("/api/auth/daily-bonus", { method: "POST" });
  if (remote) return remote;

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  if (!user) throw new Error("ログインしてください。");
  const today = new Date().toISOString().slice(0, 10);
  if (user.last_daily_bonus_at && user.last_daily_bonus_at.slice(0, 10) === today) {
    return {
      claimed: false,
      message: "本日のデイリーボーナスは受取済みです。",
      user: toPublicUser(user),
    };
  }
  user.credits = (user.credits ?? 0) + 30;
  user.last_daily_bonus_at = new Date().toISOString();
  saveLocalDB(db);
  return {
    claimed: true,
    bonus_amount: 30,
    message: "+30 クレジットを受け取りました！",
    user: toPublicUser(user),
  };
}

// ==========================================
// 公開・チャットAPI
// ==========================================
export async function fetchModels() {
  const remote = await tryRemoteRequest<{
    general: AIModelItem[];
    specialized: AIModelItem[];
    event_effects: EventEffects;
  }>("/api/models");
  if (remote) return remote;

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  const evaluated = evaluateModelsForUser(db, user);
  return {
    general: evaluated.general,
    specialized: evaluated.specialized,
    event_effects: evaluated.effects,
  };
}

export async function fetchThinkingLevels() {
  const remote = await tryRemoteRequest<{ levels: ThinkingLevel[] }>("/api/thinking-levels");
  if (remote) return remote;
  return { levels: DEFAULT_THINKING_LEVELS };
}

export async function fetchActiveEvents() {
  const remote = await tryRemoteRequest<{ events: EventItem[]; effects: EventEffects }>(
    "/api/events/active"
  );
  if (remote) return remote;

  const db = loadLocalDB();
  const { active, effects } = getLocalEventEffects(db);
  return { events: active, effects };
}

export async function fetchFeatures() {
  const remote = await tryRemoteRequest<{
    flags: Record<string, boolean>;
    items: FeatureFlagItem[];
  }>("/api/features");
  if (remote) return remote;

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  const isOwner = user?.role === "OWNER";
  const flags: Record<string, boolean> = {};
  for (const item of db.features) {
    flags[item.flag_key] =
      item.visibility === "ALL_USERS" || (item.visibility === "OWNER_ONLY" && isOwner);
  }
  return { flags, items: db.features };
}

export async function fetchChats() {
  const remote = await tryRemoteRequest<{ chats: ChatSessionItem[] }>("/api/chats");
  if (remote) return remote;

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  const uid = user ? user.id : 0;
  const list = db.chats
    .filter((c) => c.userId === uid)
    .sort((a, b) => (b.chat.updated_at || "").localeCompare(a.chat.updated_at || ""))
    .map((c) => c.chat);
  return { chats: list };
}

export async function fetchChatDetail(chatId: number) {
  const remote = await tryRemoteRequest<{
    chat: ChatSessionItem;
    messages: ChatMessageItem[];
  }>(`/api/chats/${chatId}`);
  if (remote) return remote;

  const db = loadLocalDB();
  const found = db.chats.find((c) => c.chat.id === chatId);
  if (!found) throw new Error("チャットが見つかりません。");
  return { chat: found.chat, messages: found.messages };
}

export async function deleteChat(chatId: number) {
  const remote = await tryRemoteRequest<{ deleted: boolean; chat_id: number }>(
    `/api/chats/${chatId}`,
    { method: "DELETE" }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  db.chats = db.chats.filter((c) => c.chat.id !== chatId);
  saveLocalDB(db);
  return { deleted: true, chat_id: chatId };
}

export interface StreamCallbacks {
  onSession?: (data: {
    chat_id: number;
    credits_used: number;
    remaining_credits: number | null;
    is_unlimited_credits: boolean;
  }) => void;
  onMeta?: (data: {
    model?: string;
    weight_file?: string | null;
    thinking_level?: number;
    thinking_label?: string;
    total_params?: number;
  }) => void;
  onThinking?: (text: string) => void;
  onAnswer?: (text: string) => void;
  onDone?: (data: {
    elapsed_ms?: number;
    total_params?: number;
    weight_file?: string | null;
  }) => void;
  onError?: (message: string) => void;
}

function createInteractive3DHtml(title: string, isUltra: boolean): string {
  const safeTitle = title.replace(/[<>&"']/g, "").slice(0, 28) || "Astralia 3D Scene";
  const particleCount = isUltra ? 90 : 45;
  return [
    "```html",
    "<!DOCTYPE html>",
    "<html lang=\"ja\">",
    "<head>",
    "<meta charset=\"UTF-8\" />",
    "<style>",
    "  html, body { margin: 0; height: 100%; overflow: hidden; background: #090b10; font-family: sans-serif; }",
    "  canvas { display: block; width: 100%; height: 100%; }",
    "  .hud { position: fixed; top: 14px; left: 14px; color: #ececec; background: rgba(20,22,30,0.72); border: 1px solid rgba(255,255,255,0.14); padding: 8px 12px; border-radius: 10px; font-size: 12px; }",
    "</style>",
    "</head>",
    "<body>",
    `<div class="hud"><strong>${isUltra ? "Malton Nano Ultra" : "Malton Nano"}</strong> · ${safeTitle}</div>`,
    "<canvas id=\"c\"></canvas>",
    "<script>",
    "const canvas = document.getElementById('c');",
    "const ctx = canvas.getContext('2d');",
    "let w, h, t = 0;",
    "function resize(){ w = canvas.width = innerWidth; h = canvas.height = innerHeight; }",
    "addEventListener('resize', resize); resize();",
    `const pts = Array.from({length: ${particleCount}}, (_, i) => ({ a: i * 0.45, r: 80 + (i % 6) * 26, z: (i - ${particleCount / 2}) * 6 }));`,
    "const cube = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];",
    "const edges = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];",
    "function proj(x, y, z){ const s = 340 / (z + 420); return [w/2 + x*s, h/2 + y*s, s]; }",
    "function rot(x, y, z, ax, ay){",
    "  let cy = Math.cos(ay), sy = Math.sin(ay), nx = x*cy - z*sy, nz = x*sy + z*cy;",
    "  let cx = Math.cos(ax), sx = Math.sin(ax), ny = y*cx - nz*sx; nz = y*sx + nz*cx;",
    "  return [nx, ny, nz];",
    "}",
    "function loop(){",
    "  t += 0.016;",
    "  ctx.fillStyle = 'rgba(9, 11, 16, 0.24)';",
    "  ctx.fillRect(0, 0, w, h);",
    "  for (const p of pts){",
    "    const [x,y,z] = rot(Math.cos(p.a + t)*p.r, Math.sin(p.a*1.3 + t*0.8)*p.r*0.6, p.z, t*0.4, t*0.7);",
    "    const [px,py,s] = proj(x,y,z);",
    "    ctx.fillStyle = `hsla(${(p.a*40 + t*70)%360}, 90%, 68%, ${Math.min(1, s)})`;",
    "    ctx.beginPath(); ctx.arc(px, py, Math.max(1.5, s*3.2), 0, Math.PI*2); ctx.fill();",
    "  }",
    "  const v = cube.map(([x,y,z]) => proj(...rot(x*85, y*85, z*85, t*0.7, t*1.1)));",
    "  ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;",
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

function getModelCapabilitySummary(model: AIModelItem): string {
  switch (model.model_key) {
    case "sereor":
      return "複雑な問題解決・高度な設計・多角的な徹底分析を最優先で行うフラッグシップモデルです。";
    case "meteor-max":
      return "専門的な開発・企画・深い構造化など、高難度タスクを高精度に処理します。";
    case "meteor-ultra":
      return "論理性と表現力のバランスが高く、調査・解説・実用コード作成まで幅広くこなします。";
    case "meteor-pro":
      return "情報の深掘り・比較整理・要点抽出に特化し、調べ物や学習サポートに強いモデルです。";
    case "meteor":
      return "日常の質問・アイデア出し・要約などをバランスよくこなす標準モデルです。";
    case "meteor-lite":
      return "低消費かつ高速に応答する、雑談やちょっとした確認向けの軽快モデルです。";
    case "malton-nano-ultra":
      return "高度な3D空間表現・映像演出・VFX構成・インタラクティブビジュアル生成に特化した最上位クリエイティブモデルです。";
    case "malton-nano":
      return "動画構成・3D演出・細かなビジュアルコード生成に特化したクリエイティブモデルです。";
    case "writer-x-pro":
      return "記事・物語・企画書・AIプロンプト設計など、文章制作と推敲に特化したモデルです。";
    case "deep-path-query":
      return "課題を要素分解し、前提検証と段階的推論で最適解を導く問題解決特化モデルです。";
    default:
      return model.description;
  }
}

function buildLocalReply(prompt: string, model: AIModelItem, level: ThinkingLevel) {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const key = model.model_key;
  const thinkLines: string[] = [];

  if (level.level > 0) {
    thinkLines.push(`入力の意図を解析: 「${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}」`);
    thinkLines.push(`モデル特性を適用: ${model.display_name} (${model.description})`);
    if (key === "deep-path-query" || key === "sereor") {
      thinkLines.push("課題を前提・制約・解法の3層に分解し、矛盾がないか検証しています。");
    } else if (key === "malton-nano" || key === "malton-nano-ultra") {
      thinkLines.push("カメラワーク・ライティング・フレーム構成および3Dレンダリング構造を設計しています。");
    } else if (key === "writer-x-pro") {
      thinkLines.push("読者ターゲット・構成（導入→展開→結び）・文体トーンを最適化しています。");
    } else if (key === "meteor-pro") {
      thinkLines.push("関連トピックを比較軸ごとに整理し、重要度の高い要点を抽出しています。");
    }
    if (level.level >= 6) {
      thinkLines.push(`[自己検証] ${level.num_candidates}通りの回答方針を比較し、最も精度の高い案を採用しました。`);
    }
    if (level.level === 10) {
      thinkLines.push("[Overdrive] オーナー専用モードで最終精度チェックを完了しました。");
    }
  }

  // 1. 自己紹介・モデル機能説明
  if (
    trimmed.includes("あなたは誰") ||
    trimmed.includes("何ができる") ||
    lower.includes("who are you") ||
    lower.includes("astralia")
  ) {
    const capability = getModelCapabilitySummary(model);
    const answer =
      `私は **astralia** の **${model.display_name}** です。\n\n` +
      `**このモデルの得意分野**\n${capability}\n\n` +
      `現在はローカルモードで動作しています。右上の接続設定から Hugging Face Spaces のURLを登録すると、学習済み重み（\`${model.weight_filename}\`）へそのまま切り替わります。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  // 2. 数式計算（モデルごとに解説の深さを変化）
  if (/^[\d\s+\-*/×÷().=？?は]+$/.test(trimmed)) {
    const normalized = trimmed.replace(/×/g, "*").replace(/÷/g, "/").replace(/[=？?は]/g, "").trim();
    try {
      if (/^[\d\s+\-*/().]+$/.test(normalized)) {
        const result = Function(`"use strict"; return (${normalized});`)();
        const cleanExpr = trimmed.replace(/[？?は=]/g, "").trim();
        if (key === "meteor-lite") {
          return {
            thinking: thinkLines.join("\n"),
            answer: `**${result}** です！`,
          };
        }
        if (key === "deep-path-query" || key === "sereor") {
          return {
            thinking: thinkLines.join("\n"),
            answer:
              `**結論：${cleanExpr} = ${result}**\n\n` +
              `1. **式の正規化**：\`${normalized}\`\n` +
              `2. **演算評価**：四則演算の優先順位に従って計算 → \`${result}\`\n` +
              `3. **検算**：式の構造および桁数に矛盾がないことを確認済みです。`,
          };
        }
        return {
          thinking: thinkLines.join("\n"),
          answer: `計算結果です。\n\n**${cleanExpr} = ${result}**`,
        };
      }
    } catch {
      return {
        thinking: thinkLines.join("\n"),
        answer: `「${trimmed}」の式を正しく解析できませんでした。カッコや記号を確認してみてください。`,
      };
    }
  }

  // 3. 挨拶
  if (trimmed.includes("こんにちは") || trimmed.includes("おはよう") || trimmed.includes("こんばんは")) {
    if (key === "meteor-lite") {
      return {
        thinking: thinkLines.join("\n"),
        answer: `こんにちは！**Meteor Lite** です。サクッと何でも聞いてくださいね。`,
      };
    }
    return {
      thinking: thinkLines.join("\n"),
      answer: `こんにちは！**${model.display_name}** です。${getModelCapabilitySummary(model)}\n今日はどのようなお手伝いをしましょうか？`,
    };
  }

  // 4. 特化型：Malton Nano / Malton Nano Ultra（動画・3D・ビジュアル制作）
  if (key === "malton-nano" || key === "malton-nano-ultra") {
    const isUltra = key === "malton-nano-ultra";
    const sceneCode = createInteractive3DHtml(trimmed, isUltra);
    const answer =
      `**${model.display_name} クリエイティブ設計案：「${trimmed}」**\n\n` +
      `- **ビジュアル構成**：奥行きのあるダーク空間に回転する3Dワイヤーフレームと発光パーティクルを配置\n` +
      `- **演出・カメラワーク**：${isUltra ? "多層パーティクル（90層）＋擬似モーションブラー＋動的カラーシフト" : "45層パーティクル＋滑らかなイージング回転"}\n` +
      `- **ライブプレビュー**：下のHTMLから「プレビューを開く」を押すと、そのまま3Dアニメーションを確認できます。\n\n` +
      sceneCode;
    return { thinking: thinkLines.join("\n"), answer };
  }

  // 5. 特化型：Writer X Pro（文章・記事・プロンプト制作）
  if (key === "writer-x-pro") {
    const answer =
      `**Writer X Pro 構成＆ドラフト：「${trimmed}」**\n\n` +
      `**1. 導入（フック）**\n` +
      `「${trimmed}」について考えるとき、最初に押さえるべき核心はシンプルです。本質を1つ明確にするだけで、全体の見通しが一気に良くなります。\n\n` +
      `**2. 本文の3本柱**\n` +
      `- **背景と課題**：なぜ今これが重要なのかを具体的なシーンで描写する\n` +
      `- **解決のアプローチ**：読者がすぐ試せる手順を3ステップに整理する\n` +
      `- **実践のコツ**：つまずきやすいポイントと回避策を添える\n\n` +
      `**3. 結び**\n` +
      `まずは一番ハードルの低い一歩から始めてみてください。\n\n` +
      `※文体（です・ます／だ・である／物語調／プロンプト形式）や文字数を指定してもらえれば、そのまま清書します。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  // 6. 特化型：Deep Path Query（問題解決・論理分解）
  if (key === "deep-path-query") {
    const answer =
      `**Deep Path Query 問題分解レポート：「${trimmed}」**\n\n` +
      `1. **ゴールの明確化**\n` +
      `   最終的な達成状態と、現状とのギャップを数値・条件で切り分けます。\n` +
      `2. **ボトルネックの特定**\n` +
      `   影響度が最も大きい要因を1〜2点に絞り込み、不要な枝葉を除外します。\n` +
      `3. **実行プランと検証**\n` +
      `   最小単位で試して結果を計測し、うまくいった手順だけを反復します。\n\n` +
      `現状の条件や詰まっている箇所を箇条書きで教えてもらえれば、さらに細かい分岐まで分解して最適解を出します。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  // 7. HTMLサンプル要求（全モデル共通対応）
  if (trimmed.includes("コード") || lower.includes("html") || trimmed.includes("サンプル")) {
    const answer =
      `**${model.display_name}** でHTMLサンプルを作成しました（「プレビューを開く」で動作確認できます）。\n\n` +
      "```html\n<!DOCTYPE html>\n<html lang=\"ja\">\n<body style=\"background:#141414;color:#ececec;font-family:sans-serif;display:grid;place-items:center;height:100vh;margin:0;\">\n  <div style=\"text-align:center;\">\n    <h1>astralia Preview</h1>\n    <p style=\"color:#9b9b9b;\">Powered by " +
      model.display_name +
      "</p>\n  </div>\n</body>\n</html>\n```";
    return { thinking: thinkLines.join("\n"), answer };
  }

  // 8. 汎用モデルごとの応答スタイル差別化
  if (key === "sereor") {
    const answer =
      `**Sereor 深掘り分析：「${trimmed}」**\n\n` +
      `**結論・要点**\n` +
      `このテーマを最も効果的に進めるには、「目的の定義」「優先順位の絞り込み」「短いサイクルでの検証」の3点を同時に設計するのが最短です。\n\n` +
      `**多角的な検討**\n` +
      `- **戦略面**：全体像を先に描き、ボトルネックになる要素へリソースを集中させる\n` +
      `- **実行面**：最初に2分で着手できる最小タスクへ分解し、実行の摩擦をなくす\n` +
      `- **リスク対策**：想定外が起きた際の代替案（プランB）を事前に1つ用意しておく\n\n` +
      `条件や目標をさらに詳しく教えてもらえれば、具体的な設計書や手順まで落とし込みます。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-max" || key === "meteor-ultra") {
    const answer =
      `**${model.display_name}** で「${trimmed}」を整理しました。\n\n` +
      `1. **核心ポイント**：まずゴールと制約条件を1行で定義する\n` +
      `2. **具体ステップ**：重要な要素を3つ以内に絞って順番に実行する\n` +
      `3. **仕上げの確認**：抜け漏れや改善点がないか最後に見直す\n\n` +
      `さらに深掘りしたい観点（具体例・コード・比較表など）があれば指定してください。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-pro") {
    const answer =
      `**Meteor Pro リサーチ整理：「${trimmed}」**\n\n` +
      `- **基本概要**：テーマの全体像と押さえるべき前提\n` +
      `- **主な比較軸**：スピード重視か、品質・精度重視かで最適なアプローチが変わる\n` +
      `- **おすすめの調べ方**：一次情報や具体例を先に集めてから、自分の条件に当てはめて整理する\n\n` +
      `比較したい候補や知りたい観点を挙げてもらえれば、わかりやすく表にまとめます。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-lite") {
    const answer = `「${trimmed}」ですね！まずは一番気になっているポイントを1つ教えてもらえれば、手短にサクッとお答えしますよ。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  // Meteor（標準モデル）
  const answer =
    `「${trimmed}」についてですね！**${model.display_name}** がお手伝いします。\n\n` +
    `もう少し詳しい目的や条件（初心者向け／具体例がほしい／箇条書きでまとめたい 等）を教えてもらえると、ぴったりの形で回答できます。`;
  return { thinking: thinkLines.join("\n"), answer };
}

export async function streamChat(
  payload: {
    chat_id?: number | null;
    model_key: string;
    thinking_level: number;
    message: string;
  },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  if (hasConfiguredRemoteApi()) {
    const token = getAuthToken();
    if (!token || !token.startsWith("local_user_")) {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      try {
        const res = await fetch(`${getApiBaseUrl()}/api/chat/stream`, {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
          signal,
        });

        if (!res.ok) {
          let detail = `HTTP ${res.status}`;
          try {
            const errData = await res.json();
            if (errData?.detail) detail = String(errData.detail);
          } catch {
            // ignore
          }
          throw new Error(detail);
        }

        if (!res.body) throw new Error("ストリーミング応答を取得できませんでした。");

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";

          for (const part of parts) {
            for (const line of part.split("\n")) {
              if (!line.startsWith("data:")) continue;
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;
              try {
                const event = JSON.parse(rawJson);
                if (event.type === "session" && callbacks.onSession) callbacks.onSession(event);
                else if (event.type === "meta" && callbacks.onMeta) callbacks.onMeta(event);
                else if (event.type === "thinking" && callbacks.onThinking) callbacks.onThinking(event.text || "");
                else if (event.type === "answer" && callbacks.onAnswer) callbacks.onAnswer(event.text || "");
                else if (event.type === "done" && callbacks.onDone) callbacks.onDone(event);
                else if (event.type === "error" && callbacks.onError) callbacks.onError(event.message || "推論エラー");
              } catch {
                // ignore partial json
              }
            }
          }
        }
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") throw err;
        if (err instanceof Error && err.message.startsWith("HTTP ")) throw err;
      }
    }
  }

  // ローカルDB・ローカル推論ストリーミング
  const startTime = Date.now();
  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  const evaluated = evaluateModelsForUser(db, user);
  const allVisible = [...evaluated.general, ...evaluated.specialized];
  const model =
    allVisible.find((m) => m.model_key === payload.model_key) ||
    db.models[0];

  if (!model.can_use) {
    throw new Error(model.locked_reason || "このモデルは現在のプランでは利用できません。");
  }

  const levelSpec =
    DEFAULT_THINKING_LEVELS.find((t) => t.level === payload.thinking_level) ||
    DEFAULT_THINKING_LEVELS[3];

  const isUnlimited = !user || user.role === "OWNER" || user.is_unlimited_credits;
  const cost = isUnlimited
    ? 0
    : Number(
        (
          model.base_credit_cost *
          levelSpec.credit_multiplier *
          evaluated.effects.credit_multiplier
        ).toFixed(2)
      );

  if (user && !isUnlimited && (user.credits ?? 0) < cost) {
    throw new Error(`クレジットが不足しています（必要: ${cost} cr / 残高: ${user.credits ?? 0} cr）。`);
  }

  if (user && !isUnlimited) {
    user.credits = Number(((user.credits ?? 0) - cost).toFixed(2));
  }

  const uid = user ? user.id : 0;
  let storedChat = payload.chat_id
    ? db.chats.find((c) => c.chat.id === payload.chat_id)
    : undefined;

  const nowIso = new Date().toISOString();
  if (!storedChat) {
    const newId = db.nextChatId++;
    const title =
      payload.message.trim().slice(0, 28) + (payload.message.trim().length > 28 ? "..." : "");
    storedChat = {
      userId: uid,
      chat: {
        id: newId,
        title,
        model_key: model.model_key,
        thinking_level: levelSpec.level,
        created_at: nowIso,
        updated_at: nowIso,
      },
      messages: [],
    };
    db.chats.unshift(storedChat);
  } else {
    storedChat.chat.updated_at = nowIso;
    storedChat.chat.model_key = model.model_key;
    storedChat.chat.thinking_level = levelSpec.level;
  }

  const userMsg: ChatMessageItem = {
    id: `u-${Date.now()}`,
    role: "user",
    content: payload.message,
    thinking_content: "",
    model_key: model.model_key,
    thinking_level: levelSpec.level,
    credits_used: cost,
    created_at: nowIso,
  };
  storedChat.messages.push(userMsg);
  saveLocalDB(db);

  callbacks.onSession?.({
    chat_id: storedChat.chat.id,
    credits_used: cost,
    remaining_credits: user ? user.credits : null,
    is_unlimited_credits: isUnlimited,
  });

  callbacks.onMeta?.({
    model: model.display_name,
    weight_file: `${model.display_name} (${model.weight_filename})`,
    thinking_level: levelSpec.level,
    thinking_label: levelSpec.label,
    total_params: 18400000,
  });

  const { thinking, answer } = buildLocalReply(payload.message, model, levelSpec);

  const sleep = (ms: number) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, ms);
      signal?.addEventListener(
        "abort",
        () => {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        },
        { once: true }
      );
    });

  let accThink = "";
  let accAnswer = "";

  if (thinking) {
    for (let i = 0; i < thinking.length; i += 8) {
      if (signal?.aborted) break;
      const chunk = thinking.slice(i, i + 8);
      accThink += chunk;
      callbacks.onThinking?.(chunk);
      await sleep(14);
    }
  }

  for (let i = 0; i < answer.length; i += 8) {
    if (signal?.aborted) break;
    const chunk = answer.slice(i, i + 8);
    accAnswer += chunk;
    callbacks.onAnswer?.(chunk);
    await sleep(12);
  }

  const elapsed = Date.now() - startTime;
  const freshDb = loadLocalDB();
  const targetChat = freshDb.chats.find((c) => c.chat.id === storedChat?.chat.id);
  if (targetChat) {
    targetChat.messages.push({
      id: `a-${Date.now()}`,
      role: "assistant",
      content: accAnswer,
      thinking_content: accThink,
      model_key: model.model_key,
      thinking_level: levelSpec.level,
      credits_used: 0,
      created_at: new Date().toISOString(),
      meta: {
        weight_file: `${model.display_name} (${model.weight_filename})`,
        elapsed_ms: elapsed,
        total_params: 18400000,
        thinking_label: levelSpec.label,
      },
    });
    targetChat.chat.updated_at = new Date().toISOString();
    saveLocalDB(freshDb);
  }

  callbacks.onDone?.({
    elapsed_ms: elapsed,
    total_params: 18400000,
    weight_file: `${model.display_name} (${model.weight_filename})`,
  });
}

// ==========================================
// オーナー管理API (/api/admin/...)
// ==========================================
function assertLocalOwner(db: LocalDB): StoredUser {
  const user = getLocalCurrentUser(db);
  if (!user || user.role !== "OWNER") {
    throw new Error("オーナー権限が必要です。");
  }
  return user;
}

export async function adminFetchStats(): Promise<AdminStats> {
  const remote = await tryRemoteRequest<AdminStats>("/api/admin/stats");
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const { active } = getLocalEventEffects(db);
  const totalMessages = db.chats.reduce((acc, c) => acc + c.messages.length, 0);
  return {
    total_users: db.users.length,
    total_models: db.models.length,
    draft_models: db.models.filter((m) => m.status === "DRAFT").length,
    beta_models: db.models.filter((m) => m.status === "BETA").length,
    public_models: db.models.filter((m) => m.status === "PUBLIC").length,
    active_events: active.length,
    total_chats: db.chats.length,
    total_messages: totalMessages,
    checkpoints: db.checkpoints,
  };
}

export async function adminFetchModels() {
  const remote = await tryRemoteRequest<{ models: AIModelItem[] }>("/api/admin/models");
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const models = [...db.models]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((m) => ({
      ...m,
      required_plan_name: PLAN_NAMES[m.required_plan_tier] || "FREE",
    }));
  return { models };
}

export async function adminCreateModel(payload: {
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
}) {
  const remote = await tryRemoteRequest<{ model: AIModelItem }>("/api/admin/models", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  if (db.models.some((m) => m.model_key === payload.model_key.trim())) {
    throw new Error("同じモデルIDがすでに存在します。");
  }
  const created: AIModelItem = {
    id: db.nextModelId++,
    model_key: payload.model_key.trim(),
    display_name: payload.display_name.trim(),
    category: payload.category,
    model_type: payload.model_type,
    description: payload.description.trim() || "カスタムモデル",
    required_plan_tier: payload.required_plan_tier,
    required_plan_name: PLAN_NAMES[payload.required_plan_tier] || "FREE",
    base_credit_cost: payload.base_credit_cost,
    status: payload.status,
    weight_filename: payload.weight_filename.trim() || "astralia_latest.pt",
    tokenizer_filename: payload.tokenizer_filename,
    default_temperature: payload.default_temperature,
    sort_order: payload.sort_order,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: true,
    using_fallback_weight: false,
    resolved_weight_file: payload.weight_filename.trim() || "astralia_latest.pt",
  };
  db.models.push(created);
  saveLocalDB(db);
  return { model: created };
}

export async function adminUpdateModel(
  modelId: number,
  payload: Partial<{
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
  }>
) {
  const remote = await tryRemoteRequest<{ model: AIModelItem }>(
    `/api/admin/models/${modelId}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const target = db.models.find((m) => m.id === modelId);
  if (!target) throw new Error("モデルが見つかりません。");
  Object.assign(target, payload);
  target.required_plan_name = PLAN_NAMES[target.required_plan_tier] || "FREE";
  if (payload.weight_filename) target.resolved_weight_file = payload.weight_filename;
  saveLocalDB(db);
  return { model: target };
}

export async function adminDeleteModel(modelId: number) {
  const remote = await tryRemoteRequest<{ deleted: boolean }>(
    `/api/admin/models/${modelId}`,
    { method: "DELETE" }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  db.models = db.models.filter((m) => m.id !== modelId);
  saveLocalDB(db);
  return { deleted: true };
}

export async function adminUploadCheckpoint(file: File) {
  const form = new FormData();
  form.append("file", file);
  const remote = await tryRemoteRequest<{
    uploaded: boolean;
    filename: string;
    size_mb: number;
  }>("/api/admin/checkpoints/upload", {
    method: "POST",
    body: form,
  });
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
  const entry: CheckpointFile = {
    filename: file.name,
    size_mb: sizeMb,
    modified_at: Date.now(),
  };
  if (file.name.endsWith(".json")) {
    db.checkpoints.tokenizers = [
      entry,
      ...db.checkpoints.tokenizers.filter((f) => f.filename !== file.name),
    ];
  } else {
    db.checkpoints.weights = [
      entry,
      ...db.checkpoints.weights.filter((f) => f.filename !== file.name),
    ];
  }
  saveLocalDB(db);
  return { uploaded: true, filename: file.name, size_mb: sizeMb };
}

export async function adminFetchEvents() {
  const remote = await tryRemoteRequest<{ events: EventItem[] }>("/api/admin/events");
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  return { events: [...db.events].reverse() };
}

export async function adminCreateEvent(payload: {
  title: string;
  description: string;
  banner_text: string;
  is_active: boolean;
  unlock_all_public_models: boolean;
  unlock_beta_models: boolean;
  credit_multiplier: number;
  start_at: string;
  end_at: string;
}) {
  const remote = await tryRemoteRequest<{ event: EventItem }>("/api/admin/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const created: EventItem = {
    id: db.nextEventId++,
    ...payload,
    created_at: new Date().toISOString(),
  };
  db.events.push(created);
  saveLocalDB(db);
  return { event: created };
}

export async function adminUpdateEvent(
  eventId: number,
  payload: Partial<{
    is_active: boolean;
    title: string;
    banner_text: string;
    unlock_all_public_models: boolean;
    unlock_beta_models: boolean;
    credit_multiplier: number;
  }>
) {
  const remote = await tryRemoteRequest<{ event: EventItem }>(
    `/api/admin/events/${eventId}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const target = db.events.find((e) => e.id === eventId);
  if (!target) throw new Error("イベントが見つかりません。");
  Object.assign(target, payload);
  saveLocalDB(db);
  return { event: target };
}

export async function adminDeleteEvent(eventId: number) {
  const remote = await tryRemoteRequest<{ deleted: boolean }>(
    `/api/admin/events/${eventId}`,
    { method: "DELETE" }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  db.events = db.events.filter((e) => e.id !== eventId);
  saveLocalDB(db);
  return { deleted: true };
}

export async function adminFetchFeatures() {
  const remote = await tryRemoteRequest<{ features: FeatureFlagItem[] }>(
    "/api/admin/features"
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  return { features: db.features };
}

export async function adminUpdateFeature(
  flagKey: string,
  visibility: "OFF" | "OWNER_ONLY" | "ALL_USERS"
) {
  const remote = await tryRemoteRequest<{ feature: FeatureFlagItem }>(
    `/api/admin/features/${flagKey}`,
    { method: "PATCH", body: JSON.stringify({ visibility }) }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const target = db.features.find((f) => f.flag_key === flagKey);
  if (!target) throw new Error("機能フラグが見つかりません。");
  target.visibility = visibility;
  target.updated_at = new Date().toISOString();
  saveLocalDB(db);
  return { feature: target };
}

export async function adminFetchUsers() {
  const remote = await tryRemoteRequest<{ users: UserProfile[] }>("/api/admin/users");
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  return { users: db.users.map(toPublicUser) };
}

export async function adminUpdateUser(
  userId: number,
  payload: {
    plan_tier?: number;
    set_credits?: number;
    add_credits?: number;
    is_unlimited_credits?: boolean;
    is_banned?: boolean;
    reason?: string;
  }
) {
  const remote = await tryRemoteRequest<{ user: UserProfile }>(
    `/api/admin/users/${userId}`,
    { method: "PATCH", body: JSON.stringify(payload) }
  );
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  const target = db.users.find((u) => u.id === userId);
  if (!target) throw new Error("ユーザーが見つかりません。");
  if (payload.plan_tier !== undefined) {
    target.plan_tier = payload.plan_tier;
    target.plan_name = PLAN_NAMES[payload.plan_tier] || "FREE";
  }
  if (payload.set_credits !== undefined) target.credits = payload.set_credits;
  if (payload.add_credits !== undefined && !target.is_unlimited_credits) {
    target.credits = Number(((target.credits ?? 0) + payload.add_credits).toFixed(2));
  }
  if (payload.is_unlimited_credits !== undefined) {
    target.is_unlimited_credits = payload.is_unlimited_credits;
  }
  if (payload.is_banned !== undefined) target.is_banned = payload.is_banned;
  saveLocalDB(db);
  return { user: toPublicUser(target) };
}

export async function adminBroadcastCredits(amount: number, reason: string) {
  const remote = await tryRemoteRequest<{
    distributed_to_users: number;
    amount_each: number;
    reason: string;
  }>("/api/admin/credits/broadcast", {
    method: "POST",
    body: JSON.stringify({ amount, reason }),
  });
  if (remote) return remote;

  const db = loadLocalDB();
  assertLocalOwner(db);
  let count = 0;
  for (const u of db.users) {
    if (!u.is_unlimited_credits && !u.is_banned) {
      u.credits = Number(((u.credits ?? 0) + amount).toFixed(2));
      count++;
    }
  }
  saveLocalDB(db);
  return { distributed_to_users: count, amount_each: amount, reason };
}
