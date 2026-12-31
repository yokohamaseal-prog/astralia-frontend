"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Crown, Server, Sparkles } from "lucide-react";
import {
  getApiBaseUrl,
  loginUser,
  registerUser,
  setAuthToken,
  setCustomApiBaseUrl,
} from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"register" | "login">("register");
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
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      if (mode === "register") {
        const res = await registerUser({
          username: username.trim(),
          email: email.trim(),
          password,
        });
        setAuthToken(res.access_token);
        if (res.is_owner_assigned) {
          setOwnerNotice(true);
          setTimeout(() => {
            router.push("/");
            router.refresh();
          }, 900);
          return;
        }
        router.push("/");
        router.refresh();
      } else {
        const res = await loginUser({
          identifier: identifier.trim(),
          password,
        });
        setAuthToken(res.access_token);
        router.push("/");
        router.refresh();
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
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#212121] px-4 py-10 text-[#ececec]">
      <div className="w-full max-w-[400px]">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-[#9b9b9b] transition hover:bg-white/5 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            チャットへ戻る
          </Link>
          <button
            type="button"
            onClick={() => setShowServerBox((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#2a2a2a] px-2.5 py-1 text-xs text-[#d4d4d4] hover:bg-[#333333]"
          >
            <Server className="h-3.5 w-3.5" />
            接続先API
          </button>
        </div>

        {showServerBox && (
          <div className="mb-4 rounded-2xl border border-white/10 bg-[#2a2a2a] p-4 text-xs">
            <p className="mb-2 font-medium text-white">
              バックエンドURL（未入力ならローカルDBで動作）
            </p>
            <input
              type="url"
              value={apiUrlInput}
              onChange={(e) => setApiUrlInput(e.target.value)}
              placeholder="https://あなたの名前-astralia-api.hf.space"
              className="mb-2.5 w-full rounded-xl border border-white/10 bg-[#1c1c1c] px-3 py-2 text-white outline-none focus:border-white/30"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomApiBaseUrl("");
                  setApiUrlInput("");
                  setShowServerBox(false);
                }}
                className="rounded-lg px-3 py-1.5 text-[#9b9b9b] hover:text-white"
              >
                ローカルに戻す
              </button>
              <button
                type="button"
                onClick={handleSaveApiUrl}
                className="rounded-lg bg-white px-3 py-1.5 font-semibold text-black hover:bg-white/90"
              >
                保存
              </button>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-white/10 bg-[#171717] p-7 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#2a2a2a]">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              {mode === "register" ? "アカウントを作成" : "おかえりなさい"}
            </h1>
            <p className="mt-1 text-xs text-[#9b9b9b]">astralia プラットフォーム</p>
          </div>

          <div className="mb-5 grid grid-cols-2 rounded-xl bg-[#242424] p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`rounded-lg py-2 transition ${
                mode === "register"
                  ? "bg-white text-black font-semibold"
                  : "text-[#9b9b9b] hover:text-white"
              }`}
            >
              新規登録
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`rounded-lg py-2 transition ${
                mode === "login"
                  ? "bg-white text-black font-semibold"
                  : "text-[#9b9b9b] hover:text-white"
              }`}
            >
              ログイン
            </button>
          </div>

          {mode === "register" && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
              <Crown className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                1人目の新規登録は自動で <strong>OWNER（管理パネル全権限・MAX・無限クレジット）</strong> になります。
              </span>
            </div>
          )}

          {ownerNotice && (
            <div className="mb-4 rounded-xl border border-emerald-400/35 bg-emerald-500/15 p-3 text-center text-xs font-semibold text-emerald-300">
              OWNERアカウントを作成しました！チャットへ移動します...
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" ? (
              <>
                <div>
                  <label className="mb-1 block text-xs text-[#b4b4b4]">ユーザー名</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={32}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="例: owner"
                    className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#b4b4b4]">メールアドレス</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="mb-1 block text-xs text-[#b4b4b4]">
                  ユーザー名 または メールアドレス
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="ユーザー名またはメール"
                  className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs text-[#b4b4b4]">パスワード（6文字以上）</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#242424] px-3.5 py-2.5 text-sm text-white outline-none focus:border-white/35"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-1 w-full rounded-xl bg-white py-3 text-sm font-semibold text-black transition hover:bg-white/90 disabled:opacity-50"
            >
              {loading
                ? "処理中..."
                : mode === "register"
                ? "アカウントを作成して開始"
                : "ログイン"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
