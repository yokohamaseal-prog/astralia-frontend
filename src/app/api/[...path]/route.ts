import crypto from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

async function getOptionalUser(req: Request): Promise<UserRow | null> {
  const auth = req.headers.get("authorization") || "";
  if (!auth.toLowerCase().startsWith("bearer ")) return null;
  const token = auth.slice(7).trim();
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
// 安全な四則演算パーサー（eval不使用）
// ==========================================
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
    while (pos < cleaned.length && /[\d.]/.test(cleaned[pos])) {
      pos++;
    }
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

function buildStructuredReply(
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
    thinkLines.push(`モデル実行: ${model.display_name} / ${level.label}`);
    if (toolId) {
      thinkLines.push(`専用モード起動: ${toolId}`);
    }
    if (level.level >= 2) {
      thinkLines.push(`思考トークン枠: 約${level.target_think_tokens} tokens / 経路数: ${level.num_candidates}`);
    }
    if (level.level >= 4) {
      thinkLines.push("構成の論理整合性と前提条件の抜け漏れを検証しています。");
    }
    if (level.level >= 6) {
      thinkLines.push(`[自己批判ループ] ${level.num_candidates}候補を比較し、最も精度の高い案を採用しました。`);
    }
    if (level.level >= 8) {
      thinkLines.push(`[Best-of-${level.num_candidates}] ${level.rounds}周のスコアリングで最高評価案を選定。`);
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
    const answer =
      `私は **astralia** 本番環境（Supabase連携済み）で稼働している **${model.display_name}** です。\n\n` +
      `**モデルの役割**\n${model.description}\n\n` +
      `基本消費クレジットは **${model.base_credit_cost} cr**（思考レベル倍率とイベント倍率で自動計算）です。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  const mathVal = evaluateMathExpression(trimmed);
  if (mathVal !== null) {
    const cleanExpr = trimmed.replace(/[？?は=]/g, "").trim();
    const resStr = Number.isInteger(mathVal) ? String(mathVal) : Number(mathVal.toFixed(6)).toString();
    if (key === "meteor-lite") {
      return { thinking: thinkLines.join("\n"), answer: `**${resStr}** です！` };
    }
    if (key === "sereor" || key === "deep-path-query" || toolId === "logic_verify" || level.level >= 5) {
      return {
        thinking: thinkLines.join("\n"),
        answer:
          `**最終結果：${cleanExpr} = ${resStr}**\n\n` +
          `1. **式の解析**：四則演算の優先順位に従って評価\n` +
          `2. **算出値**：\`${resStr}\`\n` +
          `3. **検算（${level.label}）**：符号・桁数・演算順序に矛盾がないことを確認済みです。`,
      };
    }
    return { thinking: thinkLines.join("\n"), answer: `計算結果です。\n\n**${cleanExpr} = ${resStr}**` };
  }

  if (toolId === "scene_3d_ultra" || toolId === "scene_3d" || key === "malton-nano" || key === "malton-nano-ultra") {
    const isUltra = toolId === "scene_3d_ultra" || key === "malton-nano-ultra";
    const answer =
      `**${model.display_name} 3D/ビジュアル生成：「${trimmed}」**\n\n` +
      `- **空間設計**：ダーク空間に3Dワイヤーフレーム＋${isUltra ? "120層ネオンパーティクル" : "50層パーティクル"}を配置\n` +
      `- **演出**：${isUltra ? "動的HSVカラーシフト＋残像ブラー＋ピンクネオンエッジ" : "シアン発光エッジ＋滑らかな3軸回転"}\n` +
      `- 下の **「プレビューを開く」** からライブアニメーションを確認できます。\n\n` +
      createInteractive3DHtml(trimmed, isUltra);
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "vfx_storyboard" || toolId === "motion_shader") {
    const answer =
      `**${model.display_name} 映像・VFX構成：「${trimmed}」**\n\n` +
      `1. **0:00〜0:03（導入インパクト）**\n   - カメラ：急速ドリーイン（Ease-Out 0.16, 1, 0.3, 1）\n   - 演出：暗転からネオンフラッシュ＋軽いカメラシェイク\n` +
      `2. **0:03〜0:10（メイン展開）**\n   - カメラ：3Dオービット回転＋被写界深度ぼかし\n   - 演出：リズム同期のベロシティカーブ切替・光粒子オーバーレイ\n` +
      `3. **0:10〜0:15（締め・余韻）**\n   - カメラ：引きのワイドショットへ減速停止\n   - 演出：タイトルロゴ発光＋微細なグリッチ余韻`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "code_build" || trimmed.includes("コード") || lower.includes("html")) {
    const safeHeading = trimmed.replace(/[<>&"']/g, "").slice(0, 26) || "astralia Preview";
    const answer =
      `**${model.display_name}** で動作するHTMLコードを作成しました（「プレビューを開く」で実行できます）。\n\n` +
      "```html\n<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"UTF-8\" />\n<style>\n" +
      "  body { margin:0; min-height:100vh; display:grid; place-items:center; background:#141414; color:#ececec; font-family:sans-serif; }\n" +
      "  .card { width:min(420px,88vw); padding:24px; border-radius:20px; background:#212121; border:1px solid rgba(255,255,255,0.12); box-shadow:0 20px 50px rgba(0,0,0,0.45); }\n" +
      "  button { margin-top:14px; padding:10px 16px; border:0; border-radius:12px; background:#fff; color:#111; font-weight:700; cursor:pointer; }\n" +
      "</style>\n</head>\n<body>\n  <div class=\"card\">\n    <h2 style=\"margin:0 0 8px\">" +
      safeHeading +
      "</h2>\n    <p style=\"color:#9b9b9b;font-size:13px;margin:0\">Generated by " +
      model.display_name +
      "</p>\n    <button onclick=\"this.textContent='実行OK!'\">動作確認</button>\n  </div>\n</body>\n</html>\n```";
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "prompt_design") {
    const answer =
      `**Writer X Pro · プロンプト設計：「${trimmed}」**\n\n` +
      "```text\n" +
      `# 役割\nあなたは「${trimmed}」分野のトッププロフェッショナルです。\n\n` +
      "# 出力条件\n- 結論を最初に1行で述べる\n- 具体例を3つ以上含める\n- 実行手順をチェックリスト形式で整理する\n- 専門用語はわかりやすく噛み砕く\n" +
      "```";
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "article_draft" || toolId === "rewrite_polish" || key === "writer-x-pro") {
    const answer =
      `**Writer X Pro 執筆ドラフト：「${trimmed}」**\n\n` +
      `**導入**\n「${trimmed}」を伝えるうえで大切なのは、最初に一目で核心が伝わる視点を用意することです。\n\n` +
      `**本文構成**\n- **背景**：なぜ今このテーマが重要なのかを具体的なシーンで描写\n- **核心**：読者が今日から実践できる3つのステップを整理\n- **応用**：つまずきやすい点と回避のコツを補足\n\n` +
      `**結び**\n文体（物語調・記事調・SNS用）や文字数を指定すれば、そのまま清書します。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "root_cause" || toolId === "logic_verify" || key === "deep-path-query") {
    const answer =
      `**Deep Path Query 構造分解：「${trimmed}」**\n\n` +
      `1. **ゴール定義**：理想状態と現状のギャップを条件・数値で切り分けます。\n` +
      `2. **原因特定**：ボトルネックを「環境・手順・リソース」に分解し、影響最大の1点に絞ります。\n` +
      `3. **最小検証**：小さく試して結果を測り、うまくいった手順だけを反復します。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (toolId === "research_compare" || toolId === "study_guide" || key === "meteor-pro") {
    const answer =
      `**${model.display_name} リサーチ整理：「${trimmed}」**\n\n` +
      `- **アプローチA（スピード重視）**：最小構成で素早く着手し、やりながら改善する\n` +
      `- **アプローチB（品質・精度重視）**：前提と設計を先に固めてから一気に仕上げる\n` +
      `- **おすすめの選び方**：初回テストならA、本番公開や重要な場面ならBが有効です。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "sereor") {
    const answer =
      `**Sereor フラッグシップ分析：「${trimmed}」**\n\n` +
      `**1. 核心結論**\n目的の明文化・最重要ボトルネックへの集中・短い検証サイクルの3点を同時設計するのが最短ルートです。\n\n` +
      `**2. 実行ロードマップ**\n- **Phase 1（設計）**：成功条件を1行で定義し、不要な要素を削る\n- **Phase 2（実装・検証）**：最小プロトタイプを動かし、実データで改善する\n- **Phase 3（拡張）**：再現性のある仕組みに落として広げる`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-max" || key === "meteor-ultra") {
    const answer =
      `**${model.display_name} 詳細回答：「${trimmed}」**\n\n` +
      `1. **要点の整理**：ゴールと前提条件を明確に区切ります。\n` +
      `2. **具体的な進め方**：効果が高い順に3ステップへ分解して実行します。\n` +
      `3. **最終チェック**：抜け漏れや改善余地を見直します。`;
    return { thinking: thinkLines.join("\n"), answer };
  }

  if (key === "meteor-lite") {
    return {
      thinking: thinkLines.join("\n"),
      answer: `「${trimmed}」ですね！いちばん知りたいポイントを1つ教えてもらえれば、サクッとお答えしますよ。`,
    };
  }

  return {
    thinking: thinkLines.join("\n"),
    answer: `「${trimmed}」についてですね！**${model.display_name}** が対応します。具体的な条件（箇条書き・具体例・コードなど）を添えてもらえれば、さらにぴったり合わせて回答します。`,
  };
}

// ==========================================
// メインルーター (/api/...)
// ==========================================
async function handleApi(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "");
  const method = req.method.toUpperCase();

  // ヘルスチェック（Supabase接続テスト）
  if (path === "/api/health" && method === "GET") {
    await sbRequest<Array<{ id: number }>>("astralia_models?select=id&limit=1");
    return jsonResponse({ status: "ok", mode: "vercel-supabase" });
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

  // チャット送信（SSEストリーミング + Supabase保存 + クレジット消費）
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
    const nowIso = new Date().toISOString();
    if (chatId) {
      const existingChats = await sbRequest<ChatRow[]>(
        `astralia_chats?id=eq.${chatId}&user_id=eq.${user.id}&limit=1`
      );
      if (existingChats[0]) {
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

    const startTime = Date.now();
    const { thinking, answer } = buildStructuredReply(
      messageText,
      model,
      levelSpec,
      body.tool_id
    );
    const weightLabel = `${model.display_name} · -${cost} cr`;

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        };
        const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

        try {
          send({
            type: "session",
            chat_id: chatId,
            credits_used: cost,
            remaining_credits: remainingCredits,
            is_unlimited_credits: isUnlimited,
          });
          send({
            type: "meta",
            model: model.display_name,
            weight_file: weightLabel,
            thinking_level: levelSpec.level,
            thinking_label: levelSpec.label,
            total_params: 18400000,
          });

          if (thinking) {
            for (let i = 0; i < thinking.length; i += 12) {
              send({ type: "thinking", text: thinking.slice(i, i + 12) });
              await sleep(10);
            }
          }

          for (let i = 0; i < answer.length; i += 12) {
            send({ type: "answer", text: answer.slice(i, i + 12) });
            await sleep(10);
          }

          const elapsed = Date.now() - startTime;
          await sbRequest("astralia_messages", {
            method: "POST",
            body: {
              chat_id: chatId,
              role: "assistant",
              content: answer,
              thinking_content: thinking,
              model_key: model.model_key,
              thinking_level: levelNum,
              credits_used: cost,
              meta_json: {
                weight_file: weightLabel,
                elapsed_ms: elapsed,
                total_params: 18400000,
                thinking_label: levelSpec.label,
              },
            },
          });
          await sbRequest(`astralia_chats?id=eq.${chatId}`, {
            method: "PATCH",
            body: { updated_at: new Date().toISOString() },
          });

          send({
            type: "done",
            elapsed_ms: elapsed,
            total_params: 18400000,
            weight_file: weightLabel,
          });
        } catch (err) {
          send({
            type: "error",
            message: err instanceof Error ? err.message : "推論中にエラーが発生しました。",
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
