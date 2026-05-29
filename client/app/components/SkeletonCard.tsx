import React from 'react';

const SkeletonCard: React.FC = () => (
  <div className="rounded-lg animate-pulse" style={{ background: 'rgba(8,8,18,0.6)', border: '1px solid rgba(0,240,255,0.05)' }}>
    <div className="flex items-center gap-2 px-4 py-3" style={{ borderLeft: '2px solid rgba(0,240,255,0.1)' }}>
      <div className="w-5 h-5 rounded bg-[#00f0ff]/5" />
      <div className="h-3 w-20 rounded bg-[#00f0ff]/5" />
    </div>
    {Array.from({ length: 10 }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 px-4 py-2.5">
        <div className="w-5 h-5 rounded bg-[#00f0ff]/5" />
        <div className="flex-1 h-3 rounded bg-[#00f0ff]/5" />
        <div className="w-12 h-3 rounded bg-[#00f0ff]/5" />
      </div>
    ))}
  </div>
);

export default React.memo(SkeletonCard);
