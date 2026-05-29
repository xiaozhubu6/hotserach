'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '@/app/hooks/useAIInsight';

interface Props {
  hasConfig: boolean; isOpen: boolean;
  onToggle: () => void; onChat: (m: ChatMessage[]) => Promise<string | null>;
}

const QS = ['今天有啥好玩的八卦？', '跨平台都在聊什么', '有没有值得追的热点'];

const ChatBot: React.FC<Props> = ({ hasConfig, isOpen, onToggle, onChat }) => {
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  const send = async (text?: string) => {
    const msg = (text ?? input).trim(); if (!msg || loading) return;
    const all = [...msgs, { role: 'user' as const, content: msg }];
    setMsgs(all); setInput(''); setLoading(true);
    const r = await onChat(all); if (r) setMsgs(p => [...p, { role: 'assistant', content: r }]);
    setLoading(false);
  };

  return (
    <>
      <button type="button" onClick={onToggle}
        className="fixed right-5 bottom-5 z-40 w-13 h-13 rounded flex items-center justify-center text-lg transition-all duration-300"
        style={{
          width: 52, height: 52,
          background: isOpen ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #00f0ff, #c350ff)',
          boxShadow: isOpen ? 'none' : '0 0 20px rgba(0,240,255,0.3)',
          transform: isOpen ? 'rotate(90deg)' : 'none',
        }}>
        {isOpen ? '✕' : '💬'}
      </button>

      {isOpen && (
        <div className="fixed right-5 bottom-20 z-50 w-[380px] max-w-[calc(100vw-2rem)] rounded-lg overflow-hidden flex flex-col"
          style={{ height: 460, background: 'rgba(4,4,12,0.96)', border: '1px solid rgba(0,240,255,0.08)', backdropFilter: 'blur(24px)' }}>
          <div className="px-4 py-3 border-b border-[#00f0ff]/10 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-gradient-to-br from-[#00f0ff] to-[#c350ff] flex items-center justify-center text-xs">💬</div>
            <div>
              <h3 className="text-[11px] font-bold text-[#00f0ff] tracking-wide font-mono">热点搭子</h3>
              <p className="text-[9px] text-gray-700 font-mono">聊热搜 · 聊八卦</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {msgs.length === 0 && (
              <div className="text-center py-10">
                <p className="text-xs text-gray-600 mb-3 font-mono">聊聊今天的热搜吧</p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  {QS.map(q => (
                    <button key={q} type="button" onClick={() => send(q)}
                      className="text-[9px] px-2.5 py-1.5 rounded-full border border-[#00f0ff]/10 text-gray-500 hover:text-[#00f0ff] hover:border-[#00f0ff]/30 transition-all">{q}</button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[82%] px-3 py-2 rounded-lg text-xs leading-relaxed ${m.role === 'user'
                  ? 'bg-[#00f0ff]/10 border border-[#00f0ff]/20 text-gray-200 rounded-br-sm'
                  : 'bg-white/[0.02] border border-white/5 text-gray-400 rounded-bl-sm'}`}>
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start"><div className="px-3 py-2 rounded-lg bg-white/[0.02] border border-white/5 rounded-bl-sm">
                <span className="flex gap-1">{[0,150,300].map(d => <span key={d} className="w-1 h-1 bg-[#00f0ff]/60 rounded-full animate-bounce" style={{animationDelay:`${d}ms`}} />)}</span>
              </div></div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="px-3 py-2.5 border-t border-[#00f0ff]/10 flex gap-2">
            <input type="text" value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              placeholder={hasConfig ? '聊聊热点...' : '请先配置 API Key'} disabled={!hasConfig || loading}
              className="flex-1 px-3 py-2 rounded-lg text-xs bg-white/[0.02] border border-white/5 text-gray-200 placeholder-gray-700 outline-none focus:border-[#00f0ff]/30 disabled:opacity-20 transition-all" />
            <button type="button" onClick={() => send()} disabled={!input.trim() || loading}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[#00f0ff]/10 border border-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/20 disabled:opacity-20 transition-all">发送</button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;
