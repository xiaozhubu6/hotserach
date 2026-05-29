import { NextRequest, NextResponse } from 'next/server';
import { fetchWeiboHot } from '@/app/api/_services/weibo';
import { fetchZhihuHot } from '@/app/api/_services/zhihu';
import { fetchBilibiliHot } from '@/app/api/_services/bilibili';

const PLATFORMS: Record<string, { name: string; logo: string; fetcher: () => Promise<unknown[]> }> = {
  weibo: { name: '微博热搜', logo: '/logos/weibo.svg', fetcher: fetchWeiboHot },
  zhihu: { name: '知乎热榜', logo: '/logos/zhihu.svg', fetcher: fetchZhihuHot },
  bilibili: { name: 'B站热搜', logo: '/logos/bilibili.svg', fetcher: fetchBilibiliHot },
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ source: string }> }) {
  const { source } = await params;
  const cfg = PLATFORMS[source];

  if (!cfg) {
    return NextResponse.json(
      { success: false, error: `Invalid source. Allowed: ${Object.keys(PLATFORMS).join(', ')}` },
      { status: 400 },
    );
  }

  try {
    const items = await cfg.fetcher();
    return NextResponse.json({
      success: true,
      updatedAt: new Date().toISOString(),
      data: [{ source, name: cfg.name, logo: cfg.logo, items }],
    });
  } catch {
    return NextResponse.json({
      success: true,
      updatedAt: new Date().toISOString(),
      data: [{ source, name: cfg.name, logo: cfg.logo, items: [], error: '数据获取失败，请稍后刷新' }],
    });
  }
}
