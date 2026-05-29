'use client';

import React, { useState, useEffect } from 'react';
import { AI_PROVIDERS } from '@/app/lib/constants';
import type { AIConfig } from '@/app/types';

interface Props {
  isOpen: boolean; onClose: () => void;
  onSave: (provider: AIConfig['provider'], apiKey: string, model: string) => void;
  defaultProvider?: AIConfig['provider']; defaultModel?: string;
}

const MODELS: Record<string, string[]> = {
  deepseek: ['deepseek-chat', 'deepseek-reasoner'],
  claude: ['claude-sonnet-4-20250514', 'claude-opus-4-20250514'],
  openrouter: ['deepseek/deepseek-chat', 'anthropic/claude-sonnet-4', 'openai/gpt-4o'],
};

const AIConfigModal: React.FC<Props> = ({ isOpen, onClose, onSave, defaultProvider = 'deepseek', defaultModel = 'deepseek-chat' }) => {
  const [provider, setProvider] = useState<AIConfig['provider']>(defaultProvider);
  const [model, setModel] = useState(defaultModel);
  const [apiKey, setApiKey] = useState('');

  useEffect(() => { if (isOpen) { setProvider(defaultProvider); setModel(defaultModel); setApiKey(''); } }, [isOpen, defaultProvider, defaultModel]);
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md mx-4 rounded-lg overflow-hidden" style={{ background: 'rgba(8,8,18,0.98)', border: '1px solid rgba(0,240,255,0.08)' }}>
        <div className="px-5 py-4 border-b border-white/5">
          <h3 className="text-sm font-bold text-[#00f0ff] font-mono tracking-wide">AI CONFIG</h3>
          <p className="text-[9px] text-gray-600 mt-1 font-mono">Key stored locally only</p>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="text-[9px] text-gray-500 tracking-[0.15em] block mb-2 font-mono">PROVIDER</label>
            <div className="grid grid-cols-3 gap-2">
              {AI_PROVIDERS.map(p => (
                <button key={p.id} type="button" onClick={() => { setProvider(p.id as AIConfig['provider']); setModel(MODELS[p.id]?.[0] ?? ''); }}
                  className={`px-3 py-2 rounded-lg text-[10px] font-mono border transition-all ${provider === p.id ? 'border-[#00f0ff]/40 bg-[#00f0ff]/10 text-[#00f0ff]' : 'border-white/5 text-gray-600 hover:border-white/10'}`}>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[9px] text-gray-500 tracking-[0.15em] block mb-2 font-mono">MODEL</label>
            <select value={model} onChange={e => setModel(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-[11px] font-mono bg-white/[0.02] border border-white/5 text-gray-200 outline-none focus:border-[#00f0ff]/30">
              {(MODELS[provider] ?? []).map(m => <option key={m} value={m} className="bg-gray-900">{m}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[9px] text-gray-500 tracking-[0.15em] block mb-2 font-mono">API KEY</label>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="sk-..."
              className="w-full px-3 py-2 rounded-lg text-[11px] font-mono bg-white/[0.02] border border-white/5 text-gray-200 placeholder-gray-700 outline-none focus:border-[#00f0ff]/30" />
          </div>
        </div>
        <div className="px-5 py-4 border-t border-white/5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-[10px] font-mono text-gray-600 hover:text-gray-400">CANCEL</button>
          <button type="button" onClick={() => { if (apiKey.trim()) onSave(provider, apiKey.trim(), model); }}
            disabled={!apiKey.trim()}
            className="px-4 py-2 rounded-lg text-[10px] font-mono bg-[#00f0ff]/10 border border-[#00f0ff]/20 text-[#00f0ff] hover:bg-[#00f0ff]/20 disabled:opacity-20 transition-all">SAVE</button>
        </div>
      </div>
    </div>
  );
};

export default AIConfigModal;
