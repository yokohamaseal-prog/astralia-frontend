import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "astralia | 完全自作AIプラットフォーム",
  description: "Astralia 1 シリーズ・11段階思考エンジン搭載の独自AIプラットフォーム",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="dark">
      <body className="min-h-screen bg-[#07080d] text-slate-100 antialiased selection:bg-fuchsia-500/30">
        {children}
      </body>
    </html>
  );
}
