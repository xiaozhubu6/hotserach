import { NextRequest, NextResponse } from 'next/server';

function fallbackStrip(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<nav[^>]*>[\s\S]*?<\/nav>/gi, '')
    .replace(/<footer[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/&#\d+;/g, ' ')
    .replace(/\s{2,}/g, '\n')
    .trim();
}

export async function GET(req: NextRequest) {
  const targetUrl = req.nextUrl.searchParams.get('url');
  if (!targetUrl) {
    return NextResponse.json({ success: false, error: 'Missing url parameter' }, { status: 400 });
  }

  try {
    const hdrs: Record<string, string> = {
      'User-Agent':
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    };

    const resp = await fetch(targetUrl, {
      headers: hdrs,
      signal: AbortSignal.timeout(8000),
    });

    if (!resp.ok) {
      return NextResponse.json({ success: false, error: `页面请求失败 (${resp.status})` });
    }

    const html = await resp.text();
    let text = '';

    if (targetUrl.includes('bilibili.com')) {
      const qMatch = targetUrl.match(/[?&]keyword=([^&]+)/);
      const query = qMatch ? decodeURIComponent(qMatch[1]) : '';
      if (query) {
        try {
          const apiUrl = `https://api.bilibili.com/x/web-interface/search/all/v2?keyword=${encodeURIComponent(query)}&page=1`;
          const bResp = await fetch(apiUrl, { headers: hdrs, signal: AbortSignal.timeout(8000) });
          if (bResp.ok) {
            const bJson = await bResp.json();
            const results: string[] = [];
            const resultTypes = bJson?.data?.result || [];
            for (const rt of resultTypes) {
              for (const item of (rt?.data || []).slice(0, 5)) {
                const t = (item.title || item.name || '').replace(/<[^>]+>/g, '').trim();
                const d = (item.description || item.desc || '').replace(/<[^>]+>/g, '').trim();
                if (t.length > 3) results.push(d ? `${t} — ${d}` : t);
                if (results.length >= 10) break;
              }
              if (results.length >= 10) break;
            }
            text = results.length > 0 ? results.join('\n') : '';
          }
        } catch { /* ignore */ }
      }
      if (!text || text.trim().length < 20) text = fallbackStrip(html);
    } else {
      text = fallbackStrip(html);
    }

    if (!text || text.trim().length < 20) {
      return NextResponse.json({ success: false, error: '无法从页面提取到有效正文内容' });
    }

    return NextResponse.json({ success: true, text: text.trim().slice(0, 3000) });
  } catch (err) {
    return NextResponse.json({
      success: false,
      error: `抓取失败: ${err instanceof Error ? err.message : 'Unknown error'}`,
    });
  }
}
