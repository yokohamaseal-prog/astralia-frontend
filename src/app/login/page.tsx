"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Crown, Sparkles, ArrowLeft, Server } from "lucide-react";
import {
  getApiBaseUrl,
  loginUser,
  registerUser,
  setAuthToken,
  setCustomApiBaseUrl,
} from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ownerNotice, setOwnerNotice] = useState(false);

  const [showServerBox, setShowServerBox] = useState(false);
  const [apiUrlInput, setApiUrlInput] = useState(() => getApiBaseUrl());

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "register") {
        const res = await registerUser({ username, email, password });
        setAuthToken(res.access_token);
        if (res.is_owner_assigned) {
          setOwnerNotice(true);
          setTimeout(() => router.push("/"), 1500);
          return;
        }
        router.push("/");
      } else {
        const res = await loginUser({ identifier, password });
        setAuthToken(res.access_token);
        router.push("/");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "認証に失敗しました。");
    } finally {
      setLoading(false);
    }
  }

  function handleSaveApiUrl() {
    setCustomApiBaseUrl(apiUrlInput);
    setShowServerBox(false);
    setError(null);
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#07080d] px-4 py-10">
      <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-fuchsia-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-80 w-80 rounded-full bg-cyan-500/15 blur-[110px]" />

      <div className="relative w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            チャットへ戻る
          </Link>
          <button
            type="button"
            onClick={() => setShowServerBox((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            <Server className="h-3.5 w-3.5" />
            接続先API
          </button>
        </div>

        {showServerBox && (
          <div className="hud-panel mb-4 rounded-2xl p-4 text-xs">
            <p className="mb-2 font-semibold text-slate-200">
              バックエンドURL（Hugging Face Spaces）
            </p>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://あなたの名前-astralia-backend.hf.space"
              className="mb-2 w-full rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-slate-100 outline-none focus:border-cyan-400"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomApiBaseUrl("");
                  setApiUrlInput(getApiBaseUrl());
                }}
                className="rounded-lg px-3 py-1.5 text-slate-400 hover:text-white"
              >
                初期値に戻す
              </button>
              <button
                type="button"
                onClick={handleSaveApiUrl}
                className="rounded-lg bg-cyan-500 px-3 py-1.5 font-semibold text-black hover:bg-cyan-400"
              >
                保存
              </button>
            </div>
          </div>
        )}

        <div className="rainbow-border rounded-3xl p-[1px]">
          <div className="rounded-3xl bg-[#0c0e17] p-7">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-500 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/30">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <h1 className="rainbow-text text-2xl font-extrabold tracking-tight">
                astralia
              </h1>
              <p className="mt-1 text-xs text-slate-400">
                完全自作AIプラットフォーム・Astralia 1 シリーズ
              </p>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/40 p-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`rounded-lg py-2 font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                ログイン
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setError(null);
                }}
                className={`rounded-lg py-2 font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-black"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                新規登録
              </button>
            </div>

            {mode === "register" && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                <Crown className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  1番最初に新規登録したアカウントは自動的に{" "}
                  <strong>OWNER（全権限・MAXプラン・無限クレジット）</strong>{" "}
                  になります。
                </span>
              </div>
            )}

            {ownerNotice && (
              <div className="mb-4 rounded-xl border border-emerald-400/40 bg-emerald-500/15 p-3 text-center text-sm font-bold text-emerald-300">
                👑 初回登録完了！OWNER権限と無限クレジットが付与されました！
              </div>
            )}

            {error && (
              <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      ユーザー名
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={32}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="例: astralia_founder"
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      メールアドレス
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-400"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    ユーザー名 または メールアドレス
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="ユーザー名またはメール"
                    className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  パスワード（6文字以上）
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white outline-none focus:border-fuchsia-400"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-gradient-to-r from-fuchsia-600 via-purple-600 to-cyan-500 py-3 text-sm font-bold text-white shadow-lg shadow-purple-500/25 transition hover:brightness-110 disabled:opacity-50"
              >
                {loading
                  ? "通信中..."
                  : mode === "register"
                  ? "アカウントを作成する"
                  : "astraliaにログイン"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
