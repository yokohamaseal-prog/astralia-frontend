"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  Crown,
  FlaskConical,
  KeyRound,
  Megaphone,
  Plus,
  RefreshCw,
  Server,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import {
  adminBroadcastCredits,
  adminCreateEvent,
  adminCreateModel,
  adminDeleteEvent,
  adminDeleteModel,
  adminFetchEvents,
  adminFetchFeatures,
  adminFetchModels,
  adminFetchStats,
  adminFetchUsers,
  adminUpdateEvent,
  adminUpdateFeature,
  adminUpdateModel,
  adminUpdateUser,
  adminUploadCheckpoint,
  checkBackendOnline,
  fetchMe,
  getAdminApiCode,
  getApiBaseUrl,
  setAdminApiCode,
  setCustomApiBaseUrl,
} from "@/lib/api";
import {
  AIModelItem,
  AdminStats,
  EventItem,
  FeatureFlagItem,
  UserProfile,
} from "@/lib/types";

type AdminTab = "models" | "events" | "features" | "users" | "api";

export default function AdminDashboardPage() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>("models");
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [models, setModels] = useState<AIModelItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [features, setFeatures] = useState<FeatureFlagItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // API・システム設定（管理パネル限定）
  const [apiUrlInput, setApiUrlInput] = useState("");
  const [apiCodeInput, setApiCodeInput] = useState("");
  const [backendOnline, setBackendOnline] = useState(false);

  const [newModel, setNewModel] = useState({
    model_key: "",
    display_name: "",
    category: "general" as "general" | "specialized",
    model_type: "text" as "text" | "media",
    description: "",
    required_plan_tier: 1,
    base_credit_cost: 1.0,
    status: "DRAFT" as "DRAFT" | "BETA" | "PUBLIC",
    weight_filename: "astralia_latest.pt",
    tokenizer_filename: "astralia_tokenizer.json",
  });

  const [newEvent, setNewEvent] = useState({
    title: "",
    banner_text: "",
    description: "",
    unlock_all_public_models: true,
    unlock_beta_models: false,
    credit_multiplier: 0.5,
    hours: 24,
  });

  const [broadcastAmount, setBroadcastAmount] = useState(50);
  const [broadcastReason, setBroadcastReason] = useState("イベント記念ボーナス");

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((cur) => (cur === msg ? null : cur)), 3800);
  };

  const refreshAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetchMe();
      if (meRes.user.role !== "OWNER") {
        setAuthorized(false);
        return;
      }
      setAuthorized(true);
      setApiUrlInput(getApiBaseUrl());
      setApiCodeInput(getAdminApiCode());

      const [online, st, md, ev, ft, us] = await Promise.all([
        checkBackendOnline(),
        adminFetchStats(),
        adminFetchModels(),
        adminFetchEvents(),
        adminFetchFeatures(),
        adminFetchUsers(),
      ]);
      setBackendOnline(online);
      setStats(st);
      setModels(md.models);
      setEvents(ev.events);
      setFeatures(ft.features);
      setUsers(us.users);
    } catch {
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  async function handleSaveApiSettings(e: React.FormEvent) {
    e.preventDefault();
    setCustomApiBaseUrl(apiUrlInput);
    setAdminApiCode(apiCodeInput);
    const online = await checkBackendOnline();
    setBackendOnline(online);
    showNotice(
      online
        ? "API設定を保存し、本番バックエンドへの接続を確認しました。"
        : apiUrlInput.trim()
        ? "API設定を保存しました（サーバー応答待ち・ローカルDB待機中）。"
        : "ローカルモードに切り替えました。"
    );
    await refreshAll();
  }

  async function handleCreateModel(e: React.FormEvent) {
    e.preventDefault();
    try {
      await adminCreateModel({
        ...newModel,
        default_temperature: 0.7,
        sort_order: models.length + 1,
      });
      setNewModel({
        model_key: "",
        display_name: "",
        category: "general",
        model_type: "text",
        description: "",
        required_plan_tier: 1,
        base_credit_cost: 1.0,
        status: "DRAFT",
        weight_filename: "astralia_latest.pt",
        tokenizer_filename: "astralia_tokenizer.json",
      });
      showNotice("モデルを追加しました。");
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "モデル追加に失敗しました");
    }
  }

  async function handleModelPatch(
    modelId: number,
    patch: Partial<{
      status: "DRAFT" | "BETA" | "PUBLIC";
      required_plan_tier: number;
      base_credit_cost: number;
    }>,
    label: string
  ) {
    try {
      await adminUpdateModel(modelId, patch);
      showNotice(label);
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "更新エラー");
    }
  }

  async function handleDeleteModel(modelId: number, name: string) {
    if (!window.confirm(`${name} を削除しますか？`)) return;
    try {
      await adminDeleteModel(modelId);
      showNotice(`${name} を削除しました。`);
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "削除エラー");
    }
  }

  async function handleUploadWeight(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await adminUploadCheckpoint(file);
      showNotice(`アップロード登録完了: ${res.filename} (${res.size_mb} MB)`);
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "アップロード失敗");
    } finally {
      e.target.value = "";
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    try {
      const now = new Date();
      const end = new Date(now.getTime() + newEvent.hours * 3600 * 1000);
      await adminCreateEvent({
        title: newEvent.title,
        banner_text: newEvent.banner_text,
        description: newEvent.description,
        is_active: true,
        unlock_all_public_models: newEvent.unlock_all_public_models,
        unlock_beta_models: newEvent.unlock_beta_models,
        credit_multiplier: newEvent.credit_multiplier,
        start_at: now.toISOString(),
        end_at: end.toISOString(),
      });
      setNewEvent({
        title: "",
        banner_text: "",
        description: "",
        unlock_all_public_models: true,
        unlock_beta_models: false,
        credit_multiplier: 0.5,
        hours: 24,
      });
      showNotice("イベントを公開しました。");
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "イベント作成失敗");
    }
  }

  async function handleBroadcastCredits(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await adminBroadcastCredits(broadcastAmount, broadcastReason);
      showNotice(`${res.distributed_to_users}人に +${res.amount_each} cr 配布しました。`);
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "配布に失敗しました");
    }
  }

  if (authorized === null) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#212121] text-sm text-[#9b9b9b]">
        オーナー権限を確認しています...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#212121] px-4 text-center">
        <Crown className="mb-3 h-9 w-9 text-amber-400" />
        <h1 className="text-xl font-semibold text-white">アクセス権限がありません</h1>
        <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#9b9b9b]">
          管理パネルは OWNER アカウントでログインしている場合のみ開けます。
        </p>
        <div className="mt-5 flex gap-2.5">
          <Link
            href="/login"
            className="rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-black hover:bg-white/90"
          >
            ログインへ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#212121] pb-16 text-[#ececec]">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#171717]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/10 bg-[#242424] p-2 text-[#d4d4d4] hover:bg-[#2f2f2f] hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-base font-semibold text-white">
                <Crown className="h-4 w-4 text-amber-400" />
                astralia アドミンパネル
              </h1>
              <p className="text-[11px] text-[#9b9b9b]">
                モデル・ファイルアップロード・API接続・イベント・ユーザー管理（オーナー専用）
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs font-medium text-white hover:bg-[#2f2f2f]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            更新
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-6">
        {notice && (
          <div className="mb-5 rounded-xl border border-white/15 bg-[#2a2a2a] px-4 py-3 text-xs font-medium text-white">
            {notice}
          </div>
        )}

        {stats && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-[#171717] p-4">
              <p className="text-[11px] text-[#9b9b9b]">登録ユーザー</p>
              <p className="mt-1 text-2xl font-semibold text-white">{stats.total_users}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#171717] p-4">
              <p className="text-[11px] text-[#9b9b9b]">公開 / テストモデル</p>
              <p className="mt-1 text-2xl font-semibold text-white">
                {stats.public_models}
                <span className="ml-1.5 text-xs font-normal text-[#9b9b9b]">
                  / {stats.draft_models + stats.beta_models}
                </span>
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#171717] p-4">
              <p className="text-[11px] text-[#9b9b9b]">開催中イベント</p>
              <p className="mt-1 text-2xl font-semibold text-amber-300">
                {stats.active_events}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#171717] p-4">
              <p className="text-[11px] text-[#9b9b9b]">バックエンド状態</p>
              <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    backendOnline ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span>{backendOnline ? "本番API接続中" : "ローカルDB"}</span>
              </p>
            </div>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "models", label: "モデル・ファイル管理", icon: Cpu },
            { id: "api", label: "API・接続設定", icon: Server },
            { id: "events", label: "イベント設定", icon: Megaphone },
            { id: "features", label: "機能ON/OFF", icon: FlaskConical },
            { id: "users", label: "ユーザー管理", icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-white text-black"
                    : "border border-white/10 bg-[#171717] text-[#b4b4b4] hover:bg-[#2a2a2a] hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 1. モデル・ファイル管理タブ（ファイルアップはこの管理パネル専用） */}
        {activeTab === "models" && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-white/10 bg-[#171717] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    ファイルアップロード（オーナー専用）
                  </h2>
                  <p className="mt-0.5 text-xs text-[#9b9b9b]">
                    学習済み重み（.pt）・トークナイザー（.json）などのアップロードはここからのみ実行できます。
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-white/90">
                  <Upload className="h-4 w-4" />
                  ファイルをアップロード
                  <input
                    type="file"
                    accept=".pt,.json,.txt,.csv,.md"
                    onChange={handleUploadWeight}
                    className="hidden"
                  />
                </label>
              </div>
              {stats && (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[#d4d4d4]">
                  {stats.checkpoints.weights.map((f) => (
                    <span
                      key={f.filename}
                      className="rounded-lg border border-white/10 bg-[#242424] px-2.5 py-1"
                    >
                      {f.filename} ({f.size_mb} MB)
                    </span>
                  ))}
                  {stats.checkpoints.tokenizers.map((f) => (
                    <span
                      key={f.filename}
                      className="rounded-lg border border-white/10 bg-[#242424] px-2.5 py-1"
                    >
                      {f.filename}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateModel}
              className="rounded-2xl border border-white/10 bg-[#171717] p-5"
            >
              <h2 className="mb-3.5 flex items-center gap-2 text-sm font-semibold text-white">
                <Plus className="h-4 w-4" />
                新しいモデルを追加
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  value={newModel.model_key}
                  onChange={(e) => setNewModel({ ...newModel, model_key: e.target.value })}
                  placeholder="モデルID (例: astralia-2)"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <input
                  required
                  value={newModel.display_name}
                  onChange={(e) => setNewModel({ ...newModel, display_name: e.target.value })}
                  placeholder="表示名 (例: Astralia 2)"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <input
                  value={newModel.weight_filename}
                  onChange={(e) => setNewModel({ ...newModel, weight_filename: e.target.value })}
                  placeholder="重みファイル名 (.pt)"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white outline-none focus:border-white/30"
                />
                <select
                  value={newModel.category}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      category: e.target.value as "general" | "specialized",
                    })
                  }
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                >
                  <option value="general">汎用型</option>
                  <option value="specialized">特化型</option>
                </select>
                <select
                  value={newModel.required_plan_tier}
                  onChange={(e) =>
                    setNewModel({ ...newModel, required_plan_tier: Number(e.target.value) })
                  }
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                >
                  <option value={1}>利用プラン: FREE以上</option>
                  <option value={2}>利用プラン: PLUS以上</option>
                  <option value={3}>利用プラン: PRO以上</option>
                  <option value={4}>利用プラン: MAX限定</option>
                </select>
                <select
                  value={newModel.status}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      status: e.target.value as "DRAFT" | "BETA" | "PUBLIC",
                    })
                  }
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                >
                  <option value="DRAFT">DRAFT（オーナーのみ）</option>
                  <option value="BETA">BETA（イベント解放時）</option>
                  <option value="PUBLIC">PUBLIC（一般公開）</option>
                </select>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <input
                  value={newModel.description}
                  onChange={(e) => setNewModel({ ...newModel, description: e.target.value })}
                  placeholder="説明文"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white outline-none sm:col-span-2"
                />
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={newModel.base_credit_cost}
                  onChange={(e) =>
                    setNewModel({ ...newModel, base_credit_cost: Number(e.target.value) })
                  }
                  placeholder="消費クレジット"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white py-2 text-xs font-semibold text-black hover:bg-white/90"
                >
                  モデルを追加
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {models.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#171717] p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{m.display_name}</span>
                      <span className="text-[11px] text-[#8e8e8e]">({m.model_key})</span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-[#d4d4d4]">
                        {m.category === "general" ? "汎用型" : "特化型"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9b9b9b]">{m.description}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={m.required_plan_tier}
                      onChange={(e) =>
                        handleModelPatch(
                          m.id,
                          { required_plan_tier: Number(e.target.value) },
                          `${m.display_name} の必要プランを変更しました。`
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#242424] px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={1}>FREE〜</option>
                      <option value={2}>PLUS〜</option>
                      <option value={3}>PRO〜</option>
                      <option value={4}>MAX限定</option>
                    </select>

                    <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#242424] px-2 py-1 text-xs">
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        defaultValue={m.base_credit_cost}
                        onBlur={(e) => {
                          const val = Number(e.target.value);
                          if (!isNaN(val) && val !== m.base_credit_cost) {
                            handleModelPatch(
                              m.id,
                              { base_credit_cost: val },
                              `${m.display_name} の消費クレジットを ${val} cr に変更しました。`
                            );
                          }
                        }}
                        className="w-12 bg-transparent text-right text-white outline-none"
                      />
                      <span className="text-[10px] text-[#9b9b9b]">cr</span>
                    </div>

                    <div className="flex rounded-lg bg-[#242424] p-0.5">
                      {(["DRAFT", "BETA", "PUBLIC"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            handleModelPatch(
                              m.id,
                              { status: st },
                              `${m.display_name} を ${st} に変更しました。`
                            )
                          }
                          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                            m.status === st
                              ? st === "PUBLIC"
                                ? "bg-emerald-500 text-black"
                                : st === "BETA"
                                ? "bg-amber-400 text-black"
                                : "bg-white text-black"
                              : "text-[#9b9b9b] hover:text-white"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteModel(m.id, m.display_name)}
                      className="rounded-lg p-1.5 text-[#9b9b9b] hover:bg-rose-500/20 hover:text-rose-400"
                      title="削除"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. API・接続設定タブ（オーナー専用） */}
        {activeTab === "api" && (
          <form
            onSubmit={handleSaveApiSettings}
            className="space-y-4 rounded-2xl border border-white/10 bg-[#171717] p-5"
          >
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Server className="h-4 w-4 text-amber-400" />
                バックエンドAPI・認証コード設定（オーナー専用）
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9b9b9b]">
                Hugging Face Spaces（Supabase連携済み）のURLとAPIコードを設定します。全ユーザー共通で確実に本番DBへ繋ぐ場合は、Vercel の環境変数{" "}
                <code className="rounded bg-white/10 px-1 py-0.5 text-white">
                  NEXT_PUBLIC_API_URL
                </code>{" "}
                にも同じURLを設定してください。
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[#d4d4d4]">
                バックエンドAPI URL（Hugging Face Spaces）
              </label>
              <input
                type="url"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder="https://あなたの名前-astralia-api.hf.space"
                className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#d4d4d4]">
                <KeyRound className="h-3.5 w-3.5" />
                APIアクセスコード / シークレットキー（任意）
              </label>
              <input
                type="password"
                value={apiCodeInput}
                onChange={(e) => setApiCodeInput(e.target.value)}
                placeholder="バックエンドで保護キーを使う場合に入力"
                className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  setApiUrlInput("");
                  setApiCodeInput("");
                  setCustomApiBaseUrl("");
                  setAdminApiCode("");
                  setBackendOnline(false);
                  showNotice("API設定をクリアし、ローカルDBモードへ戻しました。");
                }}
                className="rounded-xl border border-white/10 bg-[#242424] px-4 py-2 text-xs text-[#b4b4b4] hover:text-white"
              >
                設定をクリア
              </button>

              <button
                type="submit"
                className="rounded-xl bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-white/90"
              >
                保存して接続確認
              </button>
            </div>
          </form>
        )}

        {/* 3. イベント設定タブ */}
        {activeTab === "events" && (
          <div className="space-y-5">
            <form
              onSubmit={handleCreateEvent}
              className="rounded-2xl border border-white/10 bg-[#171717] p-5"
            >
              <h2 className="mb-3.5 text-sm font-semibold text-white">新しいイベントを開始</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  placeholder="イベント名 (例: 全モデル無料開放祭)"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                />
                <input
                  required
                  value={newEvent.banner_text}
                  onChange={(e) => setNewEvent({ ...newEvent, banner_text: e.target.value })}
                  placeholder="バナー表示テキスト"
                  className="rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                />
                <div className="flex items-center gap-3 text-xs">
                  <label className="text-[#9b9b9b]">時間:</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={newEvent.hours}
                    onChange={(e) => setNewEvent({ ...newEvent, hours: Number(e.target.value) })}
                    className="w-20 rounded-xl border border-white/10 bg-[#242424] px-3 py-1.5 text-white"
                  />
                  <label className="text-[#9b9b9b]">消費倍率:</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={2}
                    value={newEvent.credit_multiplier}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, credit_multiplier: Number(e.target.value) })
                    }
                    className="w-20 rounded-xl border border-white/10 bg-[#242424] px-3 py-1.5 text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#d4d4d4]">
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={newEvent.unlock_all_public_models}
                      onChange={(e) =>
                        setNewEvent({
                          ...newEvent,
                          unlock_all_public_models: e.target.checked,
                        })
                      }
                    />
                    全公開モデルを無料開放
                  </label>
                  <label className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={newEvent.unlock_beta_models}
                      onChange={(e) =>
                        setNewEvent({ ...newEvent, unlock_beta_models: e.target.checked })
                      }
                    />
                    BETAモデル解放
                  </label>
                </div>
              </div>
              <button
                type="submit"
                className="mt-4 rounded-xl bg-white px-5 py-2 text-xs font-semibold text-black hover:bg-white/90"
              >
                イベントを開始
              </button>
            </form>

            <div className="space-y-2.5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#171717] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{ev.title}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                          ev.is_active
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-white/10 text-[#9b9b9b]"
                        }`}
                      >
                        {ev.is_active ? "開催中" : "停止中"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#d4d4d4]">{ev.banner_text}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateEvent(ev.id, { is_active: !ev.is_active });
                        await refreshAll();
                      }}
                      className="rounded-lg border border-white/10 bg-[#242424] px-3 py-1.5 text-xs text-white hover:bg-[#2f2f2f]"
                    >
                      {ev.is_active ? "停止" : "再開"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteEvent(ev.id);
                        await refreshAll();
                      }}
                      className="rounded-lg p-1.5 text-[#9b9b9b] hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. 機能ON/OFFタブ */}
        {activeTab === "features" && (
          <div className="space-y-2.5">
            {features.map((fl) => (
              <div
                key={fl.flag_key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#171717] p-4"
              >
                <div>
                  <h3 className="text-sm font-semibold text-white">{fl.label}</h3>
                  <p className="mt-0.5 text-xs text-[#9b9b9b]">{fl.description}</p>
                </div>
                <div className="flex rounded-lg bg-[#242424] p-0.5">
                  {(["OFF", "OWNER_ONLY", "ALL_USERS"] as const).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={async () => {
                        await adminUpdateFeature(fl.flag_key, vis);
                        showNotice(`${fl.label} を ${vis} に変更しました。`);
                        await refreshAll();
                      }}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-semibold transition ${
                        fl.visibility === vis
                          ? vis === "ALL_USERS"
                            ? "bg-emerald-500 text-black"
                            : vis === "OWNER_ONLY"
                            ? "bg-amber-400 text-black"
                            : "bg-white text-black"
                          : "text-[#9b9b9b] hover:text-white"
                      }`}
                    >
                      {vis === "OFF" ? "OFF" : vis === "OWNER_ONLY" ? "オーナー限定" : "全員公開"}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 5. ユーザー管理タブ */}
        {activeTab === "users" && (
          <div className="space-y-5">
            <form
              onSubmit={handleBroadcastCredits}
              className="rounded-2xl border border-white/10 bg-[#171717] p-5"
            >
              <h2 className="mb-3 text-sm font-semibold text-white">
                全ユーザーへクレジット一斉配布
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={1}
                  value={broadcastAmount}
                  onChange={(e) => setBroadcastAmount(Number(e.target.value))}
                  className="w-28 rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                />
                <input
                  value={broadcastReason}
                  onChange={(e) => setBroadcastReason(e.target.value)}
                  placeholder="配布理由"
                  className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-[#242424] px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-black hover:bg-white/90"
                >
                  全員に配布
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#171717] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {u.role === "OWNER" && <Crown className="h-4 w-4 text-amber-400" />}
                      <span className="text-sm font-semibold text-white">{u.username}</span>
                      <span className="text-xs text-[#9b9b9b]">{u.email}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#9b9b9b]">
                      {u.role} / {u.plan_name} /{" "}
                      {u.is_unlimited_credits ? "∞ 無限" : `${u.credits ?? 0} cr`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.plan_tier}
                      onChange={async (e) => {
                        await adminUpdateUser(u.id, { plan_tier: Number(e.target.value) });
                        showNotice(`${u.username} のプランを変更しました。`);
                        await refreshAll();
                      }}
                      className="rounded-lg border border-white/10 bg-[#242424] px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={1}>FREE</option>
                      <option value={2}>PLUS</option>
                      <option value={3}>PRO</option>
                      <option value={4}>MAX</option>
                    </select>

                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateUser(u.id, { add_credits: 100 });
                        showNotice(`${u.username} に +100 cr 付与しました。`);
                        await refreshAll();
                      }}
                      className="rounded-lg border border-white/15 bg-[#242424] px-2.5 py-1.5 text-xs text-white hover:bg-[#2f2f2f]"
                    >
                      +100 cr
                    </button>

                    {u.role !== "OWNER" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateUser(u.id, { is_banned: !u.is_banned });
                          await refreshAll();
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          u.is_banned
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-rose-500/20 text-rose-300"
                        }`}
                      >
                        {u.is_banned ? "停止解除" : "利用停止"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
