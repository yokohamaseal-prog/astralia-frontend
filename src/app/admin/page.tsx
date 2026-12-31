"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Cpu,
  Crown,
  FlaskConical,
  Megaphone,
  Plus,
  RefreshCw,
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
  fetchMe,
} from "@/lib/api";
import {
  AIModelItem,
  AdminStats,
  EventItem,
  FeatureFlagItem,
  UserProfile,
} from "@/lib/types";

type AdminTab = "models" | "events" | "features" | "users";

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

  // 新規モデルフォーム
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

  // 新規イベントフォーム
  const [newEvent, setNewEvent] = useState({
    title: "",
    banner_text: "",
    description: "",
    unlock_all_public_models: true,
    unlock_beta_models: false,
    credit_multiplier: 0.5,
    hours: 24,
  });

  // 全体クレジット配布フォーム
  const [broadcastAmount, setBroadcastAmount] = useState(50);
  const [broadcastReason, setBroadcastReason] = useState("イベント記念ボーナス");

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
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

      const [st, md, ev, ft, us] = await Promise.all([
        adminFetchStats(),
        adminFetchModels(),
        adminFetchEvents(),
        adminFetchFeatures(),
        adminFetchUsers(),
      ]);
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
      showNotice("新しいモデルを追加しました！");
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "モデル追加に失敗しました");
    }
  }

  async function handleModelStatusChange(
    modelId: number,
    status: "DRAFT" | "BETA" | "PUBLIC"
  ) {
    try {
      await adminUpdateModel(modelId, { status });
      showNotice(`公開ステータスを ${status} に変更しました。`);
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
      showNotice(`${file.name} をアップロード中...`);
      const res = await adminUploadCheckpoint(file);
      showNotice(`アップロード完了: ${res.filename} (${res.size_mb} MB)`);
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
      showNotice("イベントを公開しました！");
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "イベント作成失敗");
    }
  }

  async function handleBroadcastCredits(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await adminBroadcastCredits(broadcastAmount, broadcastReason);
      showNotice(
        `${res.distributed_to_users}人に +${res.amount_each} クレジットを配布しました！`
      );
      await refreshAll();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : "配布に失敗しました");
    }
  }

  if (authorized === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#07080d] text-sm text-slate-400">
        オーナー権限を確認しています...
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#07080d] px-4 text-center">
        <Crown className="mb-3 h-10 w-10 text-amber-400" />
        <h1 className="text-xl font-bold text-white">オーナー専用エリア</h1>
        <p className="mt-2 text-xs text-slate-400">
          この管理画面は OWNER アカウントでログインしている場合のみ開けます。
        </p>
        <Link
          href="/"
          className="mt-5 rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-black hover:bg-slate-200"
        >
          チャットへ戻る
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#07080d] pb-16 text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#090b12]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="flex items-center gap-2 text-base font-extrabold text-white">
                <Crown className="h-4 w-4 text-amber-400" />
                <span className="rainbow-text">astralia</span> オーナー管理ダッシュボード
              </h1>
              <p className="text-[11px] text-slate-400">
                モデル追加＆テスト公開 / イベント開催 / 新機能ラボ / ユーザー＆プラン管理
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refreshAll}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold hover:bg-white/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            更新
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-6">
        {notice && (
          <div className="mb-5 rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-3 text-xs font-semibold text-cyan-200">
            {notice}
          </div>
        )}

        {/* 統計カード */}
        {stats && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="hud-panel rounded-2xl p-4">
              <p className="text-[11px] text-slate-400">登録ユーザー</p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {stats.total_users}
              </p>
            </div>
            <div className="hud-panel rounded-2xl p-4">
              <p className="text-[11px] text-slate-400">モデル数 (公開/実験)</p>
              <p className="mt-1 text-2xl font-extrabold text-fuchsia-300">
                {stats.total_models}
                <span className="ml-1.5 text-xs font-normal text-slate-400">
                  ({stats.public_models} / {stats.draft_models + stats.beta_models})
                </span>
              </p>
            </div>
            <div className="hud-panel rounded-2xl p-4">
              <p className="text-[11px] text-slate-400">開催中イベント</p>
              <p className="mt-1 text-2xl font-extrabold text-amber-300">
                {stats.active_events}
              </p>
            </div>
            <div className="hud-panel rounded-2xl p-4">
              <p className="text-[11px] text-slate-400">配置済み .pt 重み</p>
              <p className="mt-1 text-2xl font-extrabold text-cyan-300">
                {stats.checkpoints.weights.length}
              </p>
            </div>
          </div>
        )}

        {/* タブ切替 */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: "models", label: "モデル＆重み管理", icon: Cpu },
            { id: "events", label: "イベント開催", icon: Megaphone },
            { id: "features", label: "新機能ラボ", icon: FlaskConical },
            { id: "users", label: "ユーザー＆配布", icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-fuchsia-600 to-cyan-500 text-white"
                    : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 1. モデル＆重み管理タブ */}
        {activeTab === "models" && (
          <div className="space-y-6">
            {/* 重みファイルアップロード */}
            <div className="hud-panel rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-white">
                    学習済みAIファイル (.pt / .json) 直接アップロード
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Kaggle/Colabで学習させた新しいモデル重みをサーバーの checkpoints/ へ追加します。
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-black hover:bg-cyan-400">
                  <Upload className="h-4 w-4" />
                  ファイルを選択
                  <input
                    type="file"
                    accept=".pt,.json"
                    onChange={handleUploadWeight}
                    className="hidden"
                  />
                </label>
              </div>
              {stats && (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-300">
                  {stats.checkpoints.weights.map((f) => (
                    <span
                      key={f.filename}
                      className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1"
                    >
                      {f.filename} ({f.size_mb} MB)
                    </span>
                  ))}
                  {stats.checkpoints.tokenizers.map((f) => (
                    <span
                      key={f.filename}
                      className="rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1"
                    >
                      {f.filename}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 新モデル追加フォーム */}
            <form onSubmit={handleCreateModel} className="hud-panel rounded-2xl p-5">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-white">
                <Plus className="h-4 w-4 text-fuchsia-400" />
                新しいモデルを登録（まず DRAFT でオーナー試用→公開）
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  value={newModel.model_key}
                  onChange={(e) =>
                    setNewModel({ ...newModel, model_key: e.target.value })
                  }
                  placeholder="モデルID (例: astralia-2-alpha)"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <input
                  required
                  value={newModel.display_name}
                  onChange={(e) =>
                    setNewModel({ ...newModel, display_name: e.target.value })
                  }
                  placeholder="表示名 (例: Astralia 2 Alpha)"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <input
                  value={newModel.weight_filename}
                  onChange={(e) =>
                    setNewModel({ ...newModel, weight_filename: e.target.value })
                  }
                  placeholder="重みファイル名 (.pt)"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <select
                  value={newModel.category}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      category: e.target.value as "general" | "specialized",
                    })
                  }
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  <option value="general">汎用型 (General)</option>
                  <option value="specialized">特化型 (Specialized)</option>
                </select>
                <select
                  value={newModel.required_plan_tier}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      required_plan_tier: Number(e.target.value),
                    })
                  }
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  <option value={1}>プラン1: FREE</option>
                  <option value={2}>プラン2: PLUS</option>
                  <option value={3}>プラン3: PRO</option>
                  <option value={4}>プラン4: MAX</option>
                </select>
                <select
                  value={newModel.status}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      status: e.target.value as "DRAFT" | "BETA" | "PUBLIC",
                    })
                  }
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                >
                  <option value="DRAFT">DRAFT（オーナーのみ試用）</option>
                  <option value="BETA">BETA（イベント先行公開）</option>
                  <option value="PUBLIC">PUBLIC（一般公開）</option>
                </select>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <input
                  value={newModel.description}
                  onChange={(e) =>
                    setNewModel({ ...newModel, description: e.target.value })
                  }
                  placeholder="モデルの説明文"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white sm:col-span-2"
                />
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  value={newModel.base_credit_cost}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      base_credit_cost: Number(e.target.value),
                    })
                  }
                  placeholder="消費クレジット"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 py-2 text-xs font-bold text-white hover:brightness-110"
                >
                  モデルを追加
                </button>
              </div>
            </form>

            {/* モデル一覧 */}
            <div className="space-y-2.5">
              {models.map((m) => (
                <div
                  key={m.id}
                  className="hud-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {m.display_name}
                      </span>
                      <span className="text-[11px] text-slate-400">({m.model_key})</span>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px]">
                        {m.category === "general" ? "汎用型" : "特化型"}
                      </span>
                      <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        {m.required_plan_name}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{m.description}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      重み: {m.weight_filename} → 実読み込み:{" "}
                      {m.resolved_weight_file || "未配置"} / 消費: {m.base_credit_cost} cr
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {(["DRAFT", "BETA", "PUBLIC"] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleModelStatusChange(m.id, st)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                          m.status === st
                            ? st === "PUBLIC"
                              ? "bg-emerald-500 text-black"
                              : st === "BETA"
                              ? "bg-amber-400 text-black"
                              : "bg-fuchsia-500 text-white"
                            : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleDeleteModel(m.id, m.display_name)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 2. イベント開催タブ */}
        {activeTab === "events" && (
          <div className="space-y-6">
            <form onSubmit={handleCreateEvent} className="hud-panel rounded-2xl p-5">
              <h2 className="mb-4 text-sm font-bold text-white">
                新しいイベント・キャンペーンを開催
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  value={newEvent.title}
                  onChange={(e) =>
                    setNewEvent({ ...newEvent, title: e.target.value })
                  }
                  placeholder="イベント名 (例: Sereor 24時間無料開放祭)"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <input
                  required
                  value={newEvent.banner_text}
                  onChange={(e) =>
                    setNewEvent({ ...newEvent, banner_text: e.target.value })
                  }
                  placeholder="上部バナーに表示するメッセージ"
                  className="rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <div className="flex items-center gap-3 text-xs">
                  <label className="text-slate-400">開催時間(時間):</label>
                  <input
                    type="number"
                    min={1}
                    max={720}
                    value={newEvent.hours}
                    onChange={(e) =>
                      setNewEvent({ ...newEvent, hours: Number(e.target.value) })
                    }
                    className="w-24 rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 text-white"
                  />
                  <label className="text-slate-400">消費倍率:</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={2}
                    value={newEvent.credit_multiplier}
                    onChange={(e) =>
                      setNewEvent({
                        ...newEvent,
                        credit_multiplier: Number(e.target.value),
                      })
                    }
                    className="w-20 rounded-xl border border-white/10 bg-black/50 px-3 py-1.5 text-white"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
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
                        setNewEvent({
                          ...newEvent,
                          unlock_beta_models: e.target.checked,
                        })
                      }
                    />
                    BETAモデル先行解放
                  </label>
                </div>
              </div>
              <button
                type="submit"
                className="mt-4 rounded-xl bg-gradient-to-r from-amber-500 to-fuchsia-600 px-5 py-2 text-xs font-bold text-white hover:brightness-110"
              >
                今すぐイベントを開始する
              </button>
            </form>

            <div className="space-y-2.5">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="hud-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{ev.title}</span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                          ev.is_active
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-slate-600/30 text-slate-400"
                        }`}
                      >
                        {ev.is_active ? "有効" : "停止中"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{ev.banner_text}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      全公開開放: {ev.unlock_all_public_models ? "ON" : "OFF"} / BETA解放:{" "}
                      {ev.unlock_beta_models ? "ON" : "OFF"} / 消費倍率: ×
                      {ev.credit_multiplier}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateEvent(ev.id, { is_active: !ev.is_active });
                        await refreshAll();
                      }}
                      className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"
                    >
                      {ev.is_active ? "停止する" : "再開する"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteEvent(ev.id);
                        await refreshAll();
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. 新機能ラボタブ */}
        {activeTab === "features" && (
          <div className="space-y-3">
            {features.map((fl) => (
              <div
                key={fl.flag_key}
                className="hud-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-white">{fl.label}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">{fl.description}</p>
                  <p className="mt-1 font-mono text-[10px] text-slate-500">
                    key: {fl.flag_key}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(["OFF", "OWNER_ONLY", "ALL_USERS"] as const).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={async () => {
                        await adminUpdateFeature(fl.flag_key, vis);
                        showNotice(`${fl.label} を ${vis} に切り替えました。`);
                        await refreshAll();
                      }}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                        fl.visibility === vis
                          ? vis === "ALL_USERS"
                            ? "bg-emerald-500 text-black"
                            : vis === "OWNER_ONLY"
                            ? "bg-fuchsia-500 text-white"
                            : "bg-slate-600 text-white"
                          : "border border-white/10 bg-white/5 text-slate-400 hover:text-white"
                      }`}
                    >
                      {vis === "OFF"
                        ? "OFF"
                        : vis === "OWNER_ONLY"
                        ? "オーナー先行"
                        : "全ユーザー公開"}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4. ユーザー＆クレジット配布タブ */}
        {activeTab === "users" && (
          <div className="space-y-6">
            <form onSubmit={handleBroadcastCredits} className="hud-panel rounded-2xl p-5">
              <h2 className="mb-3 text-sm font-bold text-white">
                全一般ユーザーへクレジット一斉配布
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="number"
                  min={1}
                  value={broadcastAmount}
                  onChange={(e) => setBroadcastAmount(Number(e.target.value))}
                  className="w-28 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <input
                  value={broadcastReason}
                  onChange={(e) => setBroadcastReason(e.target.value)}
                  placeholder="配布理由"
                  className="min-w-[200px] flex-1 rounded-xl border border-white/10 bg-black/50 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-black hover:bg-emerald-400"
                >
                  全員に配布
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="hud-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {u.role === "OWNER" && (
                        <Crown className="h-4 w-4 text-amber-400" />
                      )}
                      <span className="text-sm font-bold text-white">
                        {u.username}
                      </span>
                      <span className="text-xs text-slate-400">{u.email}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      権限: {u.role} / プラン: {u.plan_name} (Lv.{u.plan_tier}) / 残高:{" "}
                      {u.is_unlimited_credits ? "∞ 無限" : `${u.credits} cr`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={u.plan_tier}
                      onChange={async (e) => {
                        await adminUpdateUser(u.id, {
                          plan_tier: Number(e.target.value),
                        });
                        showNotice(`${u.username} のプランを変更しました。`);
                        await refreshAll();
                      }}
                      className="rounded-lg border border-white/10 bg-black/60 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value={1}>1: FREE</option>
                      <option value={2}>2: PLUS</option>
                      <option value={3}>3: PRO</option>
                      <option value={4}>4: MAX</option>
                    </select>

                    <button
                      type="button"
                      onClick={async () => {
                        await adminUpdateUser(u.id, {
                          add_credits: 100,
                          reason: "オーナーボーナス +100",
                        });
                        showNotice(`${u.username} に +100 cr 付与しました。`);
                        await refreshAll();
                      }}
                      className="rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25"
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
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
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
