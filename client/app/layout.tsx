import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '热点雷达 - 一屏掌握全网热点',
  description:
    '多平台热搜聚合 + AI 选题工作台。一屏聚合微博、知乎、B站等平台热搜，AI 帮你看热点、选选题、生成文案。',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
