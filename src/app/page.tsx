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
  Coins,
  Copy,
  Crown,
  Gift,
  Lock,
  LogOut,
  Megaphone,
  PanelLeft,
  Play,
  Plus,
  Settings,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  X,
  Zap,
} from "lucide-react";
import {
  DEFAULT_THINKING_LEVELS,
  claimDailyBonus,
  deleteChat,
  fetchActiveEvents,
  fetchChatDetail,
  fetchChats,
  fetchFeatures,
  fetchMe,
  fetchModels,
  fetchThinkingLevels,
  getCreditState,
  getModelProfile,
  refillLocalCredits,
  setAuthToken,
  streamChat,
  toggleOwnerCreditSimulation,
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

function PowerBars({ rating, color }: { rating: number; color: string }) {
  return (
    <div className="inline-flex items-center gap-0.5" title={`性能ランク Lv.${rating}/5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className="h-2 w-1.5 rounded-[2px]"
          style={{
            backgroundColor: n <= rating ? color : "rgba(255,255,255,0.12)",
          }}
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [ownerSimulateCredits, setOwnerSimulateCredits] = useState(false);
  const [ownerTestCredits, setOwnerTestCredits] = useState(100);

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
    artifacts_preview: true,
  });

  const [chats, setChats] = useState<ChatSessionItem[]>([]);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  const [selectedModelKey, setSelectedModelKey] = useState("meteor");
  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [thinkingLevel, setThinkingLevel] = useState(3);
  const [inputText, setInputText] = useState("");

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
  const [showCreditModal, setShowCreditModal] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((cur) => (cur === msg ? null : cur)), 3800);
  }, []);

  const allModels = useMemo(
    () => [...generalModels, ...specializedModels],
    [generalModels, specializedModels]
  );

  const currentModel = useMemo(
    () => allModels.find((m) => m.model_key === selectedModelKey) || allModels[0] || null,
    [allModels, selectedModelKey]
  );

  const currentProfile = useMemo(
    () => getModelProfile(currentModel?.model_key || selectedModelKey),
    [currentModel, selectedModelKey]
  );

  const currentThinkingSpec = useMemo(
    () =>
      thinkingLevels.find((t) => t.level === thinkingLevel) ||
      thinkingLevels[3] ||
      DEFAULT_THINKING_LEVELS[3],
    [thinkingLevels, thinkingLevel]
  );

  const isUnlimitedMode = useMemo(() => {
    if (!user) return false;
    if (user.role === "OWNER") return !ownerSimulateCredits;
    return Boolean(user.is_unlimited_credits);
  }, [user, ownerSimulateCredits]);

  const currentBalance = useMemo(() => {
    if (!user || isUnlimitedMode) return null;
    if (user.role === "OWNER" && ownerSimulateCredits) return ownerTestCredits;
    return user.credits ?? 0;
  }, [isUnlimitedMode, user, ownerSimulateCredits, ownerTestCredits]);

  const rawEstimatedCost = useMemo(() => {
    if (!currentModel) return 0;
    return Number(
      (
        currentModel.base_credit_cost *
        currentThinkingSpec.credit_multiplier *
        eventEffects.credit_multiplier
      ).toFixed(2)
    );
  }, [currentModel, currentThinkingSpec, eventEffects]);

  const effectiveCost = isUnlimitedMode ? 0 : rawEstimatedCost;
  const isInsufficientCredits =
    !isUnlimitedMode && currentBalance !== null && currentBalance < effectiveCost;

  const syncCreditState = useCallback(() => {
    const cs = getCreditState();
    setOwnerSimulateCredits(cs.ownerSimulateCredits);
    setOwnerTestCredits(cs.ownerTestCredits);
  }, []);

  const loadInitialData = useCallback(async () => {
    syncCreditState();
    try {
      const meRes = await fetchMe();
      setUser(meRes.user);
    } catch (err) {
      if (err instanceof Error && (err.message === "UNAUTHORIZED" || err.message.includes("401"))) {
        setAuthToken(null);
      }
      setUser(null);
      window.location.replace("/login");
      return;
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
    setAuthChecked(true);
  }, [syncCreditState]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (activeToolId && !currentProfile.tools.some((t) => t.id === activeToolId)) {
      setActiveToolId(null);
    }
  }, [currentProfile, activeToolId]);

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

  function handleToggleOwnerSim(nextVal: boolean) {
    const updated = toggleOwnerCreditSimulation(nextVal);
    setOwnerSimulateCredits(updated.ownerSimulateCredits);
    setOwnerTestCredits(updated.ownerTestCredits);
    showToast(
      nextVal
        ? "クレジット消費テストモードをONにしました。"
        : "オーナー無限クレジットモードに戻しました。"
    );
  }

  function handleRefillTestCredits() {
    const res = refillLocalCredits(50);
    setOwnerTestCredits(res.ownerTestCredits);
    if (user && res.userCredits !== null) {
      setUser({ ...user, credits: res.userCredits });
    }
    showToast("+50 クレジットをチャージしました！");
  }

  function handleLogout() {
    setAuthToken(null);
    window.location.replace("/login");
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
    if (!rawText || isStreaming || !user) return;

    if (currentModel && !currentModel.can_use) {
      showToast(currentModel.locked_reason || "このモデルは利用できません。");
      return;
    }

    if (isInsufficientCredits) {
      showToast(
        `クレジット不足です（必要: ${effectiveCost} cr / 残高: ${currentBalance} cr）。`
      );
      setShowCreditModal(true);
      return;
    }

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    isNearBottomRef.current = true;
    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: "user",
        content: rawText,
        thinking_content: "",
        model_key: selectedModelKey,
        thinking_level: thinkingLevel,
        credits_used: effectiveCost,
        created_at: new Date().toISOString(),
      },
      {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        thinking_content: "",
        model_key: selectedModelKey,
        thinking_level: thinkingLevel,
        credits_used: effectiveCost,
        created_at: new Date().toISOString(),
        meta: { thinking_label: currentThinkingSpec.label },
      },
    ]);

    setInputText("");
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
          message: rawText,
          tool_id: activeToolId,
        },
        {
          onSession: (data) => {
            setActiveChatId(data.chat_id);
            syncCreditState();
            if (!data.is_unlimited_credits && user.role !== "OWNER") {
              setUser((prev) =>
                prev
                  ? {
                      ...prev,
                      credits: data.remaining_credits,
                      is_unlimited_credits: data.is_unlimited_credits,
                    }
                  : prev
              );
            }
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

  if (!authChecked || !user) {
    return (
      <div className="flex h-[100dvh] items-center justify-center bg-[#212121] text-xs text-[#9b9b9b]">
        認証情報を確認しています...
      </div>
    );
  }

  const maxSliderLevel = user.role === "OWNER" ? 10 : 9;
  const isOverdrive = thinkingLevel === 10;
  const isEmpty = messages.length === 0;
  const levelColor = isOverdrive ? "#c084fc" : currentThinkingSpec.ui_color;

  const composerElement = (
    <div className="relative mx-auto w-full max-w-3xl">
      {thinkingPopoverOpen && featureFlags.thinking_slider_11 !== false && (
        <div
          className="absolute bottom-full left-0 z-30 mb-3 w-full max-w-lg rounded-2xl border bg-[#242424] p-4 shadow-2xl"
          style={{
            borderColor: isOverdrive
              ? "rgba(192, 132, 252, 0.55)"
              : `${levelColor}55`,
            boxShadow: isOverdrive
              ? "0 0 28px rgba(168, 85, 247, 0.25)"
              : `0 8px 28px ${levelColor}22`,
          }}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg"
                style={{
                  background: isOverdrive
                    ? "linear-gradient(135deg, #ff0080, #7928ca, #00dfd8)"
                    : `${levelColor}25`,
                  color: isOverdrive ? "#ffffff" : levelColor,
                }}
              >
                <Brain className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-bold ${
                      isOverdrive ? "rainbow-text" : "text-white"
                    }`}
                  >
                    {currentThinkingSpec.label}
                  </span>
                  <span
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: isOverdrive
                        ? "rgba(192,132,252,0.2)"
                        : `${levelColor}25`,
                      color: isOverdrive ? "#e879f9" : levelColor,
                    }}
                  >
                    倍率 ×{currentThinkingSpec.credit_multiplier}
                  </span>
                </div>
                <p className="text-[11px] text-[#9b9b9b]">
                  思考枠 {currentThinkingSpec.target_think_tokens}tok · 比較 {currentThinkingSpec.num_candidates}経路 · 自己検証 {currentThinkingSpec.self_critique ? "ON" : "OFF"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setThinkingPopoverOpen(false)}
              className="rounded-lg p-1.5 text-[#9b9b9b] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-2.5 grid grid-cols-11 gap-1">
            {thinkingLevels.map((lv) => {
              const locked = lv.level === 10 && user.role !== "OWNER";
              const active = lv.level <= thinkingLevel;
              const isCurrent = lv.level === thinkingLevel;
              const segBg =
                lv.level === 10
                  ? "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)"
                  : lv.ui_color;
              return (
                <button
                  key={lv.level}
                  type="button"
                  disabled={locked}
                  onClick={() => setThinkingLevel(lv.level)}
                  className={`flex flex-col items-center gap-1 rounded-lg py-1 transition ${
                    locked ? "cursor-not-allowed opacity-30" : "hover:bg-white/10"
                  }`}
                  title={locked ? "OWNER専用" : lv.label}
                >
                  <span
                    className="h-2.5 w-full rounded-full transition-all"
                    style={{
                      background: active ? segBg : "rgba(255,255,255,0.12)",
                      boxShadow: isCurrent
                        ? `0 0 10px ${lv.level === 10 ? "#c084fc" : lv.ui_color}`
                        : "none",
                      transform: isCurrent ? "scaleY(1.25)" : "none",
                    }}
                  />
                  <span
                    className={`text-[10px] font-semibold ${
                      isCurrent
                        ? lv.level === 10
                          ? "rainbow-text"
                          : "text-white"
                        : "text-[#8e8e8e]"
                    }`}
                  >
                    {lv.level === 10 ? "∞" : lv.level}
                  </span>
                </button>
              );
            })}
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
                : `linear-gradient(90deg, #38bdf8 0%, ${levelColor} ${
                    (thinkingLevel / maxSliderLevel) * 100
                  }%, #3a3a3a ${(thinkingLevel / maxSliderLevel) * 100}%)`,
            }}
          />

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#1a1a1a] px-3 py-2 text-xs">
            <span className="text-[#b4b4b4]">{currentThinkingSpec.description}</span>
            <span className="shrink-0 font-semibold text-amber-300">
              {currentModel?.base_credit_cost ?? 1} × {currentThinkingSpec.credit_multiplier} ={" "}
              {isUnlimitedMode ? "0 cr (無限)" : `${effectiveCost} cr`}
            </span>
          </div>
        </div>
      )}

      {currentProfile.tools.length > 0 && (
        <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="inline-flex shrink-0 items-center gap-1 px-1 text-[11px] text-[#8e8e8e]">
            <Wand2 className="h-3 w-3" />
            <span>{currentModel?.display_name} 機能:</span>
          </span>
          {currentProfile.tools.map((tool) => {
            const active = activeToolId === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveToolId(active ? null : tool.id)}
                className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? "border-white/40 bg-white text-black"
                    : "border-white/10 bg-[#262626] text-[#d4d4d4] hover:border-white/25 hover:text-white"
                }`}
                title={tool.hint}
              >
                {tool.label}
              </button>
            );
          })}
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
          placeholder={
            activeToolId
              ? `【${currentProfile.tools.find((t) => t.id === activeToolId)?.label}】テーマを入力...`
              : `${currentModel?.display_name || "astralia"} に質問してみましょう`
          }
          className="max-h-44 w-full resize-none bg-transparent px-1.5 text-[15px] leading-6 text-[#ececec] outline-none placeholder:text-[#9b9b9b]"
        />

        <div className="mt-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {featureFlags.thinking_slider_11 !== false && (
              <button
                type="button"
                onClick={() => setThinkingPopoverOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition"
                style={{
                  borderColor: isOverdrive
                    ? "rgba(232,121,249,0.75)"
                    : thinkingLevel > 0
                    ? `${levelColor}88`
                    : "rgba(255,255,255,0.12)",
                  background: isOverdrive
                    ? "linear-gradient(90deg, rgba(255,0,128,0.2), rgba(121,40,202,0.25), rgba(0,223,216,0.2))"
                    : thinkingLevel > 0
                    ? `${levelColor}20`
                    : "transparent",
                  color: isOverdrive
                    ? "#ffffff"
                    : thinkingLevel > 0
                    ? levelColor
                    : "#b4b4b4",
                }}
              >
                <Brain className="h-3.5 w-3.5" />
                <span className={isOverdrive ? "rainbow-text font-bold" : ""}>
                  思考 {thinkingLevel === 10 ? "Lv.∞" : `Lv.${thinkingLevel}`}
                </span>
                <span className="hidden text-[10px] opacity-80 sm:inline">
                  (×{currentThinkingSpec.credit_multiplier})
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCreditModal(true)}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                isInsufficientCredits
                  ? "bg-rose-500/20 text-rose-300"
                  : isUnlimitedMode
                  ? "bg-white/5 text-[#9b9b9b] hover:bg-white/10"
                  : "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
              }`}
              title="今回の消費クレジット"
            >
              <Zap className="h-3 w-3" />
              <span>
                {isUnlimitedMode
                  ? `0 cr (通常 ${rawEstimatedCost} cr)`
                  : `-${effectiveCost} cr`}
              </span>
            </button>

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
                    : "cursor-not-allowed bg-[#676767] text-[#2f2f2f]"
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

          {user.role === "OWNER" && (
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

        <div className="space-y-1 border-t border-white/10 p-2.5">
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
                {isUnlimitedMode
                  ? "OWNER · ∞ 無限"
                  : `${user.plan_name} · ${currentBalance ?? 0} cr`}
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
              デイリーボーナス受取 (+30 cr)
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
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {featureFlags.event_banners !== false && events.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-[#1a1a1a] px-4 py-1.5 text-xs text-[#d4d4d4]">
            <Megaphone className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-white">{events[0].title}:</span>
            <span>{events[0].banner_text}</span>
          </div>
        )}

        <header className="relative z-20 flex h-14 shrink-0 items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-1">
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
                className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-[#2f2f2f]"
              >
                <span className="max-w-[140px] truncate text-[16px] font-semibold text-[#ececec] sm:max-w-none">
                  {currentModel?.display_name || "Astralia 1"}
                </span>
                <PowerBars
                  rating={currentProfile.powerRating}
                  color={currentProfile.accentColor}
                />
                <ChevronDown className="h-4 w-4 shrink-0 text-[#9b9b9b]" />
              </button>

              {modelPickerOpen && (
                <>
                  <div
                    onClick={() => setModelPickerOpen(false)}
                    className="fixed inset-0 z-10"
                  />
                  <div className="absolute left-0 z-20 mt-1.5 w-[350px] max-w-[92vw] rounded-2xl border border-white/10 bg-[#262626] p-2.5 shadow-2xl sm:w-[410px]">
                    <div className="mb-2 grid grid-cols-2 rounded-xl bg-[#1a1a1a] p-1 text-xs font-medium">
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

                    <div className="max-h-[62vh] space-y-1 overflow-y-auto pr-1">
                      {(modelTab === "general" ? generalModels : specializedModels).map(
                        (m) => {
                          const isSelected = m.model_key === selectedModelKey;
                          const prof = getModelProfile(m.model_key);
                          return (
                            <button
                              key={m.model_key}
                              type="button"
                              onClick={() => {
                                setSelectedModelKey(m.model_key);
                                setModelPickerOpen(false);
                              }}
                              className={`flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition ${
                                isSelected
                                  ? "border-white/20 bg-white/10"
                                  : "border-transparent hover:bg-white/5"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-semibold text-white">
                                    {m.display_name}
                                  </span>
                                  <PowerBars
                                    rating={prof.powerRating}
                                    color={prof.accentColor}
                                  />
                                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-[#d4d4d4]">
                                    {m.required_plan_name}
                                  </span>
                                  {m.status !== "PUBLIC" && (
                                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                                      {m.status}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-[#b4b4b4]">
                                  {m.description}
                                </p>
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {prof.capabilities.map((cap) => (
                                    <span
                                      key={cap}
                                      className="rounded-md bg-[#1a1a1a] px-1.5 py-0.5 text-[10px] text-[#a3a3a3]"
                                    >
                                      {cap}
                                    </span>
                                  ))}
                                </div>
                                {!m.can_use && m.locked_reason && (
                                  <p className="mt-1.5 flex items-center gap-1 text-[10px] text-amber-300">
                                    <Lock className="h-3 w-3" />
                                    {m.locked_reason}
                                  </p>
                                )}
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                                  {m.base_credit_cost} cr
                                </span>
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

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowCreditModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/20"
              title="クレジット残高・消費設定"
            >
              <Coins className="h-3.5 w-3.5" />
              <span>{isUnlimitedMode ? "∞ 無限" : `${currentBalance ?? 0} cr`}</span>
            </button>

            {user.role === "OWNER" && (
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#2a2a2a] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#353535]"
              >
                <Settings className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">管理パネル</span>
              </Link>
            )}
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
            <main className="flex flex-1 flex-col items-center justify-center px-4 pb-10">
              <div className="w-full max-w-3xl">
                <div className="mb-3 flex items-center justify-center gap-2 text-xs text-[#9b9b9b]">
                  <span
                    className="rounded-full px-2.5 py-0.5 font-semibold"
                    style={{
                      backgroundColor: `${currentProfile.accentColor}22`,
                      color: currentProfile.accentColor,
                    }}
                  >
                    {currentModel?.display_name || "Meteor"} · {currentProfile.tierLabel}
                  </span>
                  <span>基本 {currentModel?.base_credit_cost ?? 1} cr</span>
                </div>

                <h1 className="mb-6 text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  お手伝いできることはありますか？
                </h1>

                {composerElement}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {currentProfile.samplePrompts.map((sample) => (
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
                              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#2a2a2a] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#353535]"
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
            <div className="fixed inset-0 z-50 flex flex-col bg-[#171717] md:static md:w-[44%] md:border-l md:border-white/10">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs font-medium">
                <span className="flex items-center gap-1.5 text-white">
                  <Code2 className="h-4 w-4" />
                  ライブプレビュー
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
                className="h-full w-full bg-[#07090f]"
              />
            </div>
          )}
        </div>
      </div>

      {showCreditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#242424] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Coins className="h-4 w-4 text-amber-400" />
                クレジット残高・消費システム
              </h2>
              <button
                type="button"
                onClick={() => setShowCreditModal(false)}
                className="rounded-lg p-1 text-[#9b9b9b] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-white/10 bg-[#1a1a1a] p-4">
              <p className="text-xs text-[#9b9b9b]">現在の残高</p>
              <p className="mt-1 text-2xl font-bold text-amber-300">
                {isUnlimitedMode ? "∞ 無限（OWNER）" : `${currentBalance ?? 0} cr`}
              </p>
              <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-xs text-[#b4b4b4]">
                <div className="flex justify-between">
                  <span>選択モデル ({currentModel?.display_name})</span>
                  <span>{currentModel?.base_credit_cost ?? 1} cr</span>
                </div>
                <div className="flex justify-between">
                  <span>思考レベル ({currentThinkingSpec.label})</span>
                  <span>× {currentThinkingSpec.credit_multiplier}</span>
                </div>
                <div className="flex justify-between">
                  <span>イベント倍率</span>
                  <span>× {eventEffects.credit_multiplier}</span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-1.5 font-semibold text-white">
                  <span>1回の送信消費</span>
                  <span>
                    {isUnlimitedMode
                      ? `0 cr (通常 ${rawEstimatedCost} cr)`
                      : `${effectiveCost} cr`}
                  </span>
                </div>
              </div>
            </div>

            {user.role === "OWNER" && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-white/10 bg-[#1a1a1a] px-3.5 py-3">
                <div>
                  <p className="text-xs font-semibold text-white">クレジット消費テストモード</p>
                  <p className="text-[11px] text-[#9b9b9b]">
                    ONにするとオーナーでも残高から実際に消費して確認できます
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleOwnerSim(!ownerSimulateCredits)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    ownerSimulateCredits
                      ? "bg-amber-400 text-black"
                      : "bg-white/10 text-[#b4b4b4]"
                  }`}
                >
                  {ownerSimulateCredits ? "ON" : "OFF"}
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {ownerSimulateCredits && user.role === "OWNER" && (
                <button
                  type="button"
                  onClick={handleRefillTestCredits}
                  className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                >
                  +50 cr チャージ
                </button>
              )}
              {user.role !== "OWNER" && (
                <button
                  type="button"
                  onClick={handleDailyBonus}
                  className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  デイリーボーナス (+30 cr)
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowCreditModal(false)}
                className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-white/90"
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
