import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "astralia | 完全自作AIプラットフォーム",
  description: "Astralia 1 シリーズ・11段階思考エンジン搭載の独自AIプラットフォーム",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className="dark overflow-x-clip">
      <body className="min-h-[100dvh] w-full overflow-x-clip bg-[#212121] text-[#ececec] antialiased selection:bg-white/20">
        {children}
      </body>
    </html>
  );
}
