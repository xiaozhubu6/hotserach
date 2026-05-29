'use client';

import React, { useState, useEffect } from 'react';
import type { AIConfig } from '@/app/types';
import { getItem } from '@/app/lib/storage';
import { STORAGE_KEYS } from '@/app/lib/constants';
import AIConfigModal from './AIConfigModal';

interface Props {
  insightText: string | null; isLoading: boolean; error: string | null; hasConfig: boolean;
  onSaveConfig: (provider: AIConfig['provider'], apiKey: string, model: string) => void;
  onGenerateInsight: () => void;
}

const AIInsight: React.FC<Props> = ({ insightText, isLoading, error, hasConfig, onSaveConfig, onGenerateInsight }) => {
  const [showConfig, setShowConfig] = useState(false);
  const [now, setNow] = useState('');

  useEffect(() => {
    const fmt = () => {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
    };
    setNow(fmt());
    const t = setInterval(() => setNow(fmt()), 30_000);
    return () => clearInterval(t);
  }, []);

  const existingConfig = (() => {
    const raw = getItem<{ provider: string; model: string }>(STORAGE_KEYS.AI_CONFIG);
    return raw ? { provider: raw.provider as AIConfig['provider'], model: raw.model } : null;
  })();

  return (
    <>
      <div className="relative rounded-lg p-5" style={{
        background: 'rgba(8,8,18,0.7)',
        border: '1px solid rgba(0,240,255,0.08)',
        boxShadow: '0 0 20px rgba(0,240,255,0.03), inset 0 0 40px rgba(0,240,255,0.01)',
      }}>
        {/* 顶部 */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-5 bg-[#00f0ff] rounded-full shadow-[0_0_8px_rgba(0,240,255,0.6)]" />
              <h3 className="text-[11px] font-bold text-[#00f0ff] tracking-[0.15em] font-mono">BRIEFING</h3>
            </div>
            {now && <span className="text-[9px] text-gray-700 font-mono">截至 {now}</span>}
          </div>
          <div className="flex gap-1.5">
            {!hasConfig && (
              <button type="button" onClick={() => setShowConfig(true)}
                className="text-[9px] font-mono px-2.5 py-1.5 rounded border border-[#00f0ff]/20 text-[#00f0ff]/70 hover:bg-[#00f0ff]/10 transition-all">
                CONFIG
              </button>
            )}
            {hasConfig && (
              <>
                <button type="button" onClick={() => setShowConfig(true)}
                  className="text-[9px] font-mono px-2 py-1.5 rounded text-gray-600 hover:text-gray-400 transition-all">KEY</button>
                <button type="button" onClick={onGenerateInsight} disabled={isLoading}
                  className="text-[9px] font-mono px-2.5 py-1.5 rounded border border-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/10 disabled:opacity-20 transition-all">
                  {isLoading ? '...' : 'GENERATE'}
                </button>
              </>
            )}
          </div>
        </div>

        {error && <p className="text-[10px] text-rose-400/80 mb-3 font-mono">⚠ {error}</p>}
        {!hasConfig && !error && <p className="text-[11px] text-gray-700 font-mono">配置 API Key 以生成简报</p>}
        {isLoading && (
          <div className="space-y-1.5">
            {[0.8,1,0.6,0.9,0.5].map((w,i) => <div key={i} className="h-3 rounded bg-[#00f0ff]/5 animate-pulse" style={{width:`${w*100}%`}} />)}
          </div>
        )}
        {insightText && !isLoading && (
          <div>
            <p className="text-[12px] text-gray-400 leading-relaxed">{insightText}</p>
            <div className="flex items-center gap-3 mt-3">
              <span className="text-[9px] text-gray-700 font-mono">AI · 3 PLATFORMS</span>
              <button type="button" onClick={onGenerateInsight} disabled={isLoading}
                className="text-[9px] text-[#00f0ff]/50 hover:text-[#00f0ff] font-mono transition-colors">REGEN</button>
            </div>
          </div>
        )}
      </div>

      <AIConfigModal isOpen={showConfig} onClose={() => setShowConfig(false)}
        onSave={(a,b,c) => { onSaveConfig(a,b,c); setShowConfig(false); }}
        defaultProvider={existingConfig?.provider ?? 'deepseek'} defaultModel={existingConfig?.model ?? 'deepseek-chat'} />
    </>
  );
};

export default AIInsight;
