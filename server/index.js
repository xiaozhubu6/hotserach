/**
 * 热点雷达 - 多平台热搜数据聚合服务
 *
 * 纯 Node.js 内置模块实现，零外部依赖。
 * 并行抓取 3 个平台，单平台失败不影响其他。
 *
 * 路由:
 *   GET /api/hot          → 聚合全部平台 (并行)
 *   GET /api/hot/:source   → 指定平台
 *   GET /health            → 健康检查
 */

import http from 'node:http';
import { fetchWeiboHot } from './services/weibo.js';
import { fetchZhihuHot } from './services/zhihu.js';
import { fetchBilibiliHot } from './services/bilibili.js';

const PORT = process.env.PORT || 8000;
const ALLOWED_ORIGINS =
  process.env.CORS_ORIGIN || 'http://localhost:3000,https://trend-radar.netlify.app';

const PLATFORMS = {
  weibo: { name: '微博热搜', logo: '/logos/weibo.svg', fetcher: fetchWeiboHot },
  zhihu: { name: '知乎热榜', logo: '/logos/zhihu.svg', fetcher: fetchZhihuHot },
  bilibili: { name: 'B站热搜', logo: '/logos/bilibili.svg', fetcher: fetchBilibiliHot },
};

// --- 路由分发 ---

const server = http.createServer(async (req, res) => {
  // CORS
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.split(',').some((o) => o.trim() === origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host}`);

  // GET /health
  if (req.method === 'GET' && url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', uptime: process.uptime() }));
    return;
  }

  // GET /api/hot
  if (req.method === 'GET' && url.pathname === '/api/hot') {
    await handleHotAggregate(res);
    return;
  }

  // GET /api/hot/:source
  const hotMatch = url.pathname.match(/^\/api\/hot\/(\w+)$/);
  if (req.method === 'GET' && hotMatch) {
    await handleHotSingle(res, hotMatch[1]);
    return;
  }

  // GET /api/fetch-content?url=... — 抓取网页纯文本（给 AI 速读用）
  if (req.method === 'GET' && url.pathname === '/api/fetch-content') {
    const targetUrl = url.searchParams.get('url');
    if (!targetUrl) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: 'Missing url parameter' }));
      return;
    }
    await handleFetchContent(res, targetUrl);
    return;
  }

  // 404
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ success: false, error: 'Not Found' }));
});

// --- 请求处理 ---

/**
 * GET /api/hot — 聚合全部平台
 */
async function handleHotAggregate(res) {
  const entries = Object.entries(PLATFORMS);
  const results = await Promise.allSettled(
    entries.map(async ([source, cfg]) => {
      const items = await cfg.fetcher();
      return { source, name: cfg.name, logo: cfg.logo, items };
    }),
  );

  const data = results.map((r, i) => {
    if (r.status === 'fulfilled') return r.value;
    // 单平台失败不影响其他
    const [source, cfg] = entries[i];
    return {
      source,
      name: cfg.name,
      logo: cfg.logo,
      items: [],
      error: '数据获取失败，请稍后刷新',
    };
  });

  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(
    JSON.stringify({
      success: true,
      updatedAt: new Date().toISOString(),
      data,
    }),
  );
}

/**
 * GET /api/hot/:source — 单平台
 */
async function handleHotSingle(res, source) {
  const cfg = PLATFORMS[source];
  if (!cfg) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: false,
        error: `Invalid source. Allowed: ${Object.keys(PLATFORMS).join(', ')}`,
      }),
    );
    return;
  }

  try {
    const items = await cfg.fetcher();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: true,
        updatedAt: new Date().toISOString(),
        data: [{ source, name: cfg.name, logo: cfg.logo, items }],
      }),
    );
  } catch (err) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        success: true,
        updatedAt: new Date().toISOString(),
        data: [
          {
            source,
            name: cfg.name,
            logo: cfg.logo,
            items: [],
            error: '数据获取失败，请稍后刷新',
          },
        ],
      }),
    );
  }
}

/**
 * GET /api/fetch-content?url=... — 抓取网页纯文本
 * 用于 AI 速读：先拿原文内容，再让 AI 基于真实内容做摘要
 */
async function handleFetchContent(res, targetUrl) {
  try {
    const hdrs = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    };

    const resp = await fetch(targetUrl, { headers: hdrs,
      signal: AbortSignal.timeout(8_000),
    });

    if (!resp.ok) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: `页面请求失败 (${resp.status})` }));
      return;
    }

    const html = await resp.text();

    // 智能提取正文 — 按平台分策略
    let text = '';

    if (targetUrl.includes('weibo.com')) {
      // 微博：两个渠道 — 先用移动端接口拿到帖子内容，失败再用页面去标签
      const qMatch = targetUrl.match(/[?&]q=([^&]+)/);
      const query = qMatch ? decodeURIComponent(qMatch[1]) : '';
      if (query) {
        // 渠道1：m.weibo.cn 搜索接口
        try {
          const mApiUrl = `https://m.weibo.cn/api/container/getIndex?containerid=100103type%3D1%26q%3D${encodeURIComponent(query)}&page=1`;
          const mResp = await fetch(mApiUrl, {
            headers: {
              ...hdrs,
              'Referer': 'https://m.weibo.cn/',
              'X-Requested-With': 'XMLHttpRequest',
            },
            signal: AbortSignal.timeout(8000),
          });
          if (mResp.ok) {
            const mJson = await mResp.json();
            const cards = mJson?.data?.cards || [];
            const posts = [];
            for (const card of cards) {
              const blog = card?.mblog;
              if (!blog) continue;
              const rawText = blog.text || blog.text_raw || '';
              const cleanText = rawText.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
              if (cleanText.length > 20) posts.push(cleanText);
              if (posts.length >= 8) break;
            }
            text = posts.length > 0 ? posts.join('\n---\n') : '';
          }
        } catch { /* 移动端 API 失败不阻塞 */ }

        // 渠道2：m.weibo.cn 搜索页 (服务端渲染，更稳定)
        if (!text || text.length < 30) {
          try {
            const mPageUrl = `https://m.weibo.cn/search?containerid=100103type%3D1%26q%3D${encodeURIComponent(query)}`;
            const mPageResp = await fetch(mPageUrl, {
              headers: { ...hdrs, 'Referer': 'https://m.weibo.cn/' },
              signal: AbortSignal.timeout(8000),
            });
            if (mPageResp.ok) {
              const mHtml = await mPageResp.text();
              // 从 script 标签中的 JSON 数据提取帖子
              const jsonMatch = mHtml.match(/<script[^>]*>window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\})<\/script>/);
              if (jsonMatch) {
                try {
                  const initState = JSON.parse(jsonMatch[1]);
                  const cardList = initState?.cards || initState?.cardlistInfo?.cards || [];
                  const posts = [];
                  // 递归找 cards
                  const extractCards = (obj) => {
                    if (!obj || typeof obj !== 'object') return;
                    if (Array.isArray(obj)) { obj.forEach(extractCards); return; }
                    if (obj.mblog?.text) {
                      const ct = obj.mblog.text.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
                      if (ct.length > 20) posts.push(ct);
                      if (posts.length >= 8) return;
                    }
                    Object.values(obj).forEach(extractCards);
                  };
                  extractCards(initState);
                  if (posts.length > 0) text = posts.join('\n---\n');
                } catch { /* JSON 解析失败 */ }
              }
            }
          } catch { /* m.weibo.cn 页面请求失败 */ }
        }
      }
      // 最终降级
      if (!text || text.trim().length < 20) text = _fallbackStrip(html);
    } else if (targetUrl.includes('bilibili.com')) {
      // B站：走搜索 API 拿结构化数据
      const qMatch = targetUrl.match(/[?&]keyword=([^&]+)/);
      const query = qMatch ? decodeURIComponent(qMatch[1]) : '';
      if (query) {
        try {
          const apiUrl = `https://api.bilibili.com/x/web-interface/search/all/v2?keyword=${encodeURIComponent(query)}&page=1`;
          const bResp = await fetch(apiUrl, { headers: hdrs, signal: AbortSignal.timeout(8000) });
          if (bResp.ok) {
            const bJson = await bResp.json();
            const results = [];
            // 遍历各类型结果（视频/专栏/动态）
            const resultTypes = bJson?.data?.result || [];
            for (const rt of resultTypes) {
              const list = rt?.data || [];
              for (const item of list.slice(0, 5)) {
                const t = (item.title || item.name || '').replace(/<[^>]+>/g, '').trim();
                const d = (item.description || item.desc || '').replace(/<[^>]+>/g, '').trim();
                if (t.length > 3) results.push(d ? `${t} — ${d}` : t);
                if (results.length >= 10) break;
              }
              if (results.length >= 10) break;
            }
            text = results.length > 0 ? results.join('\n') : '';
          }
        } catch { /* API 失败降级 */ }
      }
      if (!text || text.trim().length < 20) text = _fallbackStrip(html);
    } else {
      // 通用：去除标签取前文
      text = _fallbackStrip(html);
    }

    // 如果提取不到任何有效内容
    if (!text || text.trim().length < 20) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: '无法从页面提取到有效正文内容' }));
      return;
    }

    text = text.trim().slice(0, 3000);

    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, text }));
  } catch (err) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: false, error: `抓取失败: ${err.message}` }));
  }
}

/** 通用 HTML 去标签提取纯文本 */
function _fallbackStrip(html) {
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

server.listen(PORT, () => {
  console.log(`[TrendRadar Server] running on http://localhost:${PORT}`);
  console.log(`[TrendRadar Server] platforms: ${Object.keys(PLATFORMS).join(', ')}`);
});
