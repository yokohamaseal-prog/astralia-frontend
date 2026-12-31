"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  Brain,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Crown,
  Gift,
  Lock,
  LogOut,
  Megaphone,
  PanelLeft,
  Paperclip,
  Play,
  Plus,
  Server,
  Settings,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_THINKING_LEVELS,
  checkBackendOnline,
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

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-white/10 px-1.5 py-0.5 font-mono text-[13px] text-[#f3f3f3]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function MessageContent({ content }: { content: string }) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 text-[15px] leading-7 text-[#ececec]">
      {segments.map((seg, i) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const inner = seg.slice(3, -3);
          const firstNl = inner.indexOf("\n");
          const lang = firstNl > -1 ? inner.slice(0, firstNl).trim() : "code";
          const codeBody = firstNl > -1 ? inner.slice(firstNl + 1) : inner;

          return (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0d]"
            >
              <div className="flex items-center justify-between bg-[#2a2a2a] px-3.5 py-1.5 text-xs text-[#b4b4b4]">
                <span>{lang || "code"}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(codeBody);
                    setCopiedIdx(i);
                    setTimeout(() => setCopiedIdx(null), 1500);
                  }}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  {copiedIdx === i ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>コピー済み</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>コードをコピー</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-6 text-[#e5e5e5]">
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        if (!seg) return null;
        return (
          <div key={i} className="whitespace-pre-wrap break-words">
            {renderInlineFormatting(seg)}
          </div>
        );
      })}
    </div>
  );
}

export default function HomePage() {
  const [backendOnline, setBackendOnline] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [generalModels, setGeneralModels] = useState<AIModelItem[]>([]);
  const [specializedModels, setSpecializedModels] = useState<AIModelItem[]>([]);
  const [thinkingLevels, setThinkingLevels] = useState<ThinkingLevel[]>(
    DEFAULT_THINKING_LEVELS
  );
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventEffects, setEventEffects] = useState<EventEffects>({
    unlock_all_public_models: false,
    unlock_beta_models: false,
    credit_multiplier: 1.0,
  });
  const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({
    thinking_slider_11: true,
    event_banners: true,
    file_upload: true,
    artifacts_preview: false,
  });

  const [chats, setChats] = useState<ChatSessionItem[]>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const [selectedModelKey, setSelectedModelKey] = useState("meteor");
  const [thinkingLevel, setThinkingLevel] = useState(3);
  const [inputText, setInputText] = useState("");
  const [attachedFileText, setAttachedFileText] = useState<{
    name: string;
    content: string;
  } | null>(null);

  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelTab, setModelTab] = useState<"general" | "specialized">("general");
  const [thinkingPopoverOpen, setThinkingPopoverOpen] = useState(false);
  const [expandedThinkIds, setExpandedThinkIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [artifactHtml, setArtifactHtml] = useState<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showApiModal, setShowApiModal] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3600);
  }, []);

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
      thinkingLevels[3] ||
      DEFAULT_THINKING_LEVELS[3],
    [thinkingLevels, thinkingLevel]
  );

  const estimatedCost = useMemo(() => {
    if (!currentModel) return 0;
    if (!user || user.role === "OWNER" || user.is_unlimited_credits) return 0;
    return Number(
      (
        currentModel.base_credit_cost *
        currentThinkingSpec.credit_multiplier *
        eventEffects.credit_multiplier
      ).toFixed(2)
    );
  }, [currentModel, currentThinkingSpec, eventEffects, user]);

  const loadInitialData = useCallback(async () => {
    setApiUrlInput(getApiBaseUrl());
    const online = await checkBackendOnline();
    setBackendOnline(online);

    const token = getAuthToken();
    if (token) {
      try {
        const meRes = await fetchMe();
        setUser(meRes.user);
      } catch {
        setAuthToken(null);
        setUser(null);
      }
    } else {
      setUser(null);
    }

    const [modelsRes, levelsRes, eventsRes, featuresRes, chatsRes] = await Promise.all([
      fetchModels(),
      fetchThinkingLevels(),
      fetchActiveEvents(),
      fetchFeatures(),
      fetchChats(),
    ]);

    setGeneralModels(modelsRes.general);
    setSpecializedModels(modelsRes.specialized);
    setEventEffects(modelsRes.event_effects);
    setThinkingLevels(levelsRes.levels);
    setEvents(eventsRes.events);
    setFeatureFlags(featuresRes.flags);
    setChats(chatsRes.chats);

    const combined = [...modelsRes.general, ...modelsRes.specialized];
    setSelectedModelKey((prev) => {
      if (combined.some((m) => m.model_key === prev)) return prev;
      const usable = combined.find((m) => m.can_use) || combined[0];
      return usable ? usable.model_key : "meteor";
    });
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // カクつかない自動スクロール（ストリーミング中は smooth を使わず即座に追従）
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 176)}px`;
  }, [inputText]);

  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el) return;
    isNearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
  }

  async function handleSelectChat(chatId: number) {
    try {
      const res = await fetchChatDetail(chatId);
      setActiveChatId(chatId);
      setMessages(res.messages);
      setSelectedModelKey(res.chat.model_key);
      setThinkingLevel(res.chat.thinking_level);
      setSidebarOpen(false);
      isNearBottomRef.current = true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "チャット読み込みエラー");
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
      showToast(err instanceof Error ? err.message : "削除に失敗しました");
    }
  }

  async function handleDailyBonus() {
    try {
      const res = await claimDailyBonus();
      setUser(res.user);
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "受け取りできませんでした");
    }
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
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

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1600);
    } catch {
      showToast("コピーできませんでした");
    }
  }

  async function handleSend(overrideText?: string) {
    const rawText = (overrideText ?? inputText).trim();
    if (!rawText || isStreaming) return;

    if (currentModel && !currentModel.can_use) {
      showToast(currentModel.locked_reason || "このモデルは利用できません。");
      return;
    }

    const fullPrompt = attachedFileText
      ? `${rawText}\n\n[添付ファイル: ${attachedFileText.name}]\n${attachedFileText.content}`
      : rawText;

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    isNearBottomRef.current = true;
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
        meta: { thinking_label: currentThinkingSpec.label },
      },
    ]);

    setInputText("");
    setAttachedFileText(null);
    setModelPickerOpen(false);
    setThinkingPopoverOpen(false);
    setIsStreaming(true);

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
          onError: (msg) => showToast(msg),
        },
        controller.signal
      );

      const chatRes = await fetchChats();
      setChats(chatRes.chats);
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") {
        showToast(err instanceof Error ? err.message : "送信中にエラーが発生しました。");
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
  const isEmpty = messages.length === 0;

  const composerElement = (
    <div className="relative mx-auto w-full max-w-3xl">
      {thinkingPopoverOpen && featureFlags.thinking_slider_11 !== false && (
        <div className="absolute bottom-full left-0 z-30 mb-2.5 w-full max-w-sm rounded-2xl border border-white/10 bg-[#2a2a2a] p-4 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-semibold ${
                  isOverdrive ? "rainbow-text font-bold" : "text-white"
                }`}
              >
                {currentThinkingSpec.label}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-[#b4b4b4]">
                ×{currentThinkingSpec.credit_multiplier}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setThinkingPopoverOpen(false)}
              className="rounded-lg p-1 text-[#9b9b9b] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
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
                : `linear-gradient(90deg, #ffffff ${
                    (thinkingLevel / maxSliderLevel) * 100
                  }%, #424242 ${(thinkingLevel / maxSliderLevel) * 100}%)`,
            }}
          />

          <div className="mt-1.5 flex justify-between text-[10px] text-[#8e8e8e]">
            <span>Lv.0</span>
            <span>Lv.3</span>
            <span>Lv.6</span>
            <span>Lv.9</span>
            {maxSliderLevel === 10 && <span className="rainbow-text font-bold">Lv.∞</span>}
          </div>
          <p className="mt-2 text-xs text-[#b4b4b4]">{currentThinkingSpec.description}</p>
        </div>
      )}

      {attachedFileText && (
        <div className="mb-2 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#2f2f2f] px-3 py-1.5 text-xs text-[#ececec]">
          <Paperclip className="h-3.5 w-3.5 text-[#b4b4b4]" />
          <span className="max-w-[200px] truncate">{attachedFileText.name}</span>
          <button
            type="button"
            onClick={() => setAttachedFileText(null)}
            className="text-[#9b9b9b] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="rounded-[28px] border border-white/10 bg-[#2f2f2f] px-3.5 pb-2.5 pt-3 shadow-[0_4px_24px_rgba(0,0,0,0.28)] transition focus-within:border-white/20">
        <textarea
          ref={textareaRef}
          rows={1}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="質問してみましょう"
          className="max-h-44 w-full resize-none bg-transparent px-1.5 text-[15px] leading-6 text-[#ececec] outline-none placeholder:text-[#9b9b9b]"
        />

        <div className="mt-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            {featureFlags.file_upload !== false && (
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
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#b4b4b4] transition hover:bg-white/10 hover:text-white"
                  title="ファイルを添付"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </>
            )}

            {featureFlags.thinking_slider_11 !== false && (
              <button
                type="button"
                onClick={() => setThinkingPopoverOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  thinkingPopoverOpen || thinkingLevel >= 4
                    ? "border-white/20 bg-white/10 text-white"
                    : "border-white/10 bg-transparent text-[#b4b4b4] hover:bg-white/5 hover:text-white"
                }`}
              >
                <Brain className="h-3.5 w-3.5" />
                <span className={isOverdrive ? "rainbow-text font-bold" : ""}>
                  思考 {thinkingLevel === 10 ? "Lv.∞" : `Lv.${thinkingLevel}`}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {user && !user.is_unlimited_credits && (
              <span className="text-[11px] text-[#8e8e8e]">{estimatedCost} cr</span>
            )}
            {isStreaming ? (
              <button
                type="button"
                onClick={handleStop}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition hover:bg-white/90"
                title="生成を停止"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={!inputText.trim()}
                className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                  inputText.trim()
                    ? "bg-white text-black hover:bg-white/90"
                    : "bg-[#676767] text-[#2f2f2f] cursor-not-allowed"
                }`}
                title="送信"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-[#212121] text-[#ececec]">
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/55 lg:hidden"
        />
      )}

      {/* 左サイドバー (ChatGPT #171717) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 transform-gpu flex-col bg-[#171717] transition-transform duration-200 will-change-transform lg:static ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${desktopSidebarOpen ? "lg:flex" : "lg:hidden"}`}
      >
        <div className="flex h-14 items-center justify-between px-3">
          <button
            type="button"
            onClick={() => {
              setSidebarOpen(false);
              setDesktopSidebarOpen(false);
            }}
            className="rounded-lg p-2 text-[#b4b4b4] hover:bg-white/10 hover:text-white"
            title="サイドバーを閉じる"
          >
            <PanelLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={handleNewChat}
            className="rounded-lg p-2 text-[#b4b4b4] hover:bg-white/10 hover:text-white"
            title="新しいチャット"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        <div className="px-2 pb-2">
          <button
            type="button"
            onClick={handleNewChat}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#ececec] transition hover:bg-[#212121]"
          >
            <Sparkles className="h-4 w-4 text-[#b4b4b4]" />
            <span>新しいチャット</span>
          </button>

          {user?.role === "OWNER" && (
            <Link
              href="/admin"
              className="mt-0.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#ececec] transition hover:bg-[#212121]"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              <span>アドミンパネル</span>
            </Link>
          )}
        </div>

        <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium text-[#8e8e8e]">
            チャット履歴
          </p>
          {chats.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#6e6e6e]">まだ履歴がありません</p>
          ) : (
            chats.map((chat) => (
              <div
                key={chat.id}
                onClick={() => handleSelectChat(chat.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  activeChatId === chat.id
                    ? "bg-[#2f2f2f] text-white"
                    : "text-[#d4d4d4] hover:bg-[#212121]"
                }`}
              >
                <span className="truncate pr-2">{chat.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleDeleteChat(chat.id, e)}
                  className="text-[#9b9b9b] opacity-70 hover:text-rose-400 hover:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
                  title="削除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-white/10 p-2.5 space-y-1">
          {user ? (
            <>
              <div className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-[#212121]">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2f2f2f] text-xs font-semibold text-white">
                  {user.username.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {user.role === "OWNER" && (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    )}
                    <span className="truncate text-sm font-medium text-white">
                      {user.username}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9b9b9b]">
                    {user.role === "OWNER" ? "OWNER · ∞" : `${user.plan_name} · ${user.credits ?? 0} cr`}
                  </p>
                </div>
              </div>

              {!user.is_unlimited_credits && (
                <button
                  type="button"
                  onClick={handleDailyBonus}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-emerald-300 hover:bg-[#212121]"
                >
                  <Gift className="h-3.5 w-3.5" />
                  デイリーボーナス受取
                </button>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#9b9b9b] hover:bg-[#212121] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                ログアウト
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="flex w-full items-center justify-center rounded-xl bg-white py-2.5 text-xs font-semibold text-black transition hover:bg-white/90"
            >
              新規登録 / ログイン
            </Link>
          )}
        </div>
      </aside>

      {/* メインエリア */}
      <div className="flex min-w-0 flex-1 flex-col">
        {featureFlags.event_banners !== false && events.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-[#1a1a1a] px-4 py-1.5 text-xs text-[#d4d4d4]">
            <Megaphone className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-white">{events[0].title}:</span>
            <span>{events[0].banner_text}</span>
          </div>
        )}

        <header className="relative z-20 flex h-14 shrink-0 items-center justify-between px-3 sm:px-4">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.innerWidth >= 1024) {
                  setDesktopSidebarOpen(true);
                } else {
                  setSidebarOpen(true);
                }
              }}
              className={`rounded-lg p-2 text-[#b4b4b4] hover:bg-white/10 hover:text-white ${
                desktopSidebarOpen ? "lg:hidden" : ""
              }`}
              title="サイドバーを開く"
            >
              <PanelLeft className="h-5 w-5" />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setModelPickerOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[17px] font-semibold text-[#ececec] transition hover:bg-[#2f2f2f]"
              >
                <span className="truncate max-w-[180px] sm:max-w-none">
                  {currentModel?.display_name || "Astralia 1"}
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-[#9b9b9b]" />
              </button>

              {modelPickerOpen && (
                <>
                  <div
                    onClick={() => setModelPickerOpen(false)}
                    className="fixed inset-0 z-10"
                  />
                  <div className="absolute left-0 z-20 mt-1.5 w-[320px] max-w-[90vw] rounded-2xl border border-white/10 bg-[#2a2a2a] p-2 shadow-2xl sm:w-[360px]">
                    <div className="mb-2 grid grid-cols-2 rounded-xl bg-[#1f1f1f] p-1 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setModelTab("general")}
                        className={`rounded-lg py-1.5 transition ${
                          modelTab === "general"
                            ? "bg-[#383838] text-white"
                            : "text-[#9b9b9b] hover:text-white"
                        }`}
                      >
                        汎用型 ({generalModels.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setModelTab("specialized")}
                        className={`rounded-lg py-1.5 transition ${
                          modelTab === "specialized"
                            ? "bg-[#383838] text-white"
                            : "text-[#9b9b9b] hover:text-white"
                        }`}
                      >
                        特化型 ({specializedModels.length})
                      </button>
                    </div>

                    <div className="max-h-72 space-y-0.5 overflow-y-auto pr-1">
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
                              className={`flex w-full items-start justify-between rounded-xl px-3 py-2.5 text-left transition ${
                                isSelected ? "bg-white/10" : "hover:bg-white/5"
                              }`}
                            >
                              <div className="min-w-0 pr-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-medium text-white">
                                    {m.display_name}
                                  </span>
                                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-[#b4b4b4]">
                                    {m.required_plan_name}
                                  </span>
                                  {m.status !== "PUBLIC" && (
                                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                                      {m.status}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-xs text-[#9b9b9b]">
                                  {m.description}
                                </p>
                                {!m.can_use && m.locked_reason && (
                                  <p className="mt-1 flex items-center gap-1 text-[10px] text-amber-300">
                                    <Lock className="h-3 w-3" />
                                    {m.locked_reason}
                                  </p>
                                )}
                              </div>
                              <div className="mt-0.5 shrink-0">
                                {isSelected && <Check className="h-4 w-4 text-white" />}
                              </div>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user?.role === "OWNER" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#2a2a2a] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[#353535]"
              >
                <Settings className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">管理パネル</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setShowApiModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#2a2a2a] px-3 py-1.5 text-xs text-[#d4d4d4] transition hover:bg-[#353535]"
              title="バックエンドAPI接続設定"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span>{backendOnline ? "API接続" : "ローカル"}</span>
            </button>
          </div>
        </header>

        {toastMessage && (
          <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2">
            <div className="rounded-full border border-white/15 bg-[#2f2f2f] px-4 py-2 text-xs text-white shadow-xl">
              {toastMessage}
            </div>
          </div>
        )}

        <div className="flex min-h-0 flex-1 overflow-hidden">
          {isEmpty ? (
            <main className="flex flex-1 flex-col items-center justify-center px-4 pb-12">
              <div className="w-full max-w-3xl">
                <h1 className="mb-7 text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  お手伝いできることはありますか？
                </h1>

                {composerElement}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {[
                    "あなたは誰？",
                    "12 × 5 は？",
                    "集中して勉強するコツ",
                    "HTMLのサンプルコードを作って",
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => handleSend(sample)}
                      className="rounded-full border border-white/10 bg-transparent px-3.5 py-1.5 text-xs text-[#b4b4b4] transition hover:bg-[#2f2f2f] hover:text-white"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </main>
          ) : (
            <div className="flex min-w-0 flex-1 flex-col">
              <main
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 py-4"
              >
                <div className="mx-auto w-full max-w-3xl space-y-6 pb-6">
                  {messages.map((msg) => {
                    const key = String(msg.id);
                    const thinkOpen = Boolean(expandedThinkIds[key]);
                    const htmlArtifact =
                      msg.role === "assistant" && featureFlags.artifacts_preview
                        ? extractHtmlBlock(msg.content)
                        : null;

                    if (msg.role === "user") {
                      return (
                        <div key={key} className="flex justify-end">
                          <div className="max-w-[82%] rounded-3xl bg-[#2f2f2f] px-5 py-3 text-[15px] leading-7 text-[#ececec] whitespace-pre-wrap break-words">
                            {msg.content}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={key} className="flex items-start gap-3.5">
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#2a2a2a]">
                          <Sparkles className="h-3.5 w-3.5 text-white" />
                        </div>

                        <div className="min-w-0 flex-1 space-y-2">
                          {msg.thinking_content && (
                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedThinkIds((prev) => ({
                                    ...prev,
                                    [key]: !prev[key],
                                  }))
                                }
                                className="inline-flex items-center gap-1 rounded-lg py-1 text-xs font-medium text-[#9b9b9b] transition hover:text-[#ececec]"
                              >
                                <span>
                                  思考プロセス（{msg.meta?.thinking_label || `Lv.${msg.thinking_level}`}
                                  {msg.meta?.elapsed_ms
                                    ? ` · ${(msg.meta.elapsed_ms / 1000).toFixed(1)}秒`
                                    : ""}
                                  ）
                                </span>
                                {thinkOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                              </button>

                              {thinkOpen && (
                                <div className="mt-1 border-l-2 border-white/15 pl-3.5 text-xs leading-6 text-[#9b9b9b] whitespace-pre-wrap">
                                  {msg.thinking_content}
                                </div>
                              )}
                            </div>
                          )}

                          {msg.content ? (
                            <MessageContent content={msg.content} />
                          ) : isStreaming ? (
                            <span className="inline-block h-4 w-2 animate-pulse rounded-sm bg-white/70 align-middle" />
                          ) : null}

                          {htmlArtifact && (
                            <button
                              type="button"
                              onClick={() => setArtifactHtml(htmlArtifact)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#2a2a2a] px-3 py-1.5 text-xs text-white hover:bg-[#353535]"
                            >
                              <Play className="h-3.5 w-3.5" />
                              プレビューを開く
                            </button>
                          )}

                          {msg.content && (
                            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px] text-[#8e8e8e]">
                              <button
                                type="button"
                                onClick={() => handleCopy(key, msg.content)}
                                className="inline-flex items-center gap-1 rounded p-1 hover:bg-white/10 hover:text-white"
                                title="コピー"
                              >
                                {copiedId === key ? (
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              {msg.meta?.weight_file && <span>{msg.meta.weight_file}</span>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </main>

              <footer className="shrink-0 px-4 pb-3 pt-1">
                {composerElement}
                <p className="mt-2 text-center text-[11px] text-[#8e8e8e]">
                  astralia の回答は必ずしも正しいとは限りません。重要な情報は確認してください。
                </p>
              </footer>
            </div>
          )}

          {artifactHtml && (
            <div className="hidden w-[42%] flex-col border-l border-white/10 bg-[#171717] md:flex">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-medium">
                <span className="flex items-center gap-1.5 text-white">
                  <Code2 className="h-4 w-4" />
                  プレビュー
                </span>
                <button
                  type="button"
                  onClick={() => setArtifactHtml(null)}
                  className="rounded p-1 text-[#9b9b9b] hover:bg-white/10 hover:text-white"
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
      </div>

      {showApiModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Server className="h-4 w-4" />
                バックエンドAPI接続設定
              </h2>
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="rounded-lg p-1 text-[#9b9b9b] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#b4b4b4]">
              Hugging Face Spaces のURLを入力すると本番サーバーに接続します。空欄のまま保存するとローカルDBモードで動作します。
            </p>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://あなたの名前-astralia-api.hf.space"
              className="mt-3 w-full rounded-xl border border-white/15 bg-[#1c1c1c] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/40"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setApiUrlInput("");
                  setCustomApiBaseUrl("");
                  setShowApiModal(false);
                  loadInitialData();
                }}
                className="rounded-xl px-3 py-2 text-xs text-[#b4b4b4] hover:text-white"
              >
                ローカルに戻す
              </button>
              <button
                type="button"
                onClick={handleSaveApiModal}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-white/90"
              >
                保存して接続
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
