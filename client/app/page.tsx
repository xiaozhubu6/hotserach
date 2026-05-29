'use client';

import { useState, useCallback, useEffect } from 'react';
import type { AIConfig } from '@/app/types';
import { useHotData } from '@/app/hooks/useHotData';
import { useAIInsight } from '@/app/hooks/useAIInsight';
import HotBoard from '@/app/components/HotBoard';
import AIInsight from '@/app/components/AIInsight';
import QuickRead from '@/app/components/QuickRead';
import ChatBot from '@/app/components/ChatBot';
import SplashScreen from '@/app/components/SplashScreen';

export default function HomePage() {
  const [entered, setEntered] = useState(false);
  const { platforms, isLoading, updatedAt, refresh } = useHotData();
  const {
    insightText,
    isLoading: aiLoading,
    error: aiError,
    hasConfig,
    saveConfig,
    generateInsight,
    generateSummary,
    chat,
    updateHotContext,
    setError: setAIError,
  } = useAIInsight();

  const [chatOpen, setChatOpen] = useState(false);
  const [quickRead, setQuickRead] = useState<{ title: string; source: string; url: string } | null>(null);
  const [summary, setSummary] = useState<string | null>(null);

  useEffect(() => {
    if (platforms) {
      updateHotContext(platforms.flatMap((p) =>
        p.items.map((i) => ({ title: `${p.name} · ${i.title}`, url: i.url || '', source: p.source })),
      ));
    }
  }, [platforms, updateHotContext]);

  // 背景粒子动效
  useEffect(() => {
    if (!entered) return;
    const canvas = document.getElementById('bg-particles') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const ps = Array.from({ length: 50 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      s: Math.random() * 1.5 + 0.5,
    }));

    let id: number;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ps.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 240, 255, 0.15)'; ctx.fill();
      });
      id = requestAnimationFrame(draw);
    };
    draw();

    const onR = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    window.addEventListener('resize', onR);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', onR); };
  }, [entered]);

  const timeAgo = useCallback(() => {
    if (!updatedAt) return null;
    const d = (Date.now() - new Date(updatedAt).getTime()) / 1000;
    if (d < 60) return '刚刚';
    if (d < 3600) return `${Math.floor(d / 60)}m`;
    return `${Math.floor(d / 3600)}h`;
  }, [updatedAt]);

  const isLive = !isLoading && platforms && platforms.length > 0;

  const handleItemClick = useCallback((title: string, source: string, url: string) => {
    setQuickRead({ title, source, url }); setSummary(null);
  }, []);

  const handleSaveConfig = useCallback((provider: AIConfig['provider'], apiKey: string, model: string) => {
    saveConfig(provider, apiKey, model); setAIError(null);
  }, [saveConfig, setAIError]);

  const handleGenerateInsight = useCallback(async () => {
    await generateInsight(platforms?.flatMap(p => p.items.map(i => `[${p.name}] ${i.title}`)) ?? []);
  }, [platforms, generateInsight]);

  const handleGenerateSummary = useCallback(async () => {
    if (!quickRead) return;
    const result = await generateSummary(quickRead.title, quickRead.source, quickRead.url);
    if (result) setSummary(result);
  }, [quickRead, generateSummary]);

  return (
    <>
      {!entered && <SplashScreen onEnter={() => setEntered(true)} />}
      {entered && (
    <div className="relative min-h-screen text-gray-300 selection:bg-cyan-500/20">
      {/* 背景图片 */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          backgroundImage: `url('/background/bg2.webp')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          opacity: 0.35,
        }}
      />
      {/* 背景深色叠加层 */}
      <div className="fixed inset-0 z-0 pointer-events-none" style={{ background: 'rgba(2, 2, 12, 0.55)' }} />
      <canvas id="bg-particles" />
      <div className="scanline-overlay" />

      {/* ═══ Header ═══ */}
      <header className="relative z-30 border-b border-cyan-500/10 bg-black/50 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-[#00f0ff]/10 border border-[#00f0ff]/30 flex items-center justify-center text-sm neon-glow">
              ◆
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-widest text-gradient-cyber">TREND RADAR</h1>
              <p className="text-[9px] text-gray-600 tracking-[0.2em] font-mono">热点雷达</p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 ml-3 pl-3 border-l border-white/5">
              <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-[#00f0ff] animate-pulse-neon' : 'bg-gray-700'}`} />
              <span className="text-[9px] text-gray-500 font-mono">{isLive ? 'ONLINE' : 'IDLE'}</span>
              {timeAgo() && <span className="text-[9px] text-gray-700 font-mono">· {timeAgo()}</span>}
            </span>
          </div>
          <button
            type="button" onClick={() => refresh()} disabled={isLoading}
            className="text-[10px] font-mono px-3 py-1.5 rounded border border-white/5 text-gray-500 hover:text-[#00f0ff] hover:border-[#00f0ff]/20 disabled:opacity-30 transition-all"
          >
            {isLoading ? '...' : '⟳ REFRESH'}
          </button>
        </div>
      </header>

      {/* ═══ Main ═══ */}
      <main className="relative z-10 max-w-6xl mx-auto w-full px-6 py-8 space-y-8">
        <AIInsight
          insightText={insightText} isLoading={aiLoading} error={aiError}
          hasConfig={hasConfig()} onSaveConfig={handleSaveConfig} onGenerateInsight={handleGenerateInsight}
        />
        <HotBoard platforms={platforms} isLoading={isLoading} onItemClick={handleItemClick} />
      </main>

      {/* ═══ Footer ═══ */}
      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-[9px] text-gray-700 font-mono tracking-[0.15em]">
        TRENDRADAR · 数据来源于各平台公开榜单 · 非商用
      </footer>

      {quickRead && (
        <QuickRead
          title={quickRead.title} source={quickRead.source} url={quickRead.url}
          summary={summary} isOpen={!!quickRead} isLoading={aiLoading}
          onClose={() => setQuickRead(null)} onGenerateSummary={handleGenerateSummary}
        />
      )}
      <ChatBot hasConfig={hasConfig()} isOpen={chatOpen} onToggle={() => setChatOpen(v => !v)} onChat={chat} />
    </div>
      )}
    </>
  );
}
