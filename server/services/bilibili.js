/**
 * B站热搜 / 热门抓取服务
 *
 * 数据源: B站公开 JSON API (无需鉴权)
 * 首选接口: https://api.bilibili.com/x/web-interface/wbi/search/square
 *            (返回 search trending 的 keyword 列表，即热搜)
 * 备用接口: https://api.bilibili.com/x/web-interface/popular
 *            (返回综合热门视频列表)
 * 请求频率限制: ≥ 60 秒/次
 */

const API_URL = 'https://api.bilibili.com/x/web-interface/wbi/search/square';
const API_URL_POPULAR = 'https://api.bilibili.com/x/web-interface/popular';

const REQUEST_HEADERS = {
  'User-Agent':
    'TrendRadar/0.1 (https://github.com; hot-trend aggregator for content creators; educational project)',
  Referer: 'https://www.bilibili.com/',
  Accept: 'application/json',
};

/**
 * @typedef {Object} BilibiliHotItem
 * @property {number}  rank
 * @property {string}  title
 * @property {number}  heat
 * @property {string}  url
 * @property {'up'|'down'|'stable'} trend
 * @property {boolean} [isNew]
 */

/**
 * 抓取 B 站热搜 / 热门 Top 10
 * 优先取 trending 关键词列表；数据太少时回退到综合热门
 * @returns {Promise<BilibiliHotItem[]>}
 */
export async function fetchBilibiliHot() {
  let items = await _fetchTrending();
  if (items.length === 0) {
    items = await _fetchPopular();
  }
  return items;
}

/**
 * 首选接口: 搜索广场 trending 关键词
 */
async function _fetchTrending() {
  let json;
  try {
    const params = new URLSearchParams({ limit: '10' });
    const resp = await fetch(`${API_URL}?${params}`, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(10_000),
    });

    if (!resp.ok) {
      throw new Error(
        `B站 trending 接口返回异常状态码 (${resp.status})`
      );
    }

    json = await resp.json();
  } catch (err) {
    if (err instanceof TypeError) {
      console.error(`[bilibili:trending] 网络请求失败: ${err.message}`);
      return [];
    }
    console.error(`[bilibili:trending] 抓取失败: ${err.message}`);
    return [];
  }

  // --- 字段解析说明 (trending 接口) ---
  // json.code                              → number 状态 (0 = 成功)
  // json.data.trending.list                → Array  热搜关键词列表
  //   [*].keyword                          → string 热搜词 (解析来源)
  //   [*].show_name                        → string 展示名 (备选 title)
  //   [*].word_type                        → number 词类型 (非必须)
  //   [*].is_new                           → bool   是否新上榜 (解析来源)
  //
  // 修改入口: 如果字段变更，优先检查 json.data.trending.list 的结构
  // ----------------------------------------------------------

  if (json?.code !== 0) {
    console.error(
      `[bilibili:trending] 接口返回 code=${json?.code}, message=${json?.message}`
    );
    return [];
  }

  const list = json?.data?.trending?.list;
  if (!Array.isArray(list)) {
    console.error(
      '[bilibili:trending] 字段结构已变更 (data.trending.list 不是数组)'
    );
    return [];
  }

  const validEntries = list.filter(
    (entry) => entry.keyword || entry.show_name
  );

  return validEntries.slice(0, 10).map((entry, idx) => {
    // 标题: entry.keyword || entry.show_name
    const title = String(entry.keyword ?? entry.show_name ?? '').trim();
    const keyword = encodeURIComponent(title);

    return {
      rank: idx + 1,
      title,
      heat: 0, // trending 接口不返回热度数值
      url: `https://search.bilibili.com/all?keyword=${keyword}`,
      trend: entry.is_new ? 'up' : 'stable',
      isNew: entry.is_new ?? false,
    };
  });
}

/**
 * 备用接口: 综合热门视频
 */
async function _fetchPopular() {
  let json;
  try {
    const params = new URLSearchParams({ pn: '1', ps: '10' });
    const resp = await fetch(`${API_URL_POPULAR}?${params}`, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(10_000),
    });

    if (!resp.ok) {
      throw new Error(
        `B站 popular 接口返回异常状态码 (${resp.status})`
      );
    }

    json = await resp.json();
  } catch (err) {
    if (err instanceof TypeError) {
      console.error(`[bilibili:popular] 网络请求失败: ${err.message}`);
      return [];
    }
    console.error(`[bilibili:popular] 抓取失败: ${err.message}`);
    return [];
  }

  // --- 字段解析说明 (popular 接口) ---
  // json.code                           → number  状态 (0 = 成功)
  // json.data.list                      → Array   热门视频列表
  //   [*].title                         → string  视频标题 (解析来源)
  //   [*].bvid                          → string  视频 BV 号 (构造跳转链接)
  //   [*].stat.view                     → number  播放量 (作为热度参考)
  //   [*].stat.reply                    → number  评论数 (备选热度)
  //
  // 修改入口: 如果字段变更, 检查 json.data.list 的结构
  // ----------------------------------------------------------

  if (json?.code !== 0) {
    console.error(
      `[bilibili:popular] 接口返回 code=${json?.code}, message=${json?.message}`
    );
    return [];
  }

  const list = json?.data?.list;
  if (!Array.isArray(list)) {
    console.error(
      '[bilibili:popular] 字段结构已变更 (data.list 不是数组)'
    );
    return [];
  }

  return list.slice(0, 10).map((entry, idx) => {
    const title = String(entry.title ?? '').trim();
    const bvid = entry.bvid ?? '';

    return {
      rank: idx + 1,
      title,
      heat: entry.stat?.view ?? 0,
      url: bvid ? `https://www.bilibili.com/video/${bvid}` : '',
      trend: 'stable',
    };
  });
}
