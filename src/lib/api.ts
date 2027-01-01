import {
  AIModelItem,
  AdminStats,
  ChatMessageItem,
  ChatSessionItem,
  EventEffects,
  EventItem,
  FeatureFlagItem,
  ThinkingLevel,
  UserProfile,
} from "./types";

const TOKEN_STORAGE_KEY = "astralia_access_token";
const CUSTOM_API_STORAGE_KEY = "astralia_custom_api_url";
const ADMIN_API_CODE_KEY = "astralia_admin_api_code";
const OWNER_SIM_STATE_KEY = "astralia_owner_credit_sim";

export interface ModelToolOption {
  id: string;
  label: string;
  hint: string;
}

export interface ModelProfile {
  powerRating: 1 | 2 | 3 | 4 | 5;
  tierLabel: string;
  accentColor: string;
  maxContextLabel: string;
  capabilities: string[];
  tools: ModelToolOption[];
  samplePrompts: string[];
}

export const MODEL_PROFILES: Record<string, ModelProfile> = {
  sereor: {
    powerRating: 5,
    tierLabel: "最上位 Flagship",
    accentColor: "#f59e0b",
    maxContextLabel: "超長文・全機能",
    capabilities: ["徹底分析", "高度設計", "3D/コード生成", "多段検証"],
    tools: [
      { id: "deep_analysis", label: "徹底分析", hint: "多角的な戦略・リスク・実行手順まで網羅" },
      { id: "system_design", label: "高度設計", hint: "アーキテクチャや仕様書レベルで設計" },
      { id: "code_build", label: "コード＋実行", hint: "動作するHTML/コードとプレビューを生成" },
      { id: "logic_verify", label: "多段検算", hint: "前提チェックと反証込みで最適解を導出" },
    ],
    samplePrompts: [
      "新しいAIサービスを立ち上げる戦略を徹底分析して",
      "複雑なアプリの設計書とサンプル画面を作って",
      "128 × 64 + 512 を検証付きで計算して",
    ],
  },
  "meteor-max": {
    powerRating: 4,
    tierLabel: "ハイエンド",
    accentColor: "#c084fc",
    maxContextLabel: "長文・専門実務",
    capabilities: ["専門実務", "高度コード", "構造化設計"],
    tools: [
      { id: "system_design", label: "構成・設計", hint: "実務レベルの構成案と手順を作成" },
      { id: "code_build", label: "コード生成", hint: "実用的なコードと動作サンプルを作成" },
      { id: "research_compare", label: "深掘り比較", hint: "複数の案を比較表で整理" },
    ],
    samplePrompts: [
      "Webアプリの構成と実装ステップを設計して",
      "HTMLでダッシュボードのサンプルを作って",
      "学習効率を最大化する1週間プランを組んで",
    ],
  },
  "meteor-ultra": {
    powerRating: 4,
    tierLabel: "上位バランス",
    accentColor: "#a855f7",
    maxContextLabel: "長文対応",
    capabilities: ["詳細解説", "実用コード", "手順化"],
    tools: [
      { id: "research_compare", label: "要点比較", hint: "メリット・デメリットを整理して比較" },
      { id: "code_build", label: "サンプル実装", hint: "すぐ動かせるコードを生成" },
    ],
    samplePrompts: [
      "プログラミング独学のロードマップを作って",
      "シンプルなタイマーアプリのHTMLを作って",
      "AIの仕組みをわかりやすく詳しく解説して",
    ],
  },
  "meteor-pro": {
    powerRating: 3,
    tierLabel: "リサーチ強化",
    accentColor: "#38bdf8",
    maxContextLabel: "中〜長文",
    capabilities: ["情報整理", "比較まとめ", "学習支援"],
    tools: [
      { id: "research_compare", label: "リサーチ整理", hint: "観点ごとの比較・要約を作成" },
      { id: "study_guide", label: "学習ノート", hint: "重要ポイントと確認問題を整理" },
    ],
    samplePrompts: [
      "集中して勉強するコツをわかりやすく比較して",
      "宇宙の成り立ちを学習ノート風にまとめて",
      "あなたは誰？何ができるの？",
    ],
  },
  meteor: {
    powerRating: 2,
    tierLabel: "標準モデル",
    accentColor: "#94a3b8",
    maxContextLabel: "標準",
    capabilities: ["日常Q&A", "要約", "アイデア出し"],
    tools: [
      { id: "brainstorm", label: "アイデア出し", hint: "切り口の違う案を3つ提案" },
    ],
    samplePrompts: [
      "あなたは誰？",
      "休日の面白い過ごし方を提案して",
      "12 × 5 は？",
    ],
  },
  "meteor-lite": {
    powerRating: 1,
    tierLabel: "超軽量・低消費",
    accentColor: "#34d399",
    maxContextLabel: "短文・即答",
    capabilities: ["最速応答", "低消費0.5cr", "雑談"],
    tools: [],
    samplePrompts: [
      "こんにちは！",
      "12 × 5 は？",
      "今日のひとことアドバイスをちょうだい",
    ],
  },
  "malton-nano-ultra": {
    powerRating: 5,
    tierLabel: "3D・映像最上位",
    accentColor: "#ec4899",
    maxContextLabel: "3D/VFX特化",
    capabilities: ["高密度3D生成", "VFX演出", "カメラワーク", "ライブ実行"],
    tools: [
      { id: "scene_3d_ultra", label: "高密度3D生成", hint: "多層パーティクル＋発光3Dシーンをライブ生成" },
      { id: "vfx_storyboard", label: "VFX・映像構成", hint: "タイムライン・カメラ・エフェクト演出を設計" },
      { id: "motion_shader", label: "モーション演出", hint: "速度カーブ・イージング設計を出力" },
    ],
    samplePrompts: [
      "ネオン空間を駆け抜けるサイバー3D演出を作って",
      "迫力あるOP映像のカメラワークとVFX構成を考えて",
      "光る惑星と軌道の3Dプレビューを作って",
    ],
  },
  "malton-nano": {
    powerRating: 4,
    tierLabel: "動画・3D特化",
    accentColor: "#f472b6",
    maxContextLabel: "ビジュアル特化",
    capabilities: ["3Dプレビュー", "動画絵コンテ", "ビジュアル設計"],
    tools: [
      { id: "scene_3d", label: "3Dプレビュー", hint: "回転3DビジュアルをHTMLでライブ生成" },
      { id: "vfx_storyboard", label: "動画絵コンテ", hint: "カット割りと演出プランを作成" },
    ],
    samplePrompts: [
      "回転する3Dキューブと星の演出を作って",
      "15秒ショート動画のカット割りを考えて",
      "近未来HUDのアニメーションを作って",
    ],
  },
  "writer-x-pro": {
    powerRating: 4,
    tierLabel: "文章・創作特化",
    accentColor: "#fb923c",
    maxContextLabel: "長文執筆特化",
    capabilities: ["記事・物語執筆", "推敲リライト", "プロンプト設計"],
    tools: [
      { id: "article_draft", label: "記事・構成執筆", hint: "導入・本文・結びの構成で執筆" },
      { id: "prompt_design", label: "プロンプト設計", hint: "AI向けの高精度プロンプトを作成" },
      { id: "rewrite_polish", label: "文章リライト", hint: "読みやすく洗練された表現に磨き上げ" },
    ],
    samplePrompts: [
      "未来の都市を舞台にしたショートストーリーを書いて",
      "動画編集のアイデアを出すための最強プロンプトを作って",
      "新サービス紹介のキャッチコピーと本文を書いて",
    ],
  },
  "deep-path-query": {
    powerRating: 4,
    tierLabel: "問題解決特化",
    accentColor: "#22d3ee",
    maxContextLabel: "論理分解特化",
    capabilities: ["要素分解", "原因特定", "段階検証"],
    tools: [
      { id: "root_cause", label: "課題・原因分解", hint: "ボトルネックと根本原因を構造化" },
      { id: "logic_verify", label: "論理・検算チェック", hint: "条件漏れや計算ミスをステップ検証" },
    ],
    samplePrompts: [
      "時間がない中で勉強と制作を両立する解決策を分解して",
      "(24 × 15) + (180 ÷ 6) を途中式と検算付きで解いて",
      "アプリが重くなる原因と直し方を段階的に整理して",
    ],
  },
};

export function getModelProfile(modelKey: string): ModelProfile {
  return (
    MODEL_PROFILES[modelKey] || {
      powerRating: 3,
      tierLabel: "カスタムモデル",
      accentColor: "#a78bfa",
      maxContextLabel: "標準",
      capabilities: ["汎用応答", "カスタム設定"],
      tools: [{ id: "brainstorm", label: "アイデア整理", hint: "要点を整理して回答" }],
      samplePrompts: ["あなたは誰？", "アイデアを3つ出して", "要点をまとめて"],
    }
  );
}

export const DEFAULT_THINKING_LEVELS: ThinkingLevel[] = [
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
  { level: 10, code: "overdrive", label: "Lv.∞ Overdrive", description: "【オーナー専用】納得のいく確信度まで徹底検証します。", target_think_tokens: 160, num_candidates: 4, self_critique: true, rounds: 3, credit_multiplier: 0.0, owner_only: true, ui_color: "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)" },
];

// ==========================================
// トークン・設定管理（Cookie + localStorage 二重保存）
// ==========================================
function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    if (part.slice(0, idx) === name) {
      return decodeURIComponent(part.slice(idx + 1));
    }
  }
  return null;
}

function writeCookie(name: string, value: string | null): void {
  if (typeof document === "undefined") return;
  if (value) {
    const maxAge = 60 * 60 * 24 * 30;
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  } else {
    document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  const fromStorage = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (fromStorage && !fromStorage.startsWith("local_user_")) return fromStorage;
  const fromCookie = readCookie(TOKEN_STORAGE_KEY);
  if (fromCookie && !fromCookie.startsWith("local_user_")) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, fromCookie);
    return fromCookie;
  }
  return null;
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    writeCookie(TOKEN_STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    writeCookie(TOKEN_STORAGE_KEY, null);
  }
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage.getItem(CUSTOM_API_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, "");
    }
  }
  return "";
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

export function getAdminApiCode(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(ADMIN_API_CODE_KEY) || "";
}

export function setAdminApiCode(code: string): void {
  if (typeof window === "undefined") return;
  const trimmed = code.trim();
  if (trimmed) {
    window.localStorage.setItem(ADMIN_API_CODE_KEY, trimmed);
  } else {
    window.localStorage.removeItem(ADMIN_API_CODE_KEY);
  }
}

// オーナー専用クレジット消費テストモード（UI確認用）
export function getCreditState(): {
  ownerSimulateCredits: boolean;
  ownerTestCredits: number;
} {
  if (typeof window === "undefined") {
    return { ownerSimulateCredits: false, ownerTestCredits: 100 };
  }
  try {
    const raw = window.localStorage.getItem(OWNER_SIM_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        ownerSimulateCredits?: boolean;
        ownerTestCredits?: number;
      };
      return {
        ownerSimulateCredits: Boolean(parsed.ownerSimulateCredits),
        ownerTestCredits:
          typeof parsed.ownerTestCredits === "number" ? parsed.ownerTestCredits : 100,
      };
    }
  } catch {
    // ignore
  }
  return { ownerSimulateCredits: false, ownerTestCredits: 100 };
}

function saveOwnerSimState(enabled: boolean, credits: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    OWNER_SIM_STATE_KEY,
    JSON.stringify({ ownerSimulateCredits: enabled, ownerTestCredits: credits })
  );
}

export function toggleOwnerCreditSimulation(enabled: boolean): {
  ownerSimulateCredits: boolean;
  ownerTestCredits: number;
} {
  const cur = getCreditState();
  saveOwnerSimState(enabled, cur.ownerTestCredits);
  return { ownerSimulateCredits: enabled, ownerTestCredits: cur.ownerTestCredits };
}

export function refillLocalCredits(amount = 50): {
  ownerTestCredits: number;
  userCredits: number | null;
} {
  const cur = getCreditState();
  const next = Number((cur.ownerTestCredits + amount).toFixed(2));
  saveOwnerSimState(cur.ownerSimulateCredits, next);
  return { ownerTestCredits: next, userCredits: null };
}

// ==========================================
// 共通APIフェッチ（同一ドメイン /api/... → Vercel + Supabase 直結）
// ==========================================
async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const apiCode = getAdminApiCode();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (apiCode) {
    headers.set("X-Astralia-Api-Key", apiCode);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errData = (await res.json()) as { detail?: unknown };
      if (errData?.detail) {
        detail =
          typeof errData.detail === "string"
            ? errData.detail
            : JSON.stringify(errData.detail);
      }
    } catch {
      // ignore
    }
    if (res.status === 401) {
      throw new Error("UNAUTHORIZED");
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export async function checkBackendOnline(): Promise<boolean> {
  try {
    const res = await apiFetch<{ status: string }>("/api/health");
    return res.status === "ok";
  } catch {
    return false;
  }
}

// ==========================================
// 認証API
// ==========================================
export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
}) {
  return apiFetch<{
    access_token: string;
    token_type: string;
    is_owner_assigned: boolean;
    user: UserProfile;
  }>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function loginUser(payload: {
  identifier: string;
  password: string;
}) {
  return apiFetch<{
    access_token: string;
    token_type: string;
    user: UserProfile;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMe() {
  const token = getAuthToken();
  if (!token) throw new Error("UNAUTHORIZED");
  return apiFetch<{ user: UserProfile }>("/api/auth/me");
}

export async function claimDailyBonus() {
  return apiFetch<{
    claimed: boolean;
    bonus_amount?: number;
    message: string;
    user: UserProfile;
  }>("/api/auth/daily-bonus", { method: "POST" });
}

// ==========================================
// 公開・チャットAPI
// ==========================================
export async function fetchModels() {
  return apiFetch<{
    general: AIModelItem[];
    specialized: AIModelItem[];
    event_effects: EventEffects;
  }>("/api/models");
}

export async function fetchThinkingLevels() {
  return apiFetch<{ levels: ThinkingLevel[] }>("/api/thinking-levels");
}

export async function fetchActiveEvents() {
  return apiFetch<{ events: EventItem[]; effects: EventEffects }>(
    "/api/events/active"
  );
}

export async function fetchFeatures() {
  return apiFetch<{
    flags: Record<string, boolean>;
    items: FeatureFlagItem[];
  }>("/api/features");
}

export async function fetchChats() {
  return apiFetch<{ chats: ChatSessionItem[] }>("/api/chats");
}

export async function fetchChatDetail(chatId: number) {
  return apiFetch<{
    chat: ChatSessionItem;
    messages: ChatMessageItem[];
  }>(`/api/chats/${chatId}`);
}

export async function deleteChat(chatId: number) {
  return apiFetch<{ deleted: boolean; chat_id: number }>(`/api/chats/${chatId}`, {
    method: "DELETE",
  });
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

export async function streamChat(
  payload: {
    chat_id?: number | null;
    model_key: string;
    thinking_level: number;
    message: string;
    tool_id?: string | null;
  },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new Error("ログインが必要です。");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  const apiCode = getAdminApiCode();
  if (apiCode) headers["X-Astralia-Api-Key"] = apiCode;

  const res = await fetch("/api/chat/stream", {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errData = (await res.json()) as { detail?: unknown };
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
          if (event.type === "session") {
            const sim = getCreditState();
            if (sim.ownerSimulateCredits && event.is_unlimited_credits) {
              const nextTest = Math.max(0, Number((sim.ownerTestCredits - 1).toFixed(2)));
              saveOwnerSimState(true, nextTest);
            }
            callbacks.onSession?.(event);
          } else if (event.type === "meta") {
            callbacks.onMeta?.(event);
          } else if (event.type === "thinking") {
            callbacks.onThinking?.(event.text || "");
          } else if (event.type === "answer") {
            callbacks.onAnswer?.(event.text || "");
          } else if (event.type === "done") {
            callbacks.onDone?.(event);
          } else if (event.type === "error") {
            callbacks.onError?.(event.message || "推論エラー");
          }
        } catch {
          // ignore partial json
        }
      }
    }
  }
}

// ==========================================
// オーナー管理API (/api/admin/...)
// ==========================================
export async function adminFetchStats(): Promise<AdminStats> {
  return apiFetch<AdminStats>("/api/admin/stats");
}

export async function adminFetchModels() {
  return apiFetch<{ models: AIModelItem[] }>("/api/admin/models");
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
  return apiFetch<{ model: AIModelItem }>("/api/admin/models", {
    method: "POST",
    body: JSON.stringify(payload),
  });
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
  return apiFetch<{ model: AIModelItem }>(`/api/admin/models/${modelId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteModel(modelId: number) {
  return apiFetch<{ deleted: boolean }>(`/api/admin/models/${modelId}`, {
    method: "DELETE",
  });
}

export async function adminUploadCheckpoint(file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiFetch<{
    uploaded: boolean;
    filename: string;
    size_mb: number;
  }>("/api/admin/checkpoints/upload", {
    method: "POST",
    body: form,
  });
}

export async function adminFetchEvents() {
  return apiFetch<{ events: EventItem[] }>("/api/admin/events");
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
  return apiFetch<{ event: EventItem }>("/api/admin/events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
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
  return apiFetch<{ event: EventItem }>(`/api/admin/events/${eventId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteEvent(eventId: number) {
  return apiFetch<{ deleted: boolean }>(`/api/admin/events/${eventId}`, {
    method: "DELETE",
  });
}

export async function adminFetchFeatures() {
  return apiFetch<{ features: FeatureFlagItem[] }>("/api/admin/features");
}

export async function adminUpdateFeature(
  flagKey: string,
  visibility: "OFF" | "OWNER_ONLY" | "ALL_USERS"
) {
  return apiFetch<{ feature: FeatureFlagItem }>(
    `/api/admin/features/${encodeURIComponent(flagKey)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ visibility }),
    }
  );
}

export async function adminFetchUsers() {
  return apiFetch<{ users: UserProfile[] }>("/api/admin/users");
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
  return apiFetch<{ user: UserProfile }>(`/api/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminBroadcastCredits(amount: number, reason: string) {
  return apiFetch<{
    distributed_to_users: number;
    amount_each: number;
    reason: string;
  }>("/api/admin/credits/broadcast", {
    method: "POST",
    body: JSON.stringify({ amount, reason }),
  });
}
