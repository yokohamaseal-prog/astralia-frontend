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
  Shield,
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

const LOCAL_CHATS_KEY = "astralia_local_chats_v1";

interface LocalChatRecord {
  chat: ChatSessionItem;
  messages: ChatMessageItem[];
}

const FALLBACK_GENERAL_MODELS: AIModelItem[] = [
  {
    id: 1,
    model_key: "sereor",
    display_name: "Sereor",
    category: "general",
    model_type: "text",
    description: "処理能力がガチ目の最上級モデル",
    required_plan_tier: 4,
    required_plan_name: "MAX",
    base_credit_cost: 10,
    status: "PUBLIC",
    weight_filename: "sereor.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.6,
    sort_order: 1,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 2,
    model_key: "meteor-max",
    display_name: "Meteor Max",
    category: "general",
    model_type: "text",
    description: "Meteor Ultraの強化版",
    required_plan_tier: 3,
    required_plan_name: "PRO",
    base_credit_cost: 5,
    status: "PUBLIC",
    weight_filename: "meteor_max.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.65,
    sort_order: 2,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 3,
    model_key: "meteor-ultra",
    display_name: "Meteor Ultra",
    category: "general",
    model_type: "text",
    description: "Meteor Proの強化版",
    required_plan_tier: 2,
    required_plan_name: "PLUS",
    base_credit_cost: 3,
    status: "PUBLIC",
    weight_filename: "meteor_ultra.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.7,
    sort_order: 3,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 4,
    model_key: "meteor-pro",
    display_name: "Meteor Pro",
    category: "general",
    model_type: "text",
    description: "Meteorに比べて深く情報収集・整理",
    required_plan_tier: 2,
    required_plan_name: "PLUS",
    base_credit_cost: 2,
    status: "PUBLIC",
    weight_filename: "meteor_pro.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.7,
    sort_order: 4,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 5,
    model_key: "meteor",
    display_name: "Meteor",
    category: "general",
    model_type: "text",
    description: "一般モデル",
    required_plan_tier: 1,
    required_plan_name: "FREE",
    base_credit_cost: 1,
    status: "PUBLIC",
    weight_filename: "astralia_latest.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.75,
    sort_order: 5,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 6,
    model_key: "meteor-lite",
    display_name: "Meteor Lite",
    category: "general",
    model_type: "text",
    description: "一般モデルの中でも1番消費量が少ない、雑談向き",
    required_plan_tier: 1,
    required_plan_name: "FREE",
    base_credit_cost: 0.5,
    status: "PUBLIC",
    weight_filename: "meteor_lite.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.85,
    sort_order: 6,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
];

const FALLBACK_SPECIALIZED_MODELS: AIModelItem[] = [
  {
    id: 7,
    model_key: "malton-nano-ultra",
    display_name: "Malton Nano Ultra",
    category: "specialized",
    model_type: "media",
    description: "動画生成、3D等の細かい処理を行えるMalton Nanoの強化版モデル",
    required_plan_tier: 4,
    required_plan_name: "MAX",
    base_credit_cost: 15,
    status: "PUBLIC",
    weight_filename: "malton_nano_ultra.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.7,
    sort_order: 7,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 8,
    model_key: "malton-nano",
    display_name: "Malton Nano",
    category: "specialized",
    model_type: "media",
    description: "動画生成、3D等の細かい処理を行える特化モデル",
    required_plan_tier: 4,
    required_plan_name: "MAX",
    base_credit_cost: 8,
    status: "PUBLIC",
    weight_filename: "malton_nano.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.75,
    sort_order: 8,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 9,
    model_key: "writer-x-pro",
    display_name: "Writer X Pro",
    category: "specialized",
    model_type: "text",
    description: "作文、プロンプトなどの文書特化型モデル",
    required_plan_tier: 3,
    required_plan_name: "PRO",
    base_credit_cost: 4,
    status: "PUBLIC",
    weight_filename: "writer_x_pro.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.75,
    sort_order: 9,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
  {
    id: 10,
    model_key: "deep-path-query",
    display_name: "Deep Path Query",
    category: "specialized",
    model_type: "text",
    description: "問題解決特化型で複雑な課題を整理・解決するモデル",
    required_plan_tier: 2,
    required_plan_name: "PLUS",
    base_credit_cost: 3,
    status: "PUBLIC",
    weight_filename: "deep_path_query.pt",
    tokenizer_filename: "astralia_tokenizer.json",
    default_temperature: 0.55,
    sort_order: 10,
    can_use: true,
    locked_reason: null,
    checkpoint_ready: false,
    using_fallback_weight: false,
    resolved_weight_file: null,
  },
];

const FALLBACK_THINKING_LEVELS: ThinkingLevel[] = [
  {
    level: 0,
    code: "instant",
    label: "Lv.0 Instant",
    description: "思考をスキップして最速で即答します。",
    target_think_tokens: 0,
    num_candidates: 1,
    self_critique: false,
    rounds: 1,
    credit_multiplier: 1.0,
    owner_only: false,
    ui_color: "#60a5fa",
  },
  {
    level: 1,
    code: "flash",
    label: "Lv.1 Flash",
    description: "要点だけ短く確認して素早く回答します。",
    target_think_tokens: 24,
    num_candidates: 1,
    self_critique: false,
    rounds: 1,
    credit_multiplier: 1.1,
    owner_only: false,
    ui_color: "#38bdf8",
  },
  {
    level: 2,
    code: "light",
    label: "Lv.2 Light",
    description: "意図とポイントを軽く整理してから回答します。",
    target_think_tokens: 40,
    num_candidates: 1,
    self_critique: false,
    rounds: 1,
    credit_multiplier: 1.2,
    owner_only: false,
    ui_color: "#22d3ee",
  },
  {
    level: 3,
    code: "standard",
    label: "Lv.3 Standard",
    description: "普段使いの標準思考。手順を順番に組み立てて回答します。",
    target_think_tokens: 64,
    num_candidates: 1,
    self_critique: false,
    rounds: 1,
    credit_multiplier: 1.5,
    owner_only: false,
    ui_color: "#a78bfa",
  },
  {
    level: 4,
    code: "focused",
    label: "Lv.4 Focused",
    description: "問題を整理し、回答前に1回チェックします。",
    target_think_tokens: 80,
    num_candidates: 1,
    self_critique: true,
    rounds: 1,
    credit_multiplier: 2.0,
    owner_only: false,
    ui_color: "#c084fc",
  },
  {
    level: 5,
    code: "deep",
    label: "Lv.5 Deep",
    description: "2つの思考経路を比較して確度の高い答えを選びます。",
    target_think_tokens: 96,
    num_candidates: 2,
    self_critique: false,
    rounds: 1,
    credit_multiplier: 3.0,
    owner_only: false,
    ui_color: "#a855f7",
  },
  {
    level: 6,
    code: "critical",
    label: "Lv.6 Critical",
    description: "自己批判ループで弱点を見直し精度を高めます。",
    target_think_tokens: 96,
    num_candidates: 2,
    self_critique: true,
    rounds: 1,
    credit_multiplier: 4.0,
    owner_only: false,
    ui_color: "#f59e0b",
  },
  {
    level: 7,
    code: "multi_path",
    label: "Lv.7 Multi-Path",
    description: "3つの異なるアプローチを検討して最良案を採用します。",
    target_think_tokens: 112,
    num_candidates: 3,
    self_critique: true,
    rounds: 1,
    credit_multiplier: 6.0,
    owner_only: false,
    ui_color: "#fbbf24",
  },
  {
    level: 8,
    code: "master",
    label: "Lv.8 Master",
    description: "Best-of-Nで4候補を採点し最高スコアのみ返します。",
    target_think_tokens: 112,
    num_candidates: 4,
    self_critique: true,
    rounds: 1,
    credit_multiplier: 8.0,
    owner_only: false,
    ui_color: "#eab308",
  },
  {
    level: 9,
    code: "ultra",
    label: "Lv.9 Ultra",
    description: "多経路生成と自己検証を2周回す一般向け最高峰。",
    target_think_tokens: 128,
    num_candidates: 3,
    self_critique: true,
    rounds: 2,
    credit_multiplier: 12.0,
    owner_only: false,
    ui_color: "#ef4444",
  },
  {
    level: 10,
    code: "overdrive",
    label: "Lv.∞ Overdrive",
    description: "【オーナー専用】納得のいく確信度に達するまで徹底検証します。",
    target_think_tokens: 140,
    num_candidates: 4,
    self_critique: true,
    rounds: 3,
    credit_multiplier: 0.0,
    owner_only: true,
    ui_color: "linear-gradient(90deg, #ff0080, #7928ca, #0070f3, #00dfd8)",
  },
];

function extractHtmlBlock(content: string): string | null {
  const match = content.match(/```html\s*([\s\S]*?)```/i);
  return match ? match[1].trim() : null;
}

function loadLocalChats(): LocalChatRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_CHATS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalChatRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalChats(records: LocalChatRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(records.slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }
}

function buildLocalPreviewReply(
  prompt: string,
  model: AIModelItem,
  level: ThinkingLevel
): { thinking: string; answer: string } {
  const trimmed = prompt.trim();
  const thinkLines: string[] = [];

  if (level.level > 0) {
    thinkLines.push(`入力の意図を解析中: 「${trimmed.slice(0, 50)}${trimmed.length > 50 ? "..." : ""}」`);
    thinkLines.push(`使用モデル: ${model.display_name} (${model.category === "general" ? "汎用型" : "特化型"}) / ${level.label}`);
    if (level.level >= 4) {
      thinkLines.push("構成案を整理し、要点に漏れや矛盾がないか確認しています。");
    }
    if (level.level >= 6) {
      thinkLines.push(`[自己検証] ${level.num_candidates}通りの回答方針を比較し、最もわかりやすい表現を選択しました。`);
    }
    if (level.level === 10) {
      thinkLines.push("[Overdrive] オーナー専用モードで最終チェックを完了しました。");
    }
  }

  let answer = "";
  const lower = trimmed.toLowerCase();

  if (trimmed.includes("あなたは誰") || lower.includes("who are you") || lower.includes("astralia")) {
    answer =
      `私は **astralia（アストラリア）** の **${model.display_name}** です。\n\n` +
      `外部APIを使わず、1から設計・学習された独自AIプラットフォーム「Astralia 1」シリーズとして動作します。\n` +
      `現在はローカルプレビューモードで応答しています。右上の「ローカル」から Hugging Face Spaces のURLを設定すると、Colabで学習した自作モデル（.pt）とSupabaseにそのまま切り替わります。`;
  } else if (/^[\d\s+\-*/×÷().=？?は]+$/.test(trimmed)) {
    const normalized = trimmed
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/[=？?は]/g, "")
      .trim();
    try {
      if (/^[\d\s+\-*/().]+$/.test(normalized)) {
        const result = Function(`"use strict"; return (${normalized});`)();
        answer = `計算結果です。\n\n**${trimmed.replace(/[？?]/g, "").trim()} = ${result}**`;
      } else {
        answer = `「${trimmed}」の数式を読み取りました。本番の学習モデル接続後は、途中式も含めて回答します。`;
      }
    } catch {
      answer = `「${trimmed}」を受け取りました。式の形式をもう一度確認してみてください。`;
    }
  } else if (trimmed.includes("勉強") || trimmed.includes("集中")) {
    answer =
      "集中して勉強するためのシンプルな3ステップです。\n\n" +
      "1. **最初の2分だけ始める**：いきなり完璧を目指さず、1問だけ・1ページだけ開く。\n" +
      "2. **25分＋5分で区切る**：タイマーを使って短距離走を繰り返す。\n" +
      "3. **スマホを別の場所に置く**：視界から消すだけで集中力の消費が大きく減ります。";
  } else if (trimmed.includes("宇宙")) {
    answer =
      "宇宙は約138億年前にビッグバンで誕生し、現在も膨張し続けていると考えられています。\n\n" +
      "私たちがいる天の川銀河だけでも数千億個の恒星があり、観測可能な宇宙全体には数千億〜数兆個の銀河が存在します。";
  } else if (trimmed.includes("こんにちは") || trimmed.includes("おはよう") || trimmed.includes("こんばんは")) {
    answer = `こんにちは！**${model.display_name}** です。何かお手伝いできることはありますか？`;
  } else {
    answer =
      `「${trimmed}」を受け取りました（選択中: **${model.display_name}** / **${level.label}**）。\n\n` +
      `いまはバックエンド未接続のため、UIテスト用のローカル応答を返しています。\n` +
      `Hugging Face Spaces を起動して右上の接続ボタンからURLを入れると、Colabで学習させた本物の \`astralia_latest.pt\` がここで回答するようになります。`;
  }

  return {
    thinking: thinkLines.join("\n"),
    answer,
  };
}

export default function HomePage() {
  const [backendOnline, setBackendOnline] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [generalModels, setGeneralModels] = useState<AIModelItem[]>(FALLBACK_GENERAL_MODELS);
  const [specializedModels, setSpecializedModels] = useState<AIModelItem[]>(
    FALLBACK_SPECIALIZED_MODELS
  );
  const [thinkingLevels, setThinkingLevels] = useState<ThinkingLevel[]>(
    FALLBACK_THINKING_LEVELS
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
    file_upload: true,
  });

  const [chats, setChats] = useState<ChatSessionItem[]>([]);
  const [localRecords, setLocalRecords] = useState<LocalChatRecord[]>([]);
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
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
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
    () => allModels.find((m) => m.model_key === selectedModelKey) || allModels[0],
    [allModels, selectedModelKey]
  );

  const currentThinkingSpec = useMemo(
    () =>
      thinkingLevels.find((t) => t.level === thinkingLevel) ||
      thinkingLevels[3] ||
      FALLBACK_THINKING_LEVELS[3],
    [thinkingLevels, thinkingLevel]
  );

  const estimatedCost = useMemo(() => {
    if (!currentModel) return 0;
    if (!backendOnline || user?.role === "OWNER" || user?.is_unlimited_credits) return 0;
    return Number(
      (
        currentModel.base_credit_cost *
        currentThinkingSpec.credit_multiplier *
        eventEffects.credit_multiplier
      ).toFixed(2)
    );
  }, [backendOnline, currentModel, currentThinkingSpec, eventEffects, user]);

  const loadInitialData = useCallback(async () => {
    setApiUrlInput(getApiBaseUrl());
    const storedLocal = loadLocalChats();
    setLocalRecords(storedLocal);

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

      setBackendOnline(true);
      setGeneralModels(
        modelsRes.general.length > 0 ? modelsRes.general : FALLBACK_GENERAL_MODELS
      );
      setSpecializedModels(
        modelsRes.specialized.length > 0
          ? modelsRes.specialized
          : FALLBACK_SPECIALIZED_MODELS
      );
      setEventEffects(modelsRes.event_effects);
      setThinkingLevels(
        levelsRes.levels.length > 0 ? levelsRes.levels : FALLBACK_THINKING_LEVELS
      );
      setEvents(eventsRes.events);
      setFeatureFlags(featuresRes.flags);

      if (meUser) {
        const chatRes = await fetchChats();
        setChats(chatRes.chats);
      } else {
        setChats(storedLocal.map((r) => r.chat));
      }
    } catch {
      // バックエンド未接続時は全10モデル＋11段階思考でローカル動作に自動切替
      setBackendOnline(false);
      setGeneralModels(FALLBACK_GENERAL_MODELS);
      setSpecializedModels(FALLBACK_SPECIALIZED_MODELS);
      setThinkingLevels(FALLBACK_THINKING_LEVELS);
      setChats(storedLocal.map((r) => r.chat));
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputText]);

  async function handleSelectChat(chatId: number) {
    if (backendOnline && user) {
      try {
        const res = await fetchChatDetail(chatId);
        setActiveChatId(chatId);
        setMessages(res.messages);
        setSelectedModelKey(res.chat.model_key);
        setThinkingLevel(res.chat.thinking_level);
        setSidebarOpen(false);
        return;
      } catch (err) {
        showToast(err instanceof Error ? err.message : "チャット読み込みエラー");
        return;
      }
    }

    const found = localRecords.find((r) => r.chat.id === chatId);
    if (found) {
      setActiveChatId(found.chat.id);
      setMessages(found.messages);
      setSelectedModelKey(found.chat.model_key);
      setThinkingLevel(found.chat.thinking_level);
      setSidebarOpen(false);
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
    if (backendOnline && user) {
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
      return;
    }

    const updated = localRecords.filter((r) => r.chat.id !== chatId);
    setLocalRecords(updated);
    setChats(updated.map((r) => r.chat));
    saveLocalChats(updated);
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setMessages([]);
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
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      showToast("コピーできませんでした");
    }
  }

  async function runLocalStream(
    fullPrompt: string,
    userMsg: ChatMessageItem,
    assistantMsgId: string,
    controller: AbortController
  ) {
    const startTime = Date.now();
    const { thinking, answer } = buildLocalPreviewReply(
      fullPrompt,
      currentModel,
      currentThinkingSpec
    );

    const chatId = activeChatId ?? Date.now();
    if (activeChatId === null) {
      setActiveChatId(chatId);
    }

    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        controller.signal.addEventListener(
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
      for (let i = 0; i < thinking.length; i += 6) {
        if (controller.signal.aborted) break;
        accThink += thinking.slice(i, i + 6);
        const snap = accThink;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  thinking_content: snap,
                  meta: { ...m.meta, thinking_label: currentThinkingSpec.label },
                }
              : m
          )
        );
        await sleep(18);
      }
    }

    for (let i = 0; i < answer.length; i += 5) {
      if (controller.signal.aborted) break;
      accAnswer += answer.slice(i, i + 5);
      const snap = accAnswer;
      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMsgId ? { ...m, content: snap } : m))
      );
      await sleep(16);
    }

    const elapsed = Date.now() - startTime;
    const finalAssistant: ChatMessageItem = {
      id: assistantMsgId,
      role: "assistant",
      content: accAnswer,
      thinking_content: accThink,
      model_key: selectedModelKey,
      thinking_level: thinkingLevel,
      credits_used: 0,
      created_at: new Date().toISOString(),
      meta: {
        weight_file: "ローカルプレビュー",
        elapsed_ms: elapsed,
        thinking_label: currentThinkingSpec.label,
      },
    };

    setMessages((prev) =>
      prev.map((m) => (m.id === assistantMsgId ? finalAssistant : m))
    );

    const existing = localRecords.find((r) => r.chat.id === chatId);
    const title =
      existing?.chat.title ||
      (fullPrompt.slice(0, 26) + (fullPrompt.length > 26 ? "..." : ""));
    const nowIso = new Date().toISOString();
    const updatedMessages = existing
      ? [...existing.messages, userMsg, finalAssistant]
      : [userMsg, finalAssistant];

    const newRecord: LocalChatRecord = {
      chat: {
        id: chatId,
        title,
        model_key: selectedModelKey,
        thinking_level: thinkingLevel,
        created_at: existing?.chat.created_at || nowIso,
        updated_at: nowIso,
      },
      messages: updatedMessages,
    };

    const nextRecords = [
      newRecord,
      ...localRecords.filter((r) => r.chat.id !== chatId),
    ];
    setLocalRecords(nextRecords);
    setChats(nextRecords.map((r) => r.chat));
    saveLocalChats(nextRecords);
  }

  async function handleSend(overrideText?: string) {
    const rawText = (overrideText ?? inputText).trim();
    if (!rawText || isStreaming) return;

    if (backendOnline && !user) {
      showToast("サーバー接続中です。左下の「ログイン / 新規登録」から入ってください。");
      return;
    }
    if (backendOnline && currentModel && !currentModel.can_use) {
      showToast(currentModel.locked_reason || "このモデルは現在のプランでは利用できません。");
      return;
    }

    const fullPrompt = attachedFileText
      ? `${rawText}\n\n[添付ファイル: ${attachedFileText.name}]\n${attachedFileText.content}`
      : rawText;

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;
    const userMsg: ChatMessageItem = {
      id: userMsgId,
      role: "user",
      content: fullPrompt,
      thinking_content: "",
      model_key: selectedModelKey,
      thinking_level: thinkingLevel,
      credits_used: estimatedCost,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [
      ...prev,
      userMsg,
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

    if (thinkingLevel > 0) {
      setExpandedThinkIds((prev) => ({ ...prev, [assistantMsgId]: true }));
    }

    setInputText("");
    setAttachedFileText(null);
    setModelPickerOpen(false);
    setThinkingPopoverOpen(false);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      if (!backendOnline) {
        await runLocalStream(fullPrompt, userMsg, assistantMsgId, controller);
        return;
      }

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
            showToast(msg);
          },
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

  const maxSliderLevel = !backendOnline || user?.role === "OWNER" ? 10 : 9;
  const isOverdrive = thinkingLevel === 10;
  const isEmpty = messages.length === 0;

  const composerElement = (
    <div className="relative mx-auto w-full max-w-3xl">
      {/* 思考レベル ポップオーバー */}
      {thinkingPopoverOpen && featureFlags.thinking_slider_11 !== false && (
        <div className="absolute bottom-full left-0 z-30 mb-3 w-full max-w-md rounded-2xl border border-white/10 bg-[#2a2a2a] p-4 shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-semibold ${
                  isOverdrive ? "rainbow-text font-bold" : "text-white"
                }`}
              >
                {currentThinkingSpec.label}
              </span>
              <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[11px] text-[#b4b4b4]">
                ×{currentThinkingSpec.credit_multiplier}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setThinkingPopoverOpen(false)}
              className="rounded-lg p-1 text-[#b4b4b4] hover:bg-white/10 hover:text-white"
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
            {maxSliderLevel === 10 && (
              <span className="rainbow-text font-bold">Lv.∞</span>
            )}
          </div>
          <p className="mt-2 text-xs text-[#b4b4b4]">{currentThinkingSpec.description}</p>
        </div>
      )}

      {/* 添付ファイル表示 */}
      {attachedFileText && (
        <div className="mb-2 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#2f2f2f] px-3 py-1.5 text-xs text-[#ececec]">
          <Paperclip className="h-3.5 w-3.5 text-[#b4b4b4]" />
          <span className="max-w-[220px] truncate">{attachedFileText.name}</span>
          <button
            type="button"
            onClick={() => setAttachedFileText(null)}
            className="text-[#9b9b9b] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ChatGPT風 丸型コンポーザー */}
      <div className="rounded-[26px] border border-white/10 bg-[#2f2f2f] px-3.5 pb-2.5 pt-3 shadow-lg transition focus-within:border-white/20">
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
          placeholder={`${currentModel?.display_name || "astralia"} に質問する`}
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
            {backendOnline && user && !user.is_unlimited_credits && (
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
    <div className="flex h-screen w-full overflow-hidden bg-[#212121] text-[#ececec]">
      {/* モバイル用オーバーレイ */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
        />
      )}

      {/* 左サイドバー (ChatGPT #171717 スタイル) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col bg-[#171717] transition-all duration-200 lg:static ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${desktopSidebarOpen ? "lg:flex" : "lg:hidden"}`}
      >
        <div className="flex items-center justify-between px-3 py-3">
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
        </div>

        {/* 履歴リスト */}
        <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
          <p className="px-3 pb-1 pt-2 text-[11px] font-medium text-[#8e8e8e]">
            チャット
          </p>
          {chats.length === 0 ? (
            <p className="px-3 py-2 text-xs text-[#6e6e6e]">履歴はまだありません</p>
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
                  className="opacity-0 transition group-hover:opacity-100 text-[#9b9b9b] hover:text-rose-400"
                  title="削除"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* サイドバー下部 */}
        <div className="border-t border-white/10 p-2.5 space-y-1.5">
          {user ? (
            <>
              <div className="rounded-xl px-2.5 py-2 hover:bg-[#212121]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 truncate">
                    {user.role === "OWNER" && (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    )}
                    <span className="truncate text-sm font-medium text-white">
                      {user.username}
                    </span>
                  </div>
                  <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#d4d4d4]">
                    {user.role === "OWNER" ? "OWNER" : user.plan_name}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#9b9b9b]">
                  残高: {user.is_unlimited_credits ? "∞ 無限" : `${user.credits ?? 0} cr`}
                </p>
              </div>

              {!user.is_unlimited_credits && (
                <button
                  type="button"
                  onClick={handleDailyBonus}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-emerald-300 hover:bg-[#212121]"
                >
                  <Gift className="h-3.5 w-3.5" />
                  デイリーボーナスを受け取る
                </button>
              )}

              {user.role === "OWNER" && (
                <Link
                  href="/admin"
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#ececec] hover:bg-[#212121]"
                >
                  <Shield className="h-3.5 w-3.5 text-amber-400" />
                  オーナー管理画面
                </Link>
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
              className="flex w-full items-center justify-center rounded-xl bg-white py-2 text-xs font-semibold text-black transition hover:bg-white/90"
            >
              ログイン / 新規登録
            </Link>
          )}
        </div>
      </aside>

      {/* メインエリア */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* イベントバナー (開催中のみ表示) */}
        {featureFlags.event_banners !== false && events.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-[#1a1a1a] px-4 py-1.5 text-xs text-[#d4d4d4]">
            <Megaphone className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-semibold text-white">{events[0].title}:</span>
            <span>{events[0].banner_text}</span>
          </div>
        )}

        {/* 上部ヘッダー (ChatGPT風のシンプルなモデル切替バー) */}
        <header className="relative z-20 flex h-14 items-center justify-between px-3 sm:px-4">
          <div className="flex items-center gap-1">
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

            {/* モデル選択ドロップダウン */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setModelPickerOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-base font-semibold text-[#ececec] transition hover:bg-[#2f2f2f]"
              >
                <span>{currentModel?.display_name || "Astralia 1"}</span>
                <ChevronDown className="h-4 w-4 text-[#9b9b9b]" />
              </button>

              {modelPickerOpen && (
                <>
                  <div
                    onClick={() => setModelPickerOpen(false)}
                    className="fixed inset-0 z-10"
                  />
                  <div className="absolute left-0 z-20 mt-1.5 w-[330px] max-w-[92vw] rounded-2xl border border-white/10 bg-[#2a2a2a] p-2 shadow-2xl sm:w-[370px]">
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

                    <div className="max-h-80 space-y-0.5 overflow-y-auto pr-1">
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
                                <div className="flex items-center gap-2">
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

          {/* 右上：接続状態 / API設定 */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowApiModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#2a2a2a] px-3 py-1.5 text-xs text-[#d4d4d4] transition hover:bg-[#353535]"
              title="バックエンドAPIの接続先を設定"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  backendOnline ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span>{backendOnline ? "サーバー接続中" : "ローカル試用"}</span>
            </button>
          </div>
        </header>

        {/* トースト通知 */}
        {toastMessage && (
          <div className="pointer-events-none fixed left-1/2 top-16 z-50 -translate-x-1/2">
            <div className="rounded-full border border-white/15 bg-[#2f2f2f] px-4 py-2 text-xs text-white shadow-xl">
              {toastMessage}
            </div>
          </div>
        )}

        {/* メインコンテンツ */}
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {isEmpty ? (
            /* ChatGPT風の初期画面：見出し＋中央コンポーザー */
            <main className="flex flex-1 flex-col items-center justify-center px-4 pb-16">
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
                    "宇宙について教えて",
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
            /* チャット進行中画面 */
            <div className="flex min-w-0 flex-1 flex-col">
              <main className="flex-1 overflow-y-auto px-4 py-4">
                <div className="mx-auto w-full max-w-3xl space-y-6 pb-8">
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
                          <div className="max-w-[80%] rounded-3xl bg-[#2f2f2f] px-5 py-3 text-[15px] leading-7 text-[#ececec] whitespace-pre-wrap break-words">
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
                          {/* o1/o3風の控えめな折りたたみ思考プロセス */}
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
                                className="inline-flex items-center gap-1.5 rounded-lg py-1 text-xs font-medium text-[#9b9b9b] transition hover:text-[#ececec]"
                              >
                                {thinkOpen ? (
                                  <ChevronDown className="h-3.5 w-3.5" />
                                ) : (
                                  <ChevronRight className="h-3.5 w-3.5" />
                                )}
                                <span>
                                  思考プロセス（
                                  {msg.meta?.thinking_label || `Lv.${msg.thinking_level}`}
                                  {msg.meta?.elapsed_ms
                                    ? ` · ${(msg.meta.elapsed_ms / 1000).toFixed(1)}秒`
                                    : ""}
                                  ）
                                </span>
                              </button>

                              {thinkOpen && (
                                <div className="mt-1 border-l-2 border-white/15 pl-3.5 text-xs leading-6 text-[#9b9b9b] whitespace-pre-wrap">
                                  {msg.thinking_content}
                                </div>
                              )}
                            </div>
                          )}

                          {/* 枠なしクリーン回答本文 */}
                          <div className="text-[15px] leading-7 text-[#ececec] whitespace-pre-wrap break-words">
                            {msg.content ||
                              (isStreaming ? (
                                <span className="inline-block h-4 w-2 animate-pulse rounded-sm bg-white/70 align-middle" />
                              ) : (
                                ""
                              ))}
                          </div>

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

                          {/* 回答下のアクション行 */}
                          {msg.content && (
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-[#8e8e8e]">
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
                              {msg.meta?.weight_file && (
                                <span>{msg.meta.weight_file}</span>
                              )}
                              {msg.meta?.total_params ? (
                                <span>
                                  {msg.meta.total_params.toLocaleString()} params
                                </span>
                              ) : null}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>
              </main>

              {/* 下部固定コンポーザー */}
              <footer className="px-4 pb-3 pt-1">
                {composerElement}
                <p className="mt-2 text-center text-[11px] text-[#8e8e8e]">
                  astralia は独自学習AIです。重要な情報は確認してください。
                </p>
              </footer>
            </div>
          )}

          {/* Artifacts ライブプレビュー右パネル */}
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

      {/* 接続先API設定モーダル */}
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
              Hugging Face Spaces の公開URLを入れると、Colabで学習した自作AIモデル（.pt）とSupabaseに自動で繋がります。未設定のままでもローカル試用モードでチャットできます。
            </p>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://あなたの名前-astralia-api.hf.space"
              className="mt-3 w-full rounded-xl border border-white/15 bg-[#1f1f1f] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/40"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowApiModal(false)}
                className="rounded-xl px-3.5 py-2 text-xs text-[#b4b4b4] hover:text-white"
              >
                閉じる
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
