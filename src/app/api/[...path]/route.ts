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
  { level: 10, code: "overdrive", label: "Lv.∞ Overdrive", description: "【オーナー専用】納得のいく確信度まで徹底検証します。", target_think_tokens: 160, num_candidates: 4, self_critique: true, rounds: 3, credit_multiplier: 0.0, owner_only: true, ui_color: "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)" },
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
// 本物AI推論エンジン（Gemini API / Groq API 両対応）
// + <think> リアルタイム分離パーサー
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

      if ("<think>".startsWith(trimmed) && trimmed.length < 7) {
        return;
      }

      this.mode = "answer";
      const out = this.buf;
      this.buf = "";
      if (out) this.onAnswer(out);
      return;
    }

    if (this.mode === "thinking") {
      this.drainThinking();
    }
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
    if (this.mode === "thinking") {
      this.onThinking(this.buf);
    } else {
      this.onAnswer(this.buf);
    }
    this.buf = "";
  }
}

function buildModelSystemPrompt(
  model: ModelRow,
  level: ThinkingSpec,
  toolId?: string | null
): string {
  const personaMap: Record<string, string> = {
    sereor:
      "あなたは Astralia 1 シリーズ最上位フラッグシップモデル「Sereor」です。深い洞察・構造化された論理・具体例・実践的なコードや計算検算まで妥協なく高品質に回答してください。定型文や中身のない前置きは禁止です。",
    "meteor-max":
      "あなたは Astralia 1 上位ハイパフォーマンスモデル「Meteor Max」です。専門的な設計・プログラミング・実務タスクを整理された構成で正確に回答してください。",
    "meteor-ultra":
      "あなたは Astralia 1 上位バランスモデル「Meteor Ultra」です。分かりやすさと具体性のバランスを重視し、すぐ使える手順やコードを提示してください。",
    "meteor-pro":
      "あなたは Astralia 1 リサーチ強化モデル「Meteor Pro」です。情報の比較・要約・学習ポイントの整理を得意とし、要点を構造化して解説してください。",
    meteor:
      "あなたは Astralia 1 標準モデル「Meteor」です。自然で親しみやすく、かつ正確で実用的な日本語でテンポよく回答してください。",
    "meteor-lite":
      "あなたは Astralia 1 超軽量モデル「Meteor Lite」です。無駄な前置きを省き、核心だけを3〜6行程度でサクッと簡潔に答えてください。",
    "malton-nano-ultra":
      "あなたは Astralia 1 クリエイティブ最上位モデル「Malton Nano Ultra」です。3D・VFX・インタラクティブ映像の依頼では、外部CDNに頼らず単体ブラウザで確実に美しく動く完成度の高いHTML/Canvas/CSSコードを ```html ... ``` で必ず生成してください。",
    "malton-nano":
      "あなたは Astralia 1 ビジュアル・3D特化モデル「Malton Nano」です。3Dアニメーションや映像演出の依頼では、単体で動くHTML/Canvasコードを ```html ... ``` で提示してください。",
    "writer-x-pro":
      "あなたは Astralia 1 文章・創作・プロンプト特化モデル「Writer X Pro」です。読者を引き込む構成力と自然な表現で執筆・リライト・プロンプト設計を行ってください。",
    "deep-path-query":
      "あなたは Astralia 1 問題解決・論理分解特化モデル「Deep Path Query」です。問題を要素分解し、原因特定・途中式・検算ステップを明確に示してください。",
  };

  const toolHints: Record<string, string> = {
    deep_analysis: "【専用モード: 徹底分析】背景・複数視点・リスク・最適解を網羅的に分析してください。",
    system_design: "【専用モード: 高度設計】アーキテクチャ・構成要素・実装ステップを明確に設計してください。",
    code_build: "【専用モード: コード＋実行】そのままブラウザで動作する完全なHTML/CSS/JSコードを ```html ... ``` で出力してください。",
    logic_verify: "【専用モード: 多段検算】計算や論理の途中ステップを1つずつ検算し、誤りがないか確認してから結論を出してください。",
    research_compare: "【専用モード: リサーチ比較】比較軸を明確にし、箇条書きやMarkdown表で分かりやすく整理してください。",
    study_guide: "【専用モード: 学習ノート】重要用語の解説と確認ポイントを学習しやすい形式でまとめてください。",
    brainstorm: "【専用モード: アイデア出し】切り口の異なる具体的なアイデアを3〜5案提案してください。",
    scene_3d_ultra: "【専用モード: 高密度3D生成】高密度パーティクルや美しい発光エフェクト付きの動作するHTML/Canvas3Dシーンを ```html ... ``` で作成してください。",
    scene_3d: "【専用モード: 3Dプレビュー】単体ブラウザで滑らかに動く3D Canvas HTMLを ```html ... ``` で作成してください。",
    vfx_storyboard: "【専用モード: VFX・映像構成】秒数タイムライン・カメラワーク・トランジション・演出指示を具体的に設計してください。",
    motion_shader: "【専用モード: モーション演出】速度カーブ・イージング値・アニメーション設計を具体的に記述してください。",
    article_draft: "【専用モード: 記事・物語執筆】導入・展開・結びを意識してすぐ公開できる品質で執筆してください。",
    prompt_design: "【専用モード: プロンプト設計】そのままコピペして使える高精度なプロンプトをコードブロック付きで作成してください。",
    rewrite_polish: "【専用モード: 文章リライト】読みやすさと説得力を高めた洗練版を提案してください。",
    root_cause: "【専用モード: 課題・原因分解】現象と根本原因を切り分け、影響が大きい順に解決策を並べてください。",
  };

  const basePersona =
    personaMap[model.model_key] ||
    `あなたは Astralia 1 プラットフォーム上のモデル「${model.display_name}」です。役割: ${model.description}`;

  const thinkingRule =
    level.level === 0
      ? "思考タグ（<think>）は一切出力せず、最初から最終回答のみを出力してください。"
      : `回答の前に必ず <think> と </think> で囲んだ思考プロセスを日本語で出力してください。` +
        `思考レベルは ${level.label}（目安約${level.target_think_tokens}文字〜${level.target_think_tokens * 3}文字、検討経路数${level.num_candidates}` +
        `${level.self_critique ? "、自己検証あり" : ""}）です。` +
        `</think> を閉じた後に、ユーザーへの分かりやすい最終回答だけを出力してください。`;

  const toolInstruction = toolId && toolHints[toolId] ? `\n${toolHints[toolId]}` : "";

  return (
    `${basePersona}\n` +
    `回答はユーザーの言語（基本は日本語）で行い、質問の意図に直接・具体的に答えてください。\n` +
    `自分の名前や正体を聞かれたら「Astralia 1 シリーズの ${model.display_name}」として自然に名乗ってください。\n` +
    `${thinkingRule}${toolInstruction}`
  );
}

async function streamFromGemini(
  apiKey: string,
  systemPrompt: string,
  history: HistoryTurn[],
  temperature: number,
  maxOutputTokens: number,
  expectThinking: boolean,
  onThinking: (t: string) => void,
  onAnswer: (t: string) => void
): Promise<{ providerLabel: string }> {
  const envModel = (process.env.GEMINI_MODEL || "").trim();
  const candidates = [
    ...(envModel ? [envModel] : []),
    "gemini-3-flash-preview",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
  ];

  const contents = history.map((turn) => ({
    role: turn.role === "assistant" ? "model" : "user",
    parts: [{ text: turn.content }],
  }));

  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents,
    generationConfig: {
      temperature: Math.max(0.1, Math.min(1.4, temperature)),
      maxOutputTokens,
    },
  };

  let lastError = "Gemini APIに接続できませんでした。";

  for (const modelId of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelId
    )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = await res.text();
      lastError = `Gemini (${modelId}) HTTP ${res.status}: ${errBody.slice(0, 180)}`;
      if (res.status === 404 || res.status === 400 || res.status === 429) {
        continue;
      }
      throw new Error(lastError);
    }

    if (!res.body) {
      throw new Error("Gemini APIからストリームを受信できませんでした。");
    }

    const parser = new ThinkStreamParser(expectThinking, onThinking, onAnswer);
    const reader = res.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let sseBuf = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      sseBuf += decoder.decode(value, { stream: true });
      const blocks = sseBuf.split(/\r?\n\r?\n/);
      sseBuf = blocks.pop() || "";

      for (const block of blocks) {
        for (const line of block.split(/\r?\n/)) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw || raw === "[DONE]") continue;
          try {
            const parsed = JSON.parse(raw) as {
              candidates?: Array<{
                content?: {
                  parts?: Array<{ text?: string; thought?: boolean }>;
                };
              }>;
            };
            const parts = parsed.candidates?.[0]?.content?.parts || [];
            for (const part of parts) {
              if (!part.text) continue;
              if (part.thought) {
                if (expectThinking) onThinking(part.text);
              } else {
                parser.push(part.text);
              }
            }
          } catch {
            // ignore partial SSE chunk
          }
        }
      }
    }

    parser.flush();
    return { providerLabel: `Gemini (${modelId})` };
  }

  throw new Error(lastError);
}

async function streamFromGroq(
  apiKey: string,
  systemPrompt: string,
  history: HistoryTurn[],
  modelKey: string,
  temperature: number,
  maxOutputTokens: number,
  expectThinking: boolean,
  onThinking: (t: string) => void,
  onAnswer: (t: string) => void
): Promise<{ providerLabel: string }> {
  const envModel = (process.env.GROQ_MODEL || "").trim();
  const isLight = modelKey === "meteor-lite";
  const candidates = [
    ...(envModel ? [envModel] : []),
    ...(isLight
      ? ["llama-3.1-8b-instant", "openai/gpt-oss-20b", "llama-3.3-70b-versatile"]
      : ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "qwen/qwen3-32b", "llama-3.1-8b-instant"]),
  ];

  const messages = [
    { role: "system", content: systemPrompt },
    ...history.map((h) => ({ role: h.role, content: h.content })),
  ];

  let lastError = "Groq APIに接続できませんでした。";

  for (const modelId of candidates) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelId,
        messages,
        temperature: Math.max(0.1, Math.min(1.4, temperature)),
        max_tokens: maxOutputTokens,
        stream: true,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      lastError = `Groq (${modelId}) HTTP ${res.status}: ${errBody.slice(0, 180)}`;
      if (res.status === 404 || res.status === 400 || res.status === 429) {
        continue;
      }
      throw new Error(lastError);
    }

    if (!res.body) {
      throw new Error("Groq APIからストリームを受信できませんでした。");
    }

    const parser = new ThinkStreamParser(expectThinking, onThinking, onAnswer);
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
            choices?: Array<{
              delta?: { content?: string; reasoning?: string };
            }>;
          };
          const delta = parsed.choices?.[0]?.delta;
          if (!delta) continue;
          if (delta.reasoning && expectThinking) {
            onThinking(delta.reasoning);
          }
          if (delta.content) {
            parser.push(delta.content);
          }
        } catch {
          // ignore partial chunk
        }
      }
    }

    parser.flush();
    return { providerLabel: `Groq (${modelId})` };
  }

  throw new Error(lastError);
}

async function runRealAIInference(params: {
  model: ModelRow;
  level: ThinkingSpec;
  history: HistoryTurn[];
  toolId?: string | null;
  onThinking: (t: string) => void;
  onAnswer: (t: string) => void;
}): Promise<{ providerLabel: string }> {
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
  const groqKey = (process.env.GROQ_API_KEY || "").trim();

  if (!geminiKey && !groqKey) {
    throw new Error(
      "AI推論用の環境変数（GEMINI_API_KEY または GROQ_API_KEY）がVercelに設定されていません。設定後にRedeployしてください。"
    );
  }

  const systemPrompt = buildModelSystemPrompt(
    params.model,
    params.level,
    params.toolId
  );
  const expectThinking = params.level.level > 0;
  const maxTokens =
    params.model.model_key === "meteor-lite"
      ? 600
      : Math.min(4096, 1400 + params.level.target_think_tokens * 6);

  const errors: string[] = [];

  if (geminiKey) {
    try {
      return await streamFromGemini(
        geminiKey,
        systemPrompt,
        params.history,
        Number(params.model.default_temperature || 0.7),
        maxTokens,
        expectThinking,
        params.onThinking,
        params.onAnswer
      );
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (groqKey) {
    try {
      return await streamFromGroq(
        groqKey,
        systemPrompt,
        params.history,
        params.model.model_key,
        Number(params.model.default_temperature || 0.7),
        maxTokens,
        expectThinking,
        params.onThinking,
        params.onAnswer
      );
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(errors.join(" / "));
}

// ==========================================
// 蒸留用データセット（学習レポート）ビルダー
// ==========================================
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

  // ヘルスチェック（Supabase + AIプロバイダ確認）
  if (path === "/api/health" && method === "GET") {
    await sbRequest<Array<{ id: number }>>("astralia_models?select=id&limit=1");
    return jsonResponse({
      status: "ok",
      mode: "vercel-supabase-live-ai",
      providers: {
        gemini: Boolean((process.env.GEMINI_API_KEY || "").trim()),
        groq: Boolean((process.env.GROQ_API_KEY || "").trim()),
      },
    });
  }

  // 思考レベル一覧
  if (path === "/api/thinking-levels" && method === "GET") {
    return jsonResponse({ levels: THINKING_LEVELS });
  }

  // 新規登録（Supabase上の1人目のみ永続OWNER）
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

  // ログイン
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

  // 自分のユーザー情報取得
  if (path === "/api/auth/me" && method === "GET") {
    const user = await requireUser(req);
    return jsonResponse({ user: serializeUser(user) });
  }

  // デイリーボーナス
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
    if (user.last_daily_bonus_at && user.last_daily_bonus_at.slice(0, 10) === today) {
      return jsonResponse({
        claimed: false,
        message: "本日のデイリーボーナスは受取済みです。",
        user: serializeUser(user),
      });
    }
    const nextCredits = Number((Number(user.credits ?? 0) + 30).toFixed(2));
    const updated = await sbRequest<UserRow[]>(`astralia_users?id=eq.${user.id}`, {
      method: "PATCH",
      prefer: "return=representation",
      body: {
        credits: nextCredits,
        last_daily_bonus_at: new Date().toISOString(),
      },
    });
    return jsonResponse({
      claimed: true,
      bonus_amount: 30,
      message: "+30 クレジットを受け取りました！",
      user: serializeUser(updated[0]),
    });
  }

  // 開催中イベント
  if (path === "/api/events/active" && method === "GET") {
    const { active, effects } = await getActiveEventsAndEffects();
    return jsonResponse({ events: active, effects });
  }

  // 機能フラグ
  if (path === "/api/features" && method === "GET") {
    const user = await getOptionalUser(req);
    const isOwner = user?.role === "OWNER";
    const items = await sbRequest<FeatureRow[]>("astralia_feature_flags?order=id.asc");
    const flags: Record<string, boolean> = {};
    for (const item of items) {
      flags[item.flag_key] =
        item.visibility === "ALL_USERS" || (item.visibility === "OWNER_ONLY" && isOwner);
    }
    return jsonResponse({ flags, items });
  }

  // 利用可能モデル一覧
  if (path === "/api/models" && method === "GET") {
    const user = await getOptionalUser(req);
    const { effects } = await getActiveEventsAndEffects();
    const isOwner = user?.role === "OWNER";
    const rows = await sbRequest<ModelRow[]>(
      "astralia_models?order=sort_order.asc,id.asc"
    );
    const visible = rows
      .filter(
        (m) =>
          isOwner ||
          m.status === "PUBLIC" ||
          (m.status === "BETA" && effects.unlock_beta_models)
      )
      .map((m) => serializeModel(m, user, effects));

    return jsonResponse({
      general: visible.filter((m) => m.category === "general"),
      specialized: visible.filter((m) => m.category === "specialized"),
      event_effects: effects,
    });
  }

  // チャット履歴一覧
  if (path === "/api/chats" && method === "GET") {
    const user = await requireUser(req);
    const rows = await sbRequest<ChatRow[]>(
      `astralia_chats?user_id=eq.${user.id}&order=updated_at.desc`
    );
    return jsonResponse({
      chats: rows.map((c) => ({
        id: c.id,
        title: c.title,
        model_key: c.model_key,
        thinking_level: c.thinking_level,
        created_at: c.created_at,
        updated_at: c.updated_at,
      })),
    });
  }

  // チャット詳細取得 / 削除
  const chatIdMatch = path.match(/^\/api\/chats\/(\d+)$/);
  if (chatIdMatch) {
    const user = await requireUser(req);
    const chatId = Number(chatIdMatch[1]);
    const chats = await sbRequest<ChatRow[]>(
      `astralia_chats?id=eq.${chatId}&user_id=eq.${user.id}&limit=1`
    );
    const chat = chats[0];
    if (!chat) throw new ApiError(404, "チャットが見つかりません。");

    if (method === "GET") {
      const msgs = await sbRequest<MessageRow[]>(
        `astralia_messages?chat_id=eq.${chat.id}&order=id.asc`
      );
      return jsonResponse({
        chat: {
          id: chat.id,
          title: chat.title,
          model_key: chat.model_key,
          thinking_level: chat.thinking_level,
          created_at: chat.created_at,
          updated_at: chat.updated_at,
        },
        messages: msgs.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          thinking_content: m.thinking_content,
          model_key: m.model_key,
          thinking_level: m.thinking_level,
          credits_used: Number(m.credits_used),
          created_at: m.created_at,
          meta: m.meta_json || undefined,
        })),
      });
    }

    if (method === "DELETE") {
      await sbRequest(`astralia_chats?id=eq.${chat.id}&user_id=eq.${user.id}`, {
        method: "DELETE",
      });
      return jsonResponse({ deleted: true, chat_id: chat.id });
    }
  }

  // チャット送信（本物AIストリーミング + 蒸留ログ自動保存 + クレジット消費）
  if (path === "/api/chat/stream" && method === "POST") {
    const user = await requireUser(req);
    const body = (await req.json()) as {
      chat_id?: number | null;
      model_key?: string;
      thinking_level?: number;
      message?: string;
      tool_id?: string | null;
    };

    const messageText = (body.message || "").trim();
    if (!messageText) throw new ApiError(400, "メッセージを入力してください。");

    const modelRows = await sbRequest<ModelRow[]>(
      `astralia_models?model_key=eq.${encodeURIComponent(body.model_key || "meteor")}&limit=1`
    );
    const model = modelRows[0];
    if (!model) throw new ApiError(404, "選択されたモデルが見つかりません。");

    const { effects } = await getActiveEventsAndEffects();
    const modelView = serializeModel(model, user, effects);
    if (!modelView.can_use) {
      throw new ApiError(
        403,
        modelView.locked_reason || "このモデルは現在のプランでは利用できません。"
      );
    }

    const levelNum = Math.max(0, Math.min(10, Number(body.thinking_level ?? 3)));
    if (levelNum === 10 && user.role !== "OWNER") {
      throw new ApiError(403, "Lv.∞ Overdrive はオーナー専用です。");
    }
    const levelSpec =
      THINKING_LEVELS.find((t) => t.level === levelNum) || THINKING_LEVELS[3];

    const isUnlimited = user.role === "OWNER" || Boolean(user.is_unlimited_credits);
    const cost = isUnlimited
      ? 0
      : Number(
          (
            Number(model.base_credit_cost) *
            levelSpec.credit_multiplier *
            effects.credit_multiplier
          ).toFixed(2)
        );

    let remainingCredits: number | null = null;
    if (!isUnlimited) {
      const curCr = Number(user.credits ?? 0);
      if (curCr < cost) {
        throw new ApiError(
          402,
          `クレジットが不足しています（必要: ${cost} cr / 残高: ${curCr} cr）。`
        );
      }
      remainingCredits = Number((curCr - cost).toFixed(2));
      await sbRequest(`astralia_users?id=eq.${user.id}`, {
        method: "PATCH",
        body: { credits: remainingCredits },
      });
    }

    let chatId = body.chat_id ?? null;
    let historyTurns: HistoryTurn[] = [];
    const nowIso = new Date().toISOString();

    if (chatId) {
      const existingChats = await sbRequest<ChatRow[]>(
        `astralia_chats?id=eq.${chatId}&user_id=eq.${user.id}&limit=1`
      );
      if (existingChats[0]) {
        const prevMsgs = await sbRequest<MessageRow[]>(
          `astralia_messages?chat_id=eq.${chatId}&order=id.asc`
        );
        historyTurns = prevMsgs.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        }));
        await sbRequest(`astralia_chats?id=eq.${chatId}`, {
          method: "PATCH",
          body: {
            model_key: model.model_key,
            thinking_level: levelNum,
            updated_at: nowIso,
          },
        });
      } else {
        chatId = null;
      }
    }

    if (!chatId) {
      const title =
        messageText.slice(0, 28) + (messageText.length > 28 ? "..." : "");
      const createdChats = await sbRequest<ChatRow[]>("astralia_chats", {
        method: "POST",
        prefer: "return=representation",
        body: {
          user_id: user.id,
          title,
          model_key: model.model_key,
          thinking_level: levelNum,
          created_at: nowIso,
          updated_at: nowIso,
        },
      });
      chatId = createdChats[0].id;
    }

    await sbRequest("astralia_messages", {
      method: "POST",
      body: {
        chat_id: chatId,
        role: "user",
        content: messageText,
        thinking_content: "",
        model_key: model.model_key,
        thinking_level: levelNum,
        credits_used: cost,
      },
    });

    historyTurns.push({ role: "user", content: messageText });

    const startTime = Date.now();
    const encoder = new TextEncoder();
    const activeChatId = chatId;

    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        };

        let fullThinking = "";
        let fullAnswer = "";

        try {
          send({
            type: "session",
            chat_id: activeChatId,
            credits_used: cost,
            remaining_credits: remainingCredits,
            is_unlimited_credits: isUnlimited,
          });
          send({
            type: "meta",
            model: model.display_name,
            weight_file: `${model.display_name} · Live AI`,
            thinking_level: levelSpec.level,
            thinking_label: levelSpec.label,
            total_params: 0,
          });

          const { providerLabel } = await runRealAIInference({
            model,
            level: levelSpec,
            history: historyTurns,
            toolId: body.tool_id,
            onThinking: (text) => {
              fullThinking += text;
              send({ type: "thinking", text });
            },
            onAnswer: (text) => {
              fullAnswer += text;
              send({ type: "answer", text });
            },
          });

          const elapsed = Date.now() - startTime;
          const weightLabel = `${model.display_name} · ${providerLabel} · 蒸留保存済`;

          await sbRequest("astralia_messages", {
            method: "POST",
            body: {
              chat_id: activeChatId,
              role: "assistant",
              content: fullAnswer.trim(),
              thinking_content: fullThinking.trim(),
              model_key: model.model_key,
              thinking_level: levelNum,
              credits_used: cost,
              meta_json: {
                weight_file: weightLabel,
                provider: providerLabel,
                elapsed_ms: elapsed,
                thinking_label: levelSpec.label,
                distillation_ready: true,
              },
            },
          });
          await sbRequest(`astralia_chats?id=eq.${activeChatId}`, {
            method: "PATCH",
            body: { updated_at: new Date().toISOString() },
          });

          send({
            type: "done",
            elapsed_ms: elapsed,
            total_params: 0,
            weight_file: weightLabel,
          });
        } catch (err) {
          send({
            type: "error",
            message:
              err instanceof Error ? err.message : "推論中にエラーが発生しました。",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  // ==========================================
  // オーナー管理API (/api/admin/...)
  // ==========================================
  if (path === "/api/admin/stats" && method === "GET") {
    await requireOwner(req);
    const [users, models, { active }, chats, msgs, ckpts] = await Promise.all([
      sbRequest<Array<{ id: number }>>("astralia_users?select=id"),
      sbRequest<Array<{ status: string }>>("astralia_models?select=status"),
      getActiveEventsAndEffects(),
      sbRequest<Array<{ id: number }>>("astralia_chats?select=id"),
      sbRequest<Array<{ id: number }>>("astralia_messages?select=id"),
      sbRequest<CheckpointRow[]>("astralia_checkpoints?order=modified_at.desc"),
    ]);

    return jsonResponse({
      total_users: users.length,
      total_models: models.length,
      draft_models: models.filter((m) => m.status === "DRAFT").length,
      beta_models: models.filter((m) => m.status === "BETA").length,
      public_models: models.filter((m) => m.status === "PUBLIC").length,
      active_events: active.length,
      total_chats: chats.length,
      total_messages: msgs.length,
      checkpoints: {
        weights: ckpts
          .filter((c) => c.file_kind !== "tokenizer")
          .map((c) => ({
            filename: c.filename,
            size_mb: c.size_mb,
            modified_at: c.modified_at,
          })),
        tokenizers: ckpts
          .filter((c) => c.file_kind === "tokenizer")
          .map((c) => ({
            filename: c.filename,
            size_mb: c.size_mb,
            modified_at: c.modified_at,
          })),
      },
    });
  }

  // 蒸留用・学習レポート＆JSONLエクスポート（オーナー専用）
  // 例: /api/admin/dataset/export?format=jsonl
  // 例: /api/admin/dataset/export?format=report
  if (path === "/api/admin/dataset/export" && method === "GET") {
    await requireOwner(req);
    const format = (url.searchParams.get("format") || "jsonl").toLowerCase();
    const modelFilter = url.searchParams.get("model");
    const records = await buildDistillationDataset(modelFilter);

    if (format === "report") {
      const modelCounts: Record<string, number> = {};
      for (const r of records) {
        modelCounts[r.model_key] = (modelCounts[r.model_key] || 0) + 1;
      }
      const summaryLines = Object.entries(modelCounts)
        .map(([k, v]) => `- ${k}: ${v} 件`)
        .join("\n");

      const bodyLines = records
        .map(
          (r, idx) =>
            `## #${idx + 1} [${r.model_key} / Lv.${r.thinking_level}]\n` +
            `### 質問\n${r.instruction}\n\n` +
            (r.thinking ? `### 思考プロセス\n${r.thinking}\n\n` : "") +
            `### 回答\n${r.output}\n`
        )
        .join("\n---\n\n");

      const md =
        `# Astralia 学習蒸留レポート\n\n` +
        `- 作成日時: ${new Date().toISOString()}\n` +
        `- 合計ペア数: ${records.length} 件\n\n` +
        `## モデル別内訳\n${summaryLines || "- まだデータがありません"}\n\n---\n\n` +
        bodyLines;

      return new Response(md, {
        status: 200,
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": 'attachment; filename="astralia_learning_report.md"',
        },
      });
    }

    if (format === "json") {
      return jsonResponse({
        exported_at: new Date().toISOString(),
        total_pairs: records.length,
        records,
      });
    }

    const jsonl = records.map((r) => JSON.stringify(r)).join("\n");
    return new Response(jsonl, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Content-Disposition": 'attachment; filename="astralia_distill_dataset.jsonl"',
      },
    });
  }

  if (path === "/api/admin/models") {
    const owner = await requireOwner(req);
    const { effects } = await getActiveEventsAndEffects();

    if (method === "GET") {
      const rows = await sbRequest<ModelRow[]>(
        "astralia_models?order=sort_order.asc,id.asc"
      );
      return jsonResponse({
        models: rows.map((m) => serializeModel(m, owner, effects)),
      });
    }

    if (method === "POST") {
      const body = (await req.json()) as Partial<ModelRow>;
      const key = (body.model_key || "").trim();
      const name = (body.display_name || "").trim();
      if (!key || !name) throw new ApiError(400, "モデルIDと表示名は必須です。");

      const dup = await sbRequest<Array<{ id: number }>>(
        `astralia_models?model_key=eq.${encodeURIComponent(key)}&select=id&limit=1`
      );
      if (dup.length > 0) throw new ApiError(400, "同じモデルIDがすでに存在します。");

      const created = await sbRequest<ModelRow[]>("astralia_models", {
        method: "POST",
        prefer: "return=representation",
        body: {
          model_key: key,
          display_name: name,
          category: body.category || "general",
          model_type: body.model_type || "text",
          description: (body.description || "").trim() || "カスタムモデル",
          required_plan_tier: Number(body.required_plan_tier ?? 1),
          base_credit_cost: Number(body.base_credit_cost ?? 1),
          status: body.status || "DRAFT",
          weight_filename: (body.weight_filename || "").trim() || "astralia_latest.pt",
          tokenizer_filename: body.tokenizer_filename ?? "astralia_tokenizer.json",
          default_temperature: Number(body.default_temperature ?? 0.7),
          sort_order: Number(body.sort_order ?? 99),
        },
      });
      return jsonResponse({ model: serializeModel(created[0], owner, effects) });
    }
  }

  const adminModelMatch = path.match(/^\/api\/admin\/models\/(\d+)$/);
  if (adminModelMatch) {
    const owner = await requireOwner(req);
    const modelId = Number(adminModelMatch[1]);

    if (method === "PATCH") {
      const body = (await req.json()) as Record<string, unknown>;
      const updated = await sbRequest<ModelRow[]>(
        `astralia_models?id=eq.${modelId}`,
        {
          method: "PATCH",
          prefer: "return=representation",
          body,
        }
      );
      if (!updated[0]) throw new ApiError(404, "モデルが見つかりません。");
      const { effects } = await getActiveEventsAndEffects();
      return jsonResponse({ model: serializeModel(updated[0], owner, effects) });
    }

    if (method === "DELETE") {
      await sbRequest(`astralia_models?id=eq.${modelId}`, { method: "DELETE" });
      return jsonResponse({ deleted: true });
    }
  }

  if (path === "/api/admin/checkpoints/upload" && method === "POST") {
    await requireOwner(req);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(400, "ファイルが選択されていません。");
    }
    const sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
    const kind = file.name.toLowerCase().endsWith(".json") ? "tokenizer" : "weight";

    await sbRequest("astralia_checkpoints?on_conflict=filename", {
      method: "POST",
      prefer: "resolution=merge-duplicates",
      body: {
        filename: file.name,
        file_kind: kind,
        size_mb: sizeMb,
        modified_at: Date.now(),
      },
    });
    return jsonResponse({ uploaded: true, filename: file.name, size_mb: sizeMb });
  }

  if (path === "/api/admin/events") {
    await requireOwner(req);
    if (method === "GET") {
      const rows = await sbRequest<EventRow[]>("astralia_events?order=id.desc");
      return jsonResponse({ events: rows });
    }
    if (method === "POST") {
      const body = (await req.json()) as Partial<EventRow>;
      const created = await sbRequest<EventRow[]>("astralia_events", {
        method: "POST",
        prefer: "return=representation",
        body: {
          title: (body.title || "").trim(),
          description: (body.description || "").trim(),
          banner_text: (body.banner_text || "").trim(),
          is_active: body.is_active ?? true,
          unlock_all_public_models: body.unlock_all_public_models ?? false,
          unlock_beta_models: body.unlock_beta_models ?? false,
          credit_multiplier: Number(body.credit_multiplier ?? 1.0),
          start_at: body.start_at || new Date().toISOString(),
          end_at: body.end_at || new Date(Date.now() + 86400000).toISOString(),
        },
      });
      return jsonResponse({ event: created[0] });
    }
  }

  const adminEventMatch = path.match(/^\/api\/admin\/events\/(\d+)$/);
  if (adminEventMatch) {
    await requireOwner(req);
    const eventId = Number(adminEventMatch[1]);
    if (method === "PATCH") {
      const body = (await req.json()) as Record<string, unknown>;
      const updated = await sbRequest<EventRow[]>(
        `astralia_events?id=eq.${eventId}`,
        {
          method: "PATCH",
          prefer: "return=representation",
          body,
        }
      );
      if (!updated[0]) throw new ApiError(404, "イベントが見つかりません。");
      return jsonResponse({ event: updated[0] });
    }
    if (method === "DELETE") {
      await sbRequest(`astralia_events?id=eq.${eventId}`, { method: "DELETE" });
      return jsonResponse({ deleted: true });
    }
  }

  if (path === "/api/admin/features" && method === "GET") {
    await requireOwner(req);
    const rows = await sbRequest<FeatureRow[]>(
      "astralia_feature_flags?order=id.asc"
    );
    return jsonResponse({ features: rows });
  }

  const adminFeatureMatch = path.match(/^\/api\/admin\/features\/([^/]+)$/);
  if (adminFeatureMatch && method === "PATCH") {
    await requireOwner(req);
    const flagKey = decodeURIComponent(adminFeatureMatch[1]);
    const body = (await req.json()) as { visibility?: string };
    const updated = await sbRequest<FeatureRow[]>(
      `astralia_feature_flags?flag_key=eq.${encodeURIComponent(flagKey)}`,
      {
        method: "PATCH",
        prefer: "return=representation",
        body: {
          visibility: body.visibility,
          updated_at: new Date().toISOString(),
        },
      }
    );
    if (!updated[0]) throw new ApiError(404, "機能フラグが見つかりません。");
    return jsonResponse({ feature: updated[0] });
  }

  if (path === "/api/admin/users" && method === "GET") {
    await requireOwner(req);
    const rows = await sbRequest<UserRow[]>("astralia_users?order=id.asc");
    return jsonResponse({ users: rows.map(serializeUser) });
  }

  const adminUserMatch = path.match(/^\/api\/admin\/users\/(\d+)$/);
  if (adminUserMatch && method === "PATCH") {
    await requireOwner(req);
    const userId = Number(adminUserMatch[1]);
    const existing = await sbRequest<UserRow[]>(
      `astralia_users?id=eq.${userId}&limit=1`
    );
    const target = existing[0];
    if (!target) throw new ApiError(404, "ユーザーが見つかりません。");

    const body = (await req.json()) as {
      plan_tier?: number;
      set_credits?: number;
      add_credits?: number;
      is_unlimited_credits?: boolean;
      is_banned?: boolean;
    };

    const patch: Record<string, unknown> = {};
    if (body.plan_tier !== undefined) patch.plan_tier = body.plan_tier;
    if (body.set_credits !== undefined) {
      patch.credits = Number(Number(body.set_credits).toFixed(2));
    }
    if (body.add_credits !== undefined && !target.is_unlimited_credits) {
      patch.credits = Number(
        (Number(target.credits ?? 0) + Number(body.add_credits)).toFixed(2)
      );
    }
    if (body.is_unlimited_credits !== undefined) {
      patch.is_unlimited_credits = body.is_unlimited_credits;
    }
    if (body.is_banned !== undefined && target.role !== "OWNER") {
      patch.is_banned = body.is_banned;
    }

    const updated = await sbRequest<UserRow[]>(`astralia_users?id=eq.${userId}`, {
      method: "PATCH",
      prefer: "return=representation",
      body: patch,
    });
    return jsonResponse({ user: serializeUser(updated[0]) });
  }

  if (path === "/api/admin/credits/broadcast" && method === "POST") {
    await requireOwner(req);
    const body = (await req.json()) as { amount?: number; reason?: string };
    const amount = Number(body.amount ?? 0);
    if (amount <= 0) throw new ApiError(400, "配布量は1以上にしてください。");

    const targets = await sbRequest<UserRow[]>(
      "astralia_users?is_unlimited_credits=eq.false&is_banned=eq.false"
    );
    for (const u of targets) {
      const next = Number((Number(u.credits ?? 0) + amount).toFixed(2));
      await sbRequest(`astralia_users?id=eq.${u.id}`, {
        method: "PATCH",
        body: { credits: next },
      });
    }
    return jsonResponse({
      distributed_to_users: targets.length,
      amount_each: amount,
      reason: body.reason || "運営からのプレゼント",
    });
  }

  throw new ApiError(404, `エンドポイントが見つかりません: ${method} ${path}`);
}

async function safeHandler(req: Request): Promise<Response> {
  try {
    return await handleApi(req);
  } catch (err) {
    if (err instanceof ApiError) {
      return jsonResponse({ detail: err.message }, err.status);
    }
    const msg = err instanceof Error ? err.message : "サーバーエラーが発生しました。";
    return jsonResponse({ detail: msg }, 500);
  }
}

export async function GET(req: Request): Promise<Response> {
  return safeHandler(req);
}

export async function POST(req: Request): Promise<Response> {
  return safeHandler(req);
}

export async function PATCH(req: Request): Promise<Response> {
  return safeHandler(req);
}

export async function DELETE(req: Request): Promise<Response> {
  return safeHandler(req);
}
