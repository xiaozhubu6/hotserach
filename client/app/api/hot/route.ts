import { NextResponse } from 'next/server';
import { fetchWeiboHot } from '@/app/api/_services/weibo';
import { fetchZhihuHot } from '@/app/api/_services/zhihu';
import { fetchBilibiliHot } from '@/app/api/_services/bilibili';

const PLATFORMS = {
  weibo: { name: '微博热搜', logo: '/logos/weibo.svg', fetcher: fetchWeiboHot },
  zhihu: { name: '知乎热榜', logo: '/logos/zhihu.svg', fetcher: fetchZhihuHot },
  bilibili: { name: 'B站热搜', logo: '/logos/bilibili.svg', fetcher: fetchBilibiliHot },
};

export async function GET() {
  const entries = Object.entries(PLATFORMS);
  const results = await Promise.allSettled(
    entries.map(async ([source, cfg]) => {
      const items = await cfg.fetcher();
      return { source, name: cfg.name, logo: cfg.logo, items };
    }),
  );

  const data = results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value;
    const [source, cfg] = entries[i];
    return { source, name: cfg.name, logo: cfg.logo, items: [], error: '数据获取失败，请稍后刷新' };
  });

  return NextResponse.json({
    success: true,
    updatedAt: new Date().toISOString(),
    data,
  });
}
