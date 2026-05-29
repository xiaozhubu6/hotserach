import React from 'react';
import type { HotPlatform as HotPlatformT } from '@/app/types';
import HotItemRow from './HotItem';
import { PLATFORMS } from '@/app/lib/constants';

interface Props {
  platform: HotPlatformT;
  onItemClick: (title: string, source: string, url: string) => void;
}

const PlatformCard: React.FC<Props> = ({ platform, onItemClick }) => {
  const cfg = PLATFORMS.find(p => p.source === platform.source);
  const accent = cfg?.color ?? '#00f0ff';
  const isErr = !!platform.error && platform.items.length === 0;
  const up = platform.items.filter(i => i.trend === 'up').length;
  const nw = platform.items.filter(i => i.isNew).length;

  return (
    <section className="cyber-card relative rounded-lg overflow-hidden" style={{
      background: 'rgba(8,8,18,0.8)',
      border: `1px solid ${accent}20`,
      boxShadow: `0 0 12px ${accent}08, inset 0 0 20px ${accent}03`,
    }}>
      {/* 顶部发光边 */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accent}40, transparent)` }} />

      <div className="flex items-center gap-2 px-4 py-3" style={{ borderLeft: `2px solid ${accent}` }}>
        <div className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold text-white" style={{ backgroundColor: accent }}>
          {platform.name[0]}
        </div>
        <h3 className="text-[11px] font-semibold text-gray-300 tracking-wide">{platform.name}</h3>
        {!isErr && (
          <span className="ml-auto flex items-center gap-2 text-[9px] font-mono">
            {nw > 0 && <span className="text-rose-400 bg-rose-400/10 px-1 py-0.5 rounded">+{nw}</span>}
            {up > 0 && <span className="text-amber-400/60">{up}↑</span>}
          </span>
        )}
      </div>

      {isErr ? (
        <div className="flex flex-col items-center justify-center h-32 text-gray-700 text-[10px] font-mono">
          SIGNAL LOST
        </div>
      ) : (
        <ol>
          {platform.items.map(item => (
            <HotItemRow
              key={`${platform.source}-${item.rank}`}
              item={item}
              onClick={() => onItemClick(item.title, platform.source, item.url)}
              accent={accent}
            />
          ))}
        </ol>
      )}
    </section>
  );
};

export default React.memo(PlatformCard);
