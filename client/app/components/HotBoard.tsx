'use client';

import React from 'react';
import type { HotPlatform as HotPlatformT } from '@/app/types';
import PlatformCard from './PlatformCard';
import SkeletonCard from './SkeletonCard';

interface Props {
  platforms: HotPlatformT[] | null;
  isLoading: boolean;
  onItemClick: (title: string, source: string, url: string) => void;
}

const HotBoard: React.FC<Props> = ({ platforms, isLoading, onItemClick }) => {
  const cards = platforms ?? [];

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <span className="text-[10px] font-mono text-[#00f0ff] tracking-[0.2em]">SIGNALS</span>
        <div className="flex-1 h-px bg-gradient-to-r from-[#00f0ff]/20 to-transparent" />
        <span className="text-[9px] text-gray-700 font-mono">{cards.length} NODES</span>
      </div>

      {isLoading && cards.length === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <SkeletonCard key={i} />)}
        </div>
      )}

      {cards.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cards.map(p => <PlatformCard key={p.source} platform={p} onItemClick={onItemClick} />)}
        </div>
      )}

      {!isLoading && cards.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-gray-700">
          <p className="text-xs font-mono tracking-[0.2em]">NO SIGNAL</p>
        </div>
      )}
    </div>
  );
};

export default React.memo(HotBoard);
