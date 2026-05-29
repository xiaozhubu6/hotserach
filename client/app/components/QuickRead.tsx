'use client';

import React from 'react';

interface Props {
  title: string; source: string; url: string; summary: string | null;
  isOpen: boolean; isLoading: boolean;
  onClose: () => void; onGenerateSummary: () => void;
}

const QuickRead: React.FC<Props> = ({ title, source, url, summary, isOpen, isLoading, onClose, onGenerateSummary }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 rounded-lg overflow-hidden" style={{
        background: 'rgba(8,8,18,0.96)', border: '1px solid rgba(0,240,255,0.08)',
      }}>
        <div className="px-5 py-4 border-b border-white/5 flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-semibold text-gray-200 leading-snug">{title}</h2>
            <p className="text-[9px] text-gray-600 mt-1 font-mono">
              {source}{url && <a href={url} target="_blank" rel="noopener noreferrer" className="ml-2 text-[#00f0ff]/50 hover:text-[#00f0ff]">原文 ↗</a>}
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-gray-600 hover:text-gray-300">✕</button>
        </div>
        <div className="px-5 py-5">
          {!summary && !isLoading && (
            <div className="text-center py-6">
              <button type="button" onClick={onGenerateSummary}
                className="px-5 py-2.5 rounded-lg text-xs font-medium bg-[#00f0ff]/10 border border-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/20 transition-all">
                ✨ 生成摘要
              </button>
            </div>
          )}
          {isLoading && <div className="py-6 space-y-2">{[0.9,0.7,0.85,0.5].map((w,i) => <div key={i} className="h-3 rounded bg-[#00f0ff]/5 animate-pulse" style={{width:`${w*100}%`}} />)}</div>}
          {summary && !isLoading && (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[9px] font-bold text-[#00f0ff] bg-[#00f0ff]/10 px-2 py-0.5 rounded font-mono">AI 速读</span>
              </div>
              <p className="text-[12px] text-gray-400 leading-relaxed">{summary}</p>
              <button type="button" onClick={onGenerateSummary} disabled={isLoading}
                className="mt-4 text-[9px] text-[#00f0ff]/50 hover:text-[#00f0ff] font-mono transition-colors">重新生成</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuickRead;
