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

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const custom = window.localStorage.getItem(CUSTOM_API_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, "");
    }
  }
  const envUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:7860";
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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errData = await res.json();
      if (errData?.detail) {
        detail = typeof errData.detail === "string" ? errData.detail : JSON.stringify(errData.detail);
      }
    } catch {
      // JSONでないエラーは無視してHTTPコードを表示
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

// ==========================================
// 認証API
// ==========================================
export async function registerUser(payload: {
  username: string;
  email: string;
  password: string;
}) {
  return apiRequest<{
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
  return apiRequest<{
    access_token: string;
    token_type: string;
    user: UserProfile;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMe() {
  return apiRequest<{ user: UserProfile }>("/api/auth/me");
}

export async function claimDailyBonus() {
  return apiRequest<{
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
  return apiRequest<{
    general: AIModelItem[];
    specialized: AIModelItem[];
    event_effects: EventEffects;
  }>("/api/models");
}

export async function fetchThinkingLevels() {
  return apiRequest<{ levels: ThinkingLevel[] }>("/api/thinking-levels");
}

export async function fetchActiveEvents() {
  return apiRequest<{ events: EventItem[]; effects: EventEffects }>("/api/events/active");
}

export async function fetchFeatures() {
  return apiRequest<{ flags: Record<string, boolean>; items: FeatureFlagItem[] }>("/api/features");
}

export async function fetchChats() {
  return apiRequest<{ chats: ChatSessionItem[] }>("/api/chats");
}

export async function fetchChatDetail(chatId: number) {
  return apiRequest<{ chat: ChatSessionItem; messages: ChatMessageItem[] }>(`/api/chats/${chatId}`);
}

export async function deleteChat(chatId: number) {
  return apiRequest<{ deleted: boolean; chat_id: number }>(`/api/chats/${chatId}`, {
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
  },
  callbacks: StreamCallbacks,
  signal?: AbortSignal
): Promise<void> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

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

  if (!res.body) {
    throw new Error("ストリーミング応答を取得できませんでした。");
  }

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
      const lines = part.split("\n");
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const rawJson = line.slice(5).trim();
        if (!rawJson) continue;
        try {
          const event = JSON.parse(rawJson);
          if (event.type === "session" && callbacks.onSession) {
            callbacks.onSession(event);
          } else if (event.type === "meta" && callbacks.onMeta) {
            callbacks.onMeta(event);
          } else if (event.type === "thinking" && callbacks.onThinking) {
            callbacks.onThinking(event.text || "");
          } else if (event.type === "answer" && callbacks.onAnswer) {
            callbacks.onAnswer(event.text || "");
          } else if (event.type === "done" && callbacks.onDone) {
            callbacks.onDone(event);
          } else if (event.type === "error" && callbacks.onError) {
            callbacks.onError(event.message || "推論エラーが発生しました。");
          }
        } catch {
          // 不完全な行はスキップ
        }
      }
    }
  }
}

// ==========================================
// オーナー管理API (/api/admin/...)
// ==========================================
export async function adminFetchStats() {
  return apiRequest<AdminStats>("/api/admin/stats");
}

export async function adminFetchModels() {
  return apiRequest<{ models: AIModelItem[] }>("/api/admin/models");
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
  return apiRequest<{ model: AIModelItem }>("/api/admin/models", {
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
  return apiRequest<{ model: AIModelItem }>(`/api/admin/models/${modelId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteModel(modelId: number) {
  return apiRequest<{ deleted: boolean }>(`/api/admin/models/${modelId}`, {
    method: "DELETE",
  });
}

export async function adminUploadCheckpoint(file: File) {
  const form = new FormData();
  form.append("file", file);
  return apiRequest<{ uploaded: boolean; filename: string; size_mb: number }>(
    "/api/admin/checkpoints/upload",
    {
      method: "POST",
      body: form,
    }
  );
}

export async function adminFetchEvents() {
  return apiRequest<{ events: EventItem[] }>("/api/admin/events");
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
  return apiRequest<{ event: EventItem }>("/api/admin/events", {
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
  return apiRequest<{ event: EventItem }>(`/api/admin/events/${eventId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminDeleteEvent(eventId: number) {
  return apiRequest<{ deleted: boolean }>(`/api/admin/events/${eventId}`, {
    method: "DELETE",
  });
}

export async function adminFetchFeatures() {
  return apiRequest<{ features: FeatureFlagItem[] }>("/api/admin/features");
}

export async function adminUpdateFeature(
  flagKey: string,
  visibility: "OFF" | "OWNER_ONLY" | "ALL_USERS"
) {
  return apiRequest<{ feature: FeatureFlagItem }>(`/api/admin/features/${flagKey}`, {
    method: "PATCH",
    body: JSON.stringify({ visibility }),
  });
}

export async function adminFetchUsers() {
  return apiRequest<{ users: UserProfile[] }>("/api/admin/users");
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
  return apiRequest<{ user: UserProfile }>(`/api/admin/users/${userId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function adminBroadcastCredits(amount: number, reason: string) {
  return apiRequest<{
    distributed_to_users: number;
    amount_each: number;
    reason: string;
  }>("/api/admin/credits/broadcast", {
    method: "POST",
    body: JSON.stringify({ amount, reason }),
  });
}
