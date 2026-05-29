import React from 'react';
import type { HotItem as HotItemType } from '@/app/types';

interface Props {
  item: HotItemType;
  onClick: () => void;
  accent?: string;
}

const RANK_STYLES: Record<number, string> = {
  1: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  2: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  3: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
};

const HotItemRow: React.FC<Props> = ({ item, onClick, accent = '#00f0ff' }) => {
  const hotDisplay =
    item.hot == null || item.hot < 0 ? '' :
    item.hot >= 1e8 ? `${(item.hot / 1e8).toFixed(1)}亿` :
    item.hot >= 1e4 ? `${(item.hot / 1e4).toFixed(0)}万` : String(item.hot);

  const isRising = item.trend === 'up';
  const rankStyle = RANK_STYLES[item.rank] ?? 'bg-white/5 text-gray-500 border-white/10';

  return (
    <li onClick={onClick}
      className="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-all duration-200 hover:bg-white/[0.02]"
      style={{ borderLeft: `2px solid ${isRising ? '#f59e0b40' : 'transparent'}` }}
    >
      <span className={`w-5 h-5 rounded text-[11px] font-bold flex items-center justify-center shrink-0 border ${rankStyle}`}>
        {item.rank}
      </span>
      <span className="flex-1 text-[13px] text-gray-400 truncate">
        <span className="group-hover/item:text-[#00f0ff] transition-colors">{item.title}</span>
        {item.isNew && <span className="ml-1.5 px-1.5 py-px text-[10px] font-bold text-rose-400 bg-rose-400/10 rounded-full">NEW</span>}
        {isRising && !item.isNew && <span className="ml-1 text-[10px] text-amber-400/70">↑</span>}
      </span>
      {hotDisplay && <span className="text-[10px] text-gray-700 font-mono shrink-0 w-14 text-right">{hotDisplay}</span>}
    </li>
  );
};

export default React.memo(HotItemRow);
