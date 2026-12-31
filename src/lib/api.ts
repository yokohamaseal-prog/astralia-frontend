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
const ADMIN_API_CODE_KEY = "astralia_admin_api_code";
const LOCAL_DB_KEY = "astralia_local_db_v2";
const LATEST_SCHEMA_VERSION = 4;

const PLAN_NAMES: Record<number, string> = {
  1: "FREE",
  2: "PLUS",
  3: "PRO",
  4: "MAX",
};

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
  ownerSimulateCredits?: boolean;
  ownerTestCredits?: number;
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
    { id: 3, flag_key: "artifacts_preview", label: "Artifacts ライブプレビュー", description: "HTML/3Dコードブロックのライブ実行パネルを有効にします。", visibility: "ALL_USERS", updated_at: null },
  ];
}

function migrateLocalDB(db: LocalDB): LocalDB {
  if ((db.schemaVersion || 0) >= LATEST_SCHEMA_VERSION) {
    return db;
  }
  for (const model of db.models) {
    const officialDesc = OFFICIAL_MODEL_DESCRIPTIONS[model.model_key];
    if (officialDesc) model.description = officialDesc;
  }
  const artifactsFlag = db.features.find((f) => f.flag_key === "artifacts_preview");
  if (artifactsFlag && artifactsFlag.visibility === "OWNER_ONLY") {
    artifactsFlag.visibility = "ALL_USERS";
  }
  if (typeof db.ownerSimulateCredits !== "boolean") db.ownerSimulateCredits = false;
  if (typeof db.ownerTestCredits !== "number") db.ownerTestCredits = 100;
  db.schemaVersion = LATEST_SCHEMA_VERSION;
  saveLocalDB(db);
  return db;
}

function loadLocalDB(): LocalDB {
  if (typeof window === "undefined") {
    return {
      schemaVersion: LATEST_SCHEMA_VERSION,
      ownerSimulateCredits: false,
      ownerTestCredits: 100,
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
    ownerSimulateCredits: false,
    ownerTestCredits: 100,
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

export function getCreditState(): {
  ownerSimulateCredits: boolean;
  ownerTestCredits: number;
} {
  const db = loadLocalDB();
  return {
    ownerSimulateCredits: Boolean(db.ownerSimulateCredits),
    ownerTestCredits: db.ownerTestCredits ?? 100,
  };
}

export function toggleOwnerCreditSimulation(enabled: boolean): {
  ownerSimulateCredits: boolean;
  ownerTestCredits: number;
} {
  const db = loadLocalDB();
  db.ownerSimulateCredits = enabled;
  if (typeof db.ownerTestCredits !== "number") db.ownerTestCredits = 100;
  saveLocalDB(db);
  return {
    ownerSimulateCredits: db.ownerSimulateCredits,
    ownerTestCredits: db.ownerTestCredits,
  };
}

export function refillLocalCredits(amount = 50): {
  ownerTestCredits: number;
  userCredits: number | null;
} {
  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  if (user?.role === "OWNER") {
    db.ownerTestCredits = Number(((db.ownerTestCredits ?? 0) + amount).toFixed(2));
  } else if (user && !user.is_unlimited_credits) {
    user.credits = Number(((user.credits ?? 0) + amount).toFixed(2));
  }
  saveLocalDB(db);
  return {
    ownerTestCredits: db.ownerTestCredits ?? 100,
    userCredits: user ? user.credits : null,
  };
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
  if (fromStorage) return fromStorage;
  const fromCookie = readCookie(TOKEN_STORAGE_KEY);
  if (fromCookie) {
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
  const envUrl = process.env.NEXT_PUBLIC_API_URL || "";
  return envUrl.trim().replace(/\/+$/, "");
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

async function tryRemoteRequest<T>(path: string, options: RequestInit = {}): Promise<T | null> {
  if (!hasConfiguredRemoteApi()) return null;
  const token = getAuthToken();
  const apiCode = getAdminApiCode();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !token.startsWith("local_user_")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (apiCode) {
    headers.set("X-Astralia-Api-Key", apiCode);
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
// 認証API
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
  const token = getAuthToken();
  if (!token) throw new Error("UNAUTHORIZED");

  if (!token.startsWith("local_user_")) {
    const remote = await tryRemoteRequest<{ user: UserProfile }>("/api/auth/me");
    if (remote) return remote;
  }

  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  if (!user) throw new Error("UNAUTHORIZED");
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
  user.credits = Number(((user.credits ?? 0) + 30).toFixed(2));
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
  if (!user) return { chats: [] };
  const list = db.chats
    .filter((c) => c.userId === user.id)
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
  const user = getLocalCurrentUser(db);
  const found = db.chats.find((c) => c.chat.id === chatId && (!user || c.userId === user.id));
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
  const user = getLocalCurrentUser(db);
  db.chats = db.chats.filter((c) => !(c.chat.id === chatId && (!user || c.userId === user.id)));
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

function buildLocalReply(
  prompt: string,
  model: AIModelItem,
  level: ThinkingLevel,
  activeToolId?: string | null
) {
  const trimmed = prompt.trim();
  const lower = trimmed.toLowerCase();
  const key = model.model_key;
  const profile = getModelProfile(key);
  const selectedTool = profile.tools.find((t) => t.id === activeToolId) || null;
  const thinkLines: string[] = [];

  if (level.level > 0) {
    thinkLines.push(`入力解析: 「${trimmed.slice(0, 60)}${trimmed.length > 60 ? "..." : ""}」`);
    thinkLines.push(
      `モデル出力設定: ${model.display_name} [Power ${"★".repeat(profile.powerRating)}${"☆".repeat(5 - profile.powerRating)} / ${profile.tierLabel}]`
    );
    if (selectedTool) {
      thinkLines.push(`専用モード起動: ${selectedTool.label}（${selectedTool.hint}）`);
    }
    if (level.level >= 2) {
      thinkLines.push(`思考トークン枠: 約${level.target_think_tokens} tokens / 経路数: ${level.num_candidates}`);
    }
    if (level.level >= 4) {
      thinkLines.push("構成の論理整合性と前提条件の抜け漏れを1次検証しています。");
    }
    if (level.level >= 6) {
      thinkLines.push(`[自己批判ループ] ${level.num_candidates}候補の弱点を比較し、精度の高い構成に修正しました。`);
    }
    if (level.level >= 8) {
      thinkLines.push(`[Best-of-${level.num_candidates}] 複数ラウンド（${level.rounds}周）のスコアリングで最高評価案を選定。`);
    }
    if (level.level === 10) {
      thinkLines.push("[Lv.∞ Overdrive] オーナー専用モードで最終確信度チェックを完了しました。");
    }
  }

  if (
    trimmed.includes("あなたは誰") ||
    trimmed.includes("何ができる") ||
    lower.includes("who are you") ||
    lower.includes("astralia")
  ) {
    const toolText =
      profile.tools.length > 0
        ? profile.tools.map((t) => `- **${t.label}**：${t.hint}`).join("\n")
        : "- 軽量即答モード（最小クレジットで素早く応答）";
    const answer =
      `私は **astralia** の **${model.display_name}**（${profile.tierLabel} / 強さ ${"★".repeat(profile.powerRating)}${"☆".repeat(5 - profile.powerRating)}）です。\n\n` +
      `**特徴**\n${model.description}\n\n` +
      `**このモデルで解放されている機能**\n${toolText}\n\n` +
      `基本消費クレジットは **${model.base_credit_cost} cr**（思考レベル倍率に応じて変動）です。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (/^[\d\s+\-*/×÷().=？?は]+$/.test(trimmed)) {
    const normalized = trimmed.replace(/×/g, "*").replace(/÷/g, "/").replace(/[=？?は]/g, "").trim();
    try {
      if (/^[\d\s+\-*/().]+$/.test(normalized)) {
        const result = Function(`"use strict"; return (${normalized});`)();
        const cleanExpr = trimmed.replace(/[？?は=]/g, "").trim();
        if (profile.powerRating === 1) {
          return { thinking: thinkLines.join("\n"), answer: `**${result}** です！` };
        }
        if (profile.powerRating >= 4 || selectedTool?.id === "logic_verify" || level.level >= 5) {
          return {
            thinking: thinkLines.join("\n"),
            answer:
              `**最終結果：${cleanExpr} = ${result}**\n\n` +
              `1. **式の正規化**：\`${normalized}\`\n` +
              `2. **演算評価**：括弧・乗除・加減の優先順位に従って算出 → **${result}**\n` +
              `3. **検算（${level.label}）**：符号・桁数・逆算に矛盾がないことを確認しました。`,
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
        answer: `「${trimmed}」の式を解析できませんでした。括弧や演算子を確認してみてください。`,
      };
    }
  }

  if (selectedTool?.id === "scene_3d_ultra" || selectedTool?.id === "scene_3d") {
    const isUltra = selectedTool.id === "scene_3d_ultra" || key === "malton-nano-ultra";
    const answer =
      `**${model.display_name} · ${selectedTool.label}：「${trimmed}」**\n\n` +
      `- **空間設計**：ダーク空間に3Dワイヤーフレーム＋${isUltra ? "120層ネオンパーティクル" : "50層パーティクル"}を配置\n` +
      `- **ライティング／演出**：${isUltra ? "動的HSVカラーシフト＋残像ブラー＋ピンクネオンエッジ" : "シアン発光エッジ＋滑らかな3軸回転"}\n` +
      `- 下の **「プレビューを開く」** からそのまま3Dアニメーションを確認できます。\n\n` +
      createInteractive3DHtml(trimmed, isUltra);
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "vfx_storyboard" || selectedTool?.id === "motion_shader") {
    const answer =
      `**${model.display_name} · ${selectedTool.label}：「${trimmed}」**\n\n` +
      `1. **0:00〜0:03（導入インパクト）**\n   - カメラ：急速ドリーイン（Ease-Out 0.16, 1, 0.3, 1）\n   - 演出：暗転からネオンフラッシュ＋軽いカメラシェイク\n` +
      `2. **0:03〜0:10（メイン展開）**\n   - カメラ：3Dオービット回転＋被写界深度ぼかし\n   - 演出：リズム同期のベロシティカーブ切替・光粒子オーバーレイ\n` +
      `3. **0:10〜0:15（締め・余韻）**\n   - カメラ：引きのワイドショットへ減速停止\n   - 演出：タイトルロゴ発光＋微細なグリッチ余韻`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "code_build" || trimmed.includes("コード") || lower.includes("html")) {
    const isHigh = profile.powerRating >= 4;
    const answer =
      `**${model.display_name}** で動作するHTMLコードを作成しました（「プレビューを開く」で実行できます）。\n\n` +
      "```html\n<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"UTF-8\" />\n<style>\n" +
      "  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#141414; color:#ececec; font-family:sans-serif; }\n" +
      "  .card { width:min(420px,88vw); padding:24px; border-radius:20px; background:#212121; border:1px solid rgba(255,255,255,0.12); box-shadow:0 20px 50px rgba(0,0,0,0.45); }\n" +
      "  button { margin-top:14px; padding:10px 16px; border:0; border-radius:12px; background:#fff; color:#111; font-weight:700; cursor:pointer; }\n" +
      "</style>\n</head>\n<body>\n  <div class=\"card\">\n    <h2 style=\"margin:0 0 8px\">" +
      trimmed.replace(/[<>&"']/g, "").slice(0, 26) +
      "</h2>\n    <p style=\"color:#9b9b9b;font-size:13px;margin:0\">Generated by " +
      model.display_name +
      (isHigh ? " (High-Precision Mode)" : "") +
      "</p>\n    <button onclick=\"this.textContent='実行OK!'\">動作確認</button>\n  </div>\n</body>\n</html>\n```";
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "prompt_design") {
    const answer =
      `**Writer X Pro · プロンプト設計：「${trimmed}」**\n\n` +
      "```text\n" +
      `# 役割\nあなたは「${trimmed}」分野のトッププロフェッショナルです。\n\n` +
      "# 出力条件\n- 結論を最初に1行で述べる\n- 具体例を3つ以上含める\n- 実行手順をチェックリスト形式で整理する\n- 専門用語は中学生でも理解できるよう噛み砕く\n" +
      "```\n\nこのプロンプトをそのまま他のモデルやチャットに貼り付けて使えます。";
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "article_draft" || selectedTool?.id === "rewrite_polish" || key === "writer-x-pro") {
    const answer =
      `**Writer X Pro 執筆ドラフト：「${trimmed}」**\n\n` +
      `**導入**\n「${trimmed}」に向き合うとき、結果を変えるのは最初の視点の置き方です。複雑な手順を増やすより、本質を1つ掴む方がはるかに速く前へ進めます。\n\n` +
      `**本文構成**\n- **背景**：なぜ今このテーマが重要なのかを具体的な情景で提示\n- **核心**：読者が今日から使える3つの実践ポイントを展開\n- **応用**：つまずきやすい落とし穴と、それを避けるコツを補足\n\n` +
      `**結び**\nまずは一番小さな一歩から試してみてください。文体（物語調・ビジネス調・SNS用）や文字数の指定があれば即リライトします。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "root_cause" || selectedTool?.id === "logic_verify" || key === "deep-path-query") {
    const answer =
      `**Deep Path Query 構造分解：「${trimmed}」**\n\n` +
      `1. **問題の定義**：達成したいゴールと現状のギャップを定量化します。\n` +
      `2. **要因の切り分け**：ボトルネックを「環境・手順・リソース」の3軸に分解し、最も影響が大きい1点を特定します。\n` +
      `3. **最小検証プラン**：1回で完璧を狙わず、小さく試して結果を測る検証ループを回します。\n\n` +
      `制約条件（予算・時間・環境）を追記してもらえれば、優先順位付きの最適ルートまで落とし込みます。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (selectedTool?.id === "research_compare" || selectedTool?.id === "study_guide" || key === "meteor-pro") {
    const answer =
      `**${model.display_name} 比較＆整理：「${trimmed}」**\n\n` +
      `- **アプローチA（スピード重視）**：最小構成で素早く着手し、やりながら改善する\n` +
      `- **アプローチB（品質・精度重視）**：前提と設計を先に固めてから一気に仕上げる\n` +
      `- **おすすめ基準**：初回検証ならA、本番公開や失敗できない場面ならBが有効です。\n\n` +
      `さらに比較したい項目や深掘りしたいトピックがあれば続けて指定してください。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "malton-nano" || key === "malton-nano-ultra") {
    const isUltra = key === "malton-nano-ultra";
    const answer =
      `**${model.display_name} ビジュアル生成：「${trimmed}」**\n\n` +
      `3D空間・パーティクル・カメラ回転を組み合わせたライブプレビューを用意しました。下の **「プレビューを開く」** で確認できます。\n\n` +
      createInteractive3DHtml(trimmed, isUltra);
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "sereor") {
    const answer =
      `**Sereor フラッグシップ分析：「${trimmed}」**\n\n` +
      `**1. 核心結論**\nこのテーマで最大成果を出すには、「目的の明文化」「ボトルネック一点突破」「短周期の検証」を同時に回す設計が最適です。\n\n` +
      `**2. 実行ロードマップ**\n- **Phase 1（設計）**：成功条件を1行で定義し、不要な要素を削る\n- **Phase 2（実装・検証）**：最小のプロトタイプを即作成し、実データで改善する\n- **Phase 3（拡張）**：再現性のある仕組みに落とし込んでスケールさせる\n\n` +
      `**3. リスクと対策**\n途中で方向がブレやすい点に対しては、最初に「やらないことリスト」を3つ決めておくと失敗率が大きく下がります。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-max" || key === "meteor-ultra") {
    const answer =
      `**${model.display_name} 詳細回答：「${trimmed}」**\n\n` +
      `1. **要点の整理**：ゴールと前提条件を明確に区切ります。\n` +
      `2. **具体的な進め方**：効果が高い順に3ステップへ分解して実行します。\n` +
      `3. **仕上げのチェック**：抜け漏れや改善余地を最後に見直します。\n\n` +
      `上の専用ツール（設計・コード生成・比較）を選んで送ると、用途に合わせた出力形式に切り替わります。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-lite") {
    const answer = `「${trimmed}」ですね！軽量モデルなのでサクッとお答えします。いちばん知りたいポイントを1つ教えてください！`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  const answer =
    `「${trimmed}」についてですね！**${model.display_name}** が対応します。\n\n` +
    `具体的な条件（箇条書きで／初心者向けに／例を交えて など）を教えてもらえれば、さらにぴったり合わせて回答します。`;
  return { thinking: thinkLines.join("\n"), answer };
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

  if (hasConfiguredRemoteApi() && !token.startsWith("local_user_")) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    const apiCode = getAdminApiCode();
    if (apiCode) headers["X-Astralia-Api-Key"] = apiCode;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/chat/stream`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          chat_id: payload.chat_id,
          model_key: payload.model_key,
          thinking_level: payload.thinking_level,
          message: payload.message,
        }),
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

  const startTime = Date.now();
  const db = loadLocalDB();
  const user = getLocalCurrentUser(db);
  if (!user) throw new Error("ログインセッションが見つかりません。再度ログインしてください。");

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

  const isOwnerUnlimited = user.role === "OWNER" && !db.ownerSimulateCredits;
  const isUnlimited =
    isOwnerUnlimited || Boolean(user.role !== "OWNER" && user.is_unlimited_credits);

  const rawCost = Number(
    (
      model.base_credit_cost *
      levelSpec.credit_multiplier *
      evaluated.effects.credit_multiplier
    ).toFixed(2)
  );
  const cost = isUnlimited ? 0 : rawCost;

  let remainingCredits: number | null = null;
  if (!isUnlimited) {
    if (user.role === "OWNER" && db.ownerSimulateCredits) {
      const currentTest = db.ownerTestCredits ?? 100;
      if (currentTest < cost) {
        throw new Error(
          `テスト用クレジットが不足しています（必要: ${cost} cr / 残高: ${currentTest} cr）。`
        );
      }
      db.ownerTestCredits = Number((currentTest - cost).toFixed(2));
      remainingCredits = db.ownerTestCredits;
    } else {
      const currentUserCr = user.credits ?? 0;
      if (currentUserCr < cost) {
        throw new Error(
          `クレジットが不足しています（必要: ${cost} cr / 残高: ${currentUserCr} cr）。`
        );
      }
      user.credits = Number((currentUserCr - cost).toFixed(2));
      remainingCredits = user.credits;
    }
  }

  let storedChat = payload.chat_id
    ? db.chats.find((c) => c.chat.id === payload.chat_id && c.userId === user.id)
    : undefined;

  const nowIso = new Date().toISOString();
  if (!storedChat) {
    const newId = db.nextChatId++;
    const title =
      payload.message.trim().slice(0, 28) + (payload.message.trim().length > 28 ? "..." : "");
    storedChat = {
      userId: user.id,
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

  storedChat.messages.push({
    id: `u-${Date.now()}`,
    role: "user",
    content: payload.message,
    thinking_content: "",
    model_key: model.model_key,
    thinking_level: levelSpec.level,
    credits_used: cost,
    created_at: nowIso,
  });
  saveLocalDB(db);

  callbacks.onSession?.({
    chat_id: storedChat.chat.id,
    credits_used: cost,
    remaining_credits: remainingCredits,
    is_unlimited_credits: isUnlimited,
  });

  callbacks.onMeta?.({
    model: model.display_name,
    weight_file: `${model.display_name} · -${cost} cr`,
    thinking_level: levelSpec.level,
    thinking_label: levelSpec.label,
    total_params: 18400000,
  });

  const { thinking, answer } = buildLocalReply(
    payload.message,
    model,
    levelSpec,
    payload.tool_id
  );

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
      credits_used: cost,
      created_at: new Date().toISOString(),
      meta: {
        weight_file: `${model.display_name} · -${cost} cr`,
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
    weight_file: `${model.display_name} · -${cost} cr`,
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
