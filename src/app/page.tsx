"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Brain,
  ChevronDown,
  ChevronUp,
  Code2,
  Crown,
  Gift,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  Paperclip,
  Play,
  Plus,
  Send,
  Server,
  Shield,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  claimDailyBonus,
  deleteChat,
  fetchActiveEvents,
  fetchChatDetail,
  fetchChats,
  fetchFeatures,
  fetchMe,
  fetchModels,
  fetchThinkingLevels,
  getApiBaseUrl,
  getAuthToken,
  setAuthToken,
  setCustomApiBaseUrl,
  streamChat,
} from "@/lib/api";
import {
  AIModelItem,
  ChatMessageItem,
  ChatSessionItem,
  EventEffects,
  EventItem,
  ThinkingLevel,
  UserProfile,
} from "@/lib/types";

function extractHtmlBlock(content: string): string | null {
  const match = content.match(/```html\s*([\s\S]*?)```/i);
  return match ? match[1].trim() : null;
}

const PLAN_BADGE_STYLE: Record<number, string> = {
  1: "border-slate-500/40 bg-slate-500/15 text-slate-300",
  2: "border-cyan-400/40 bg-cyan-500/15 text-cyan-300",
  3: "border-purple-400/40 bg-purple-500/15 text-purple-300",
  4: "border-amber-400/50 bg-amber-500/20 text-amber-300",
};

export default function HomePage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [generalModels, setGeneralModels] = useState<AIModelItem[]>([]);
  const [specializedModels, setSpecializedModels] = useState<AIModelItem[]>([]);
  const [thinkingLevels, setThinkingLevels] = useState<ThinkingLevel[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventEffects, setEventEffects] = useState<EventEffects>({
    unlock_all_public_models: false,
    unlock_beta_models: false,
    credit_multiplier: 1.0,
  });
  const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({
    thinking_slider_11: true,
    event_banners: true,
  });

  const [chats, setChats] = useState<ChatSessionItem[]>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const [selectedModelKey, setSelectedModelKey] = useState<string>("meteor");
  const [thinkingLevel, setThinkingLevel] = useState<number>(3);
  const [inputText, setInputText] = useState("");
  const [attachedFileText, setAttachedFileText] = useState<{
    name: string;
    content: string;
  } | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelTab, setModelTab] = useState<"general" | "specialized">("general");
  const [thinkingPanelOpen, setThinkingPanelOpen] = useState(false);
  const [expandedThinkIds, setExpandedThinkIds] = useState<Record<string, boolean>>({});
  const [artifactHtml, setArtifactHtml] = useState<string | null>(null);

  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [showApiModal, setShowApiModal] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const allModels = useMemo(
    () => [...generalModels, ...specializedModels],
    [generalModels, specializedModels]
  );

  const currentModel = useMemo(
    () => allModels.find((m) => m.model_key === selectedModelKey) || allModels[0] || null,
    [allModels, selectedModelKey]
  );

  const currentThinkingSpec = useMemo(
    () =>
      thinkingLevels.find((t) => t.level === thinkingLevel) ||
      thinkingLevels[0] || {
        level: 3,
        code: "standard",
        label: "Lv.3 Standard",
        description: "標準思考",
        target_think_tokens: 64,
        num_candidates: 1,
        self_critique: false,
        rounds: 1,
        credit_multiplier: 1.5,
        owner_only: false,
        ui_color: "#8B5CF6",
      },
    [thinkingLevels, thinkingLevel]
  );

  const estimatedCost = useMemo(() => {
    if (!currentModel) return 0;
    if (user?.role === "OWNER" || user?.is_unlimited_credits) return 0;
    return Number(
      (
        currentModel.base_credit_cost *
        currentThinkingSpec.credit_multiplier *
        eventEffects.credit_multiplier
      ).toFixed(2)
    );
  }, [currentModel, currentThinkingSpec, eventEffects, user]);

  const loadInitialData = useCallback(async () => {
    setConnectionError(null);
    setApiUrlInput(getApiBaseUrl());
    try {
      const token = getAuthToken();
      let meUser: UserProfile | null = null;
      if (token) {
        try {
          const meRes = await fetchMe();
          meUser = meRes.user;
          setUser(meRes.user);
        } catch {
          setAuthToken(null);
          setUser(null);
        }
      } else {
        setUser(null);
      }

      const [modelsRes, levelsRes, eventsRes, featuresRes] = await Promise.all([
        fetchModels(),
        fetchThinkingLevels(),
        fetchActiveEvents(),
        fetchFeatures(),
      ]);

      setGeneralModels(modelsRes.general);
      setSpecializedModels(modelsRes.specialized);
      setEventEffects(modelsRes.event_effects);
      setThinkingLevels(levelsRes.levels);
      setEvents(eventsRes.events);
      setFeatureFlags(featuresRes.flags);

      const combined = [...modelsRes.general, ...modelsRes.specialized];
      if (combined.length > 0 && !combined.some((m) => m.model_key === selectedModelKey)) {
        const usable = combined.find((m) => m.can_use) || combined[0];
        setSelectedModelKey(usable.model_key);
      }

      if (meUser) {
        const chatRes = await fetchChats();
        setChats(chatRes.chats);
      } else {
        setChats([]);
      }
    } catch (err) {
      setConnectionError(
        err instanceof Error
          ? `バックエンドAPI (${getApiBaseUrl()}) に接続できません: ${err.message}`
          : "バックエンドAPIに接続できません。"
      );
    }
  }, [selectedModelKey]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  async function handleSelectChat(chatId: number) {
    try {
      const res = await fetchChatDetail(chatId);
      setActiveChatId(chatId);
      setMessages(res.messages);
      setSelectedModelKey(res.chat.model_key);
      setThinkingLevel(res.chat.thinking_level);
      setSidebarOpen(false);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : "チャット読み込みエラー");
    }
  }

  function handleNewChat() {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    setActiveChatId(null);
    setMessages([]);
    setArtifactHtml(null);
    setSidebarOpen(false);
  }

  async function handleDeleteChat(chatId: number, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await deleteChat(chatId);
      setChats((prev) => prev.filter((c) => c.id !== chatId));
      if (activeChatId === chatId) {
        setActiveChatId(null);
        setMessages([]);
      }
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  async function handleDailyBonus() {
    try {
      const res = await claimDailyBonus();
      setUser(res.user);
      setStatusBanner(res.message);
      setTimeout(() => setStatusBanner(null), 4000);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : "受け取りできませんでした");
      setTimeout(() => setStatusBanner(null), 4000);
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setChats([]);
    setActiveChatId(null);
    setMessages([]);
    loadInitialData();
  }

  function handleFileAttach(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "").slice(0, 3000);
      setAttachedFileText({ name: file.name, content: text });
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  async function handleSend() {
    const rawText = inputText.trim();
    if (!rawText || isStreaming) return;
    if (!user) {
      setStatusBanner("チャットを送信するにはログインまたは新規登録してください。");
      return;
    }
    if (currentModel && !currentModel.can_use) {
      setStatusBanner(currentModel.locked_reason || "このモデルは現在のプランでは利用できません。");
      return;
    }

    const fullPrompt = attachedFileText
      ? `${rawText}\n\n[添付ファイル: ${attachedFileText.name}]\n${attachedFileText.content}`
      : rawText;

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: "user",
        content: fullPrompt,
        thinking_content: "",
        model_key: selectedModelKey,
        thinking_level: thinkingLevel,
        credits_used: estimatedCost,
        created_at: new Date().toISOString(),
      },
      {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        thinking_content: "",
        model_key: selectedModelKey,
        thinking_level: thinkingLevel,
        credits_used: 0,
        created_at: new Date().toISOString(),
      },
    ]);

    if (thinkingLevel > 0) {
      setExpandedThinkIds((prev) => ({ ...prev, [assistantMsgId]: true }));
    }

    setInputText("");
    setAttachedFileText(null);
    setIsStreaming(true);
    setStatusBanner(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      await streamChat(
        {
          chat_id: activeChatId,
          model_key: selectedModelKey,
          thinking_level: thinkingLevel,
          message: fullPrompt,
        },
        {
          onSession: (data) => {
            setActiveChatId(data.chat_id);
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    credits: data.remaining_credits,
                    is_unlimited_credits: data.is_unlimited_credits,
                  }
                : prev
            );
          },
          onMeta: (meta) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      meta: {
                        ...m.meta,
                        weight_file: meta.weight_file,
                        total_params: meta.total_params,
                        thinking_label: meta.thinking_label,
                      },
                    }
                  : m
              )
            );
          },
          onThinking: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, thinking_content: m.thinking_content + chunk }
                  : m
              )
            );
          },
          onAnswer: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, content: m.content + chunk } : m
              )
            );
          },
          onDone: (done) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      meta: {
                        ...m.meta,
                        elapsed_ms: done.elapsed_ms,
                        total_params: done.total_params,
                        weight_file: done.weight_file,
                      },
                    }
                  : m
              )
            );
          },
          onError: (msg) => {
            setStatusBanner(msg);
          },
        },
        controller.signal
      );

      const chatRes = await fetchChats();
      setChats(chatRes.chats);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        setStatusBanner(err instanceof Error ? err.message : "送信中にエラーが発生しました。");
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setIsStreaming(false);
  }

  function handleSaveApiModal() {
    setCustomApiBaseUrl(apiUrlInput);
    setShowApiModal(false);
    loadInitialData();
  }

  const maxSliderLevel = user?.role === "OWNER" ? 10 : 9;
  const isOverdrive = thinkingLevel === 10;

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#07080d] text-slate-100">
      {/* モバイル用サイドバーオーバーレイ */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
        />
      )}

      {/* 左サイドバー */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-[#0b0d14] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="rainbow-text text-lg font-extrabold tracking-tight">
                astralia
              </span>
              <span className="ml-1.5 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                1.0
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-semibold text-white transition hover:border-fuchsia-400/50 hover:bg-white/10"
          >
            <Plus className="h-4 w-4" />
            新しいチャット
          </button>
        </div>

        {/* チャット履歴 */}
        <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            チャット履歴
          </p>
          {!user ? (
            <p className="px-2 py-3 text-xs text-slate-500">
              ログインすると会話履歴がSupabaseに保存されます。
            </p>
          ) : chats.length === 0 ? (
            <p className="px-2 py-3 text-xs text-slate-500">まだ履歴がありません。</p>
          ) : (
            chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => handleSelectChat(chat.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-xs transition ${
                  activeChatId === chat.id
                    ? "border border-fuchsia-500/30 bg-fuchsia-500/15 text-white"
                    : "text-slate-300 hover:bg-white/5"
                }`}
              >
                <span className="truncate pr-2">{chat.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="opacity-60 hover:text-rose-400 hover:opacity-100"
                  title="削除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* ユーザー情報・クレジット・オーナー管理リンク */}
        <div className="border-t border-white/10 p-3">
          {user ? (
            <div className="space-y-2.5">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 truncate">
                    {user.role === "OWNER" && (
                      <Crown className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <span className="truncate text-sm font-bold text-white">
                      {user.username}
                    </span>
                  </div>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${
                      PLAN_BADGE_STYLE[user.plan_tier] || PLAN_BADGE_STYLE[1]
                    }`}
                  >
                    {user.role === "OWNER" ? "OWNER / MAX" : user.plan_name}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                  <span>クレジット残高</span>
                  <span
                    className={`font-bold ${
                      user.is_unlimited_credits ? "rainbow-text" : "text-cyan-300"
                    }`}
                  >
                    {user.is_unlimited_credits ? "∞ 無限" : `${user.credits ?? 0} cr`}
                  </span>
                </div>
              </div>

              {!user.is_unlimited_credits && (
                <button
                  type="button"
                  onClick={handleDailyBonus}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Gift className="h-3.5 w-3.5" />
                  デイリーボーナス受取
                </button>
              )}

              {user.role === "OWNER" && (
                <Link
                  href="/admin"
                  className="rainbow-border block rounded-xl p-[1px]"
                >
                  <div className="flex items-center justify-center gap-2 rounded-[11px] bg-[#0e101c] py-2 text-xs font-bold text-white hover:bg-[#141729]">
                    <Shield className="h-4 w-4 text-fuchsia-400" />
                    オーナー管理ダッシュボード
                  </div>
                </Link>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setShowApiModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300"
                >
                  <Server className="h-3 w-3" />
                  API設定
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  ログアウト
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Link
                href="/login"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 py-2.5 text-sm font-bold text-white shadow-lg shadow-purple-500/20 hover:brightness-110"
              >
                ログイン / 新規登録
              </Link>
              <button
                type="button"
                onClick={() => setShowApiModal(true)}
                className="flex w-full items-center justify-center gap-1 py-1 text-[11px] text-slate-500 hover:text-slate-300"
              >
                <Server className="h-3 w-3" />
                接続先API URLを変更
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* メインエリア */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* イベント開催バナー */}
        {featureFlags.event_banners !== false && events.length > 0 && (
          <div className="rainbow-border p-[1px]">
            <div className="flex flex-wrap items-center justify-center gap-2 bg-[#0d0f1a]/95 px-4 py-2 text-xs">
              <Megaphone className="h-4 w-4 text-amber-400" />
              <span className="font-bold text-white">{events[0].title}:</span>
              <span className="text-slate-200">{events[0].banner_text}</span>
              {eventEffects.unlock_all_public_models && (
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  全公開モデル開放中
                </span>
              )}
              {eventEffects.credit_multiplier < 1 && (
                <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  消費 {Math.round(eventEffects.credit_multiplier * 100)}%
                </span>
              )}
            </div>
          </div>
        )}

        {/* 上部ヘッダー（モデル選択 & 思考レベル表示） */}
        <header className="relative z-20 flex items-center justify-between border-b border-white/10 bg-[#090b12]/90 px-3 py-2.5 backdrop-blur-md sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Astralia 1 モデル選択ドロップダウン */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelPickerOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-left transition hover:border-fuchsia-400/50 hover:bg-white/10"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white">
                      {currentModel ? currentModel.display_name : "モデル読込中..."}
                    </span>
                    {currentModel && (
                      <span
                        className={`rounded border px-1.5 py-0.2 text-[10px] font-bold ${
                          PLAN_BADGE_STYLE[currentModel.required_plan_tier] ||
                          PLAN_BADGE_STYLE[1]
                        }`}
                      >
                        {currentModel.required_plan_name}
                      </span>
                    )}
                    {currentModel && currentModel.status !== "PUBLIC" && (
                      <span className="rounded bg-fuchsia-500/25 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-300">
                        {currentModel.status}
                      </span>
                    )}
                  </div>
                  <p className="hidden text-[11px] text-slate-400 sm:block">
                    {currentModel?.description || "Astralia 1 シリーズ"}
                  </p>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {modelPickerOpen && (
                <div className="hud-panel absolute left-0 mt-2 w-[330px] max-w-[92vw] rounded-2xl p-3 shadow-2xl sm:w-[400px]">
                  <div className="mb-3 grid grid-cols-2 rounded-xl bg-black/50 p-1 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setModelTab("general")}
                      className={`rounded-lg py-2 transition ${
                        modelTab === "general"
                          ? "bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      汎用型 ({generalModels.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setModelTab("specialized")}
                      className={`rounded-lg py-2 transition ${
                        modelTab === "specialized"
                          ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white"
                          : "text-slate-400 hover:text-white"
                      }`}
                    >
                      特化型 ({specializedModels.length})
                    </button>
                  </div>

                  <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                    {(modelTab === "general" ? generalModels : specializedModels).map(
                      (m) => {
                        const isSelected = m.model_key === selectedModelKey;
                        return (
                          <button
                            key={m.model_key}
                            type="button"
                            onClick={() => {
                              setSelectedModelKey(m.model_key);
                              setModelPickerOpen(false);
                            }}
                            className={`flex w-full items-start justify-between rounded-xl border p-2.5 text-left transition ${
                              isSelected
                                ? "border-fuchsia-400/60 bg-fuchsia-500/15"
                                : "border-white/5 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.06]"
                            }`}
                          >
                            <div className="min-w-0 pr-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-bold text-white">
                                  {m.display_name}
                                </span>
                                <span
                                  className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                                    PLAN_BADGE_STYLE[m.required_plan_tier] ||
                                    PLAN_BADGE_STYLE[1]
                                  }`}
                                >
                                  {m.required_plan_name}
                                </span>
                                {m.status !== "PUBLIC" && (
                                  <span className="rounded bg-fuchsia-500/30 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-200">
                                    {m.status}
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] text-slate-400">
                                {m.description}
                              </p>
                              {!m.can_use && m.locked_reason && (
                                <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-300">
                                  <Lock className="h-3 w-3" />
                                  {m.locked_reason}
                                </p>
                              )}
                            </div>
                            <div className="shrink-0 text-right">
                              <span className="text-[11px] font-semibold text-cyan-300">
                                {m.base_credit_cost} cr
                              </span>
                            </div>
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 思考レベルトグルボタン */}
          {featureFlags.thinking_slider_11 !== false && (
            <button
              type="button"
              onClick={() => setThinkingPanelOpen((v) => !v)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                isOverdrive
                  ? "rainbow-border text-white"
                  : "border-white/10 bg-white/5 text-slate-200 hover:bg-white/10"
              }`}
            >
              <Brain className="h-4 w-4" />
              <span className="hidden sm:inline">{currentThinkingSpec.label}</span>
              <span className="sm:hidden">Lv.{thinkingLevel === 10 ? "∞" : thinkingLevel}</span>
              <Sliders className="h-3.5 w-3.5 opacity-75" />
            </button>
          )}
        </header>

        {/* 11段階思考スライダーパネル */}
        {thinkingPanelOpen && featureFlags.thinking_slider_11 !== false && (
          <div className="border-b border-white/10 bg-[#0c0f1a] px-4 py-3.5">
            <div className="mx-auto max-w-3xl">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-extrabold ${
                      isOverdrive ? "rainbow-text" : "text-white"
                    }`}
                  >
                    {currentThinkingSpec.label}
                  </span>
                  <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-slate-300">
                    倍率 ×{currentThinkingSpec.credit_multiplier}
                  </span>
                  <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold text-cyan-300">
                    予想消費: {user?.is_unlimited_credits ? "0 (無限)" : `${estimatedCost} cr`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setThinkingPanelOpen(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  閉じる
                </button>
              </div>

              <input
                type="range"
                min={0}
                max={maxSliderLevel}
                step={1}
                value={Math.min(thinkingLevel, maxSliderLevel)}
                onChange={(e) => setThinkingLevel(Number(e.target.value))}
                className="thinking-slider w-full"
                style={{
                  background: isOverdrive
                    ? "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)"
                    : `linear-gradient(90deg, ${currentThinkingSpec.ui_color} ${
                        (thinkingLevel / maxSliderLevel) * 100
                      }%, #1f2335 ${(thinkingLevel / maxSliderLevel) * 100}%)`,
                }}
              />

              <div className="mt-1.5 flex justify-between text-[10px] text-slate-500">
                <span>Lv.0 Instant</span>
                <span>Lv.3 Standard</span>
                <span>Lv.6 Critical</span>
                <span>Lv.9 Ultra</span>
                {user?.role === "OWNER" && (
                  <span className="rainbow-text font-bold">Lv.∞ Overdrive</span>
                )}
              </div>

              <p className="mt-2 text-xs text-slate-400">
                {currentThinkingSpec.description}
              </p>
            </div>
          </div>
        )}

        {/* エラー・通知バー */}
        {(connectionError || statusBanner) && (
          <div className="border-b border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>{connectionError || statusBanner}</span>
              </div>
              {connectionError && (
                <button
                  type="button"
                  onClick={() => setShowApiModal(true)}
                  className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 font-semibold text-white hover:bg-white/20"
                >
                  API設定
                </button>
              )}
            </div>
          </div>
        )}

        {/* チャット本体 ＋ Artifactsプレビュー */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 py-6">
            {messages.length === 0 ? (
              <div className="mx-auto my-auto max-w-2xl text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-fuchsia-500 via-purple-600 to-cyan-500 shadow-2xl shadow-purple-500/30">
                  <Sparkles className="h-8 w-8 text-white" />
                </div>
                <h1 className="rainbow-text text-3xl font-extrabold tracking-tight sm:text-4xl">
                  astralia 1
                </h1>
                <p className="mt-2 text-sm text-slate-400">
                  完全自作Transformerモデルと11段階思考エンジン。何を始めますか？
                </p>

                <div className="mt-7 grid gap-2.5 text-left sm:grid-cols-2">
                  {[
                    "あなたは誰？astraliaの特徴を教えて",
                    "12 × 5 の計算手順を考えて答えて",
                    "集中して勉強するコツを3つにまとめて",
                    "宇宙の成り立ちについてわかりやすく解説して",
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setInputText(sample)}
                      className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-slate-300 transition hover:border-fuchsia-400/40 hover:bg-white/[0.07]"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto w-full max-w-3xl space-y-6 pb-8">
                {messages.map((msg) => {
                  const key = String(msg.id);
                  const thinkOpen = Boolean(expandedThinkIds[key]);
                  const htmlArtifact =
                    msg.role === "assistant" && featureFlags.artifacts_preview
                      ? extractHtmlBlock(msg.content)
                      : null;

                  return (
                    <div
                      key={key}
                      className={`flex ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[92%] sm:max-w-[85%] ${
                          msg.role === "user"
                            ? "rounded-2xl rounded-tr-sm border border-fuchsia-500/30 bg-fuchsia-600/20 px-4 py-3 text-sm text-white"
                            : "w-full space-y-2.5"
                        }`}
                      >
                        {msg.role === "assistant" && msg.thinking_content && (
                          <div className="overflow-hidden rounded-2xl border border-purple-500/25 bg-[#0e111d]">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedThinkIds((prev) => ({
                                  ...prev,
                                  [key]: !prev[key],
                                }))
                              }
                              className="flex w-full items-center justify-between px-3.5 py-2 text-xs font-semibold text-purple-300 hover:bg-white/5"
                            >
                              <span className="flex items-center gap-1.5">
                                <Brain className="h-3.5 w-3.5" />
                                思考プロセス（
                                {msg.meta?.thinking_label || `Lv.${msg.thinking_level}`}）
                              </span>
                              {thinkOpen ? (
                                <ChevronUp className="h-4 w-4" />
                              ) : (
                                <ChevronDown className="h-4 w-4" />
                              )}
                            </button>
                            {thinkOpen && (
                              <pre className="whitespace-pre-wrap border-t border-white/5 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-slate-400">
                                {msg.thinking_content}
                              </pre>
                            )}
                          </div>
                        )}

                        {msg.role === "assistant" ? (
                          <div className="rounded-2xl border border-white/10 bg-[#0d101b] px-4 py-3.5 text-sm leading-relaxed text-slate-100">
                            <div className="whitespace-pre-wrap break-words">
                              {msg.content ||
                                (isStreaming ? "astralia が応答を生成しています..." : "")}
                            </div>

                            {htmlArtifact && (
                              <button
                                type="button"
                                onClick={() => setArtifactHtml(htmlArtifact)}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
                              >
                                <Play className="h-3.5 w-3.5" />
                                Artifacts ライブプレビューを開く
                              </button>
                            )}

                            {msg.meta && (
                              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/5 pt-2 text-[10px] text-slate-500">
                                {msg.meta.weight_file && (
                                  <span>重み: {msg.meta.weight_file}</span>
                                )}
                                {msg.meta.total_params ? (
                                  <span>
                                    パラメータ: {msg.meta.total_params.toLocaleString()}
                                  </span>
                                ) : null}
                                {msg.meta.elapsed_ms ? (
                                  <span>
                                    時間: {(msg.meta.elapsed_ms / 1000).toFixed(2)}秒
                                  </span>
                                ) : null}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </main>

          {/* Artifacts ライブプレビュー右パネル (オーナー実験機能) */}
          {artifactHtml && (
            <div className="hidden w-[42%] flex-col border-l border-white/10 bg-[#0a0c14] md:flex">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-cyan-300">
                  <Code2 className="h-4 w-4" />
                  Artifacts ライブプレビュー
                </span>
                <button
                  type="button"
                  onClick={() => setArtifactHtml(null)}
                  className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <iframe
                title="Astralia Artifact Preview"
                sandbox="allow-scripts"
                srcDoc={artifactHtml}
                className="h-full w-full bg-white"
              />
            </div>
          )}
        </div>

        {/* 下部入力フォーム */}
        <footer className="border-t border-white/10 bg-[#080a11] px-3 py-3 sm:px-5">
          <div className="mx-auto max-w-3xl">
            {attachedFileText && (
              <div className="mb-2 flex items-center justify-between rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-200">
                <span className="truncate">添付中: {attachedFileText.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachedFileText(null)}
                  className="text-slate-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2 rounded-2xl border border-white/15 bg-[#0f1220] p-2 focus-within:border-fuchsia-400/60">
              {featureFlags.file_upload && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.csv,.md,.json,.py,.js,.html"
                    onChange={handleFileAttach}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="ファイルを添付"
                  >
                    <Paperclip className="h-5 w-5" />
                  </button>
                </>
              )}

              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  user
                    ? `${currentModel?.display_name || "astralia"} にメッセージを送る...`
                    : "まずは左下のボタンからログイン / 新規登録してください"
                }
                className="max-h-40 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-white outline-none placeholder:text-slate-500"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStop}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white hover:bg-rose-500"
                  title="生成を停止"
                >
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!inputText.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white transition hover:brightness-110 disabled:opacity-40"
                  title="送信"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-500">
              <span>
                モデル: {currentModel?.display_name || "-"} / 思考:{" "}
                {currentThinkingSpec.label}
              </span>
              <span>
                消費:{" "}
                {user?.is_unlimited_credits ? "0 cr (無限)" : `${estimatedCost} cr`}
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* 接続先API URL設定モーダル */}
      {showApiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="hud-panel w-full max-w-md rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white">バックエンドAPI接続先設定</h2>
            <p className="mt-1 text-xs text-slate-400">
              Hugging Face Spaces の公開URLを入力してください（末尾の / は不要）。
            </p>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://あなたの名前-astralia-backend.hf.space"
              className="mt-3 w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="rounded-xl px-3.5 py-2 text-xs text-slate-400 hover:text-white"
              >
                キャンセル
              </button>
              <button
                type="button"
                onClick={handleSaveApiModal}
                className="rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-black hover:bg-cyan-400"
              >
                保存して再接続
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
