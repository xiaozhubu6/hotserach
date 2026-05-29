/**
 * 知乎热榜抓取服务
 *
 * 数据源: 知乎公开 JSON API (无需鉴权)
 * 接口地址: https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total
 *           备选:    https://api.zhihu.com/topstory/hot-list
 * 请求频率限制: ≥ 60 秒/次
 */

const API_URL = 'https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total';
const API_URL_FALLBACK = 'https://api.zhihu.com/topstory/hot-list';

const REQUEST_HEADERS = {
  'User-Agent':
    'TrendRadar/0.1 (https://github.com; hot-trend aggregator for content creators; educational project)',
  Referer: 'https://www.zhihu.com/',
  Accept: 'application/json',
};

/**
 * @typedef {Object} ZhihuHotItem
 * @property {number} rank
 * @property {string} title
 * @property {number} heat
 * @property {string} url
 * @property {'up'|'down'|'stable'} trend
 */

/**
 * 抓取知乎热榜 Top 10
 * @returns {Promise<ZhihuHotItem[]>}
 */
export async function fetchZhihuHot() {
  let items = await _tryFetch(API_URL);
  if (items.length === 0) {
    items = await _tryFetch(API_URL_FALLBACK);
  }
  return items;
}

/**
 * 尝试从指定 URL 抓取
 */
async function _tryFetch(url) {
  let json;
  try {
    const resp = await fetch(url, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(10_000),
    });

    if (!resp.ok) {
      throw new Error(
        `知乎接口返回异常状态码 (${resp.status}), 请检查是否需要更新接口地址或添加 Cookie`
      );
    }

    json = await resp.json();
  } catch (err) {
    if (err instanceof TypeError) {
      console.error(`[zhihu] 网络请求失败: ${err.message}`);
      return [];
    }
    console.error(`[zhihu] 抓取失败: ${err.message}`);
    return [];
  }

  // --- 字段解析说明 (主接口) ---
  // json.data                       → Array   热榜列表 (直接是数组)
  //   [*].target.title              → string  热搜标题 (解析来源)
  //   [*].target.url                → string  跳转链接 (解析来源)
  //   [*].target.id                 → number  问题 ID (备选构造 URL)
  //   [*].detail_text               → string  热度文案 (如 "1000 万热度")
  //   [*].target.question.title     → string  备选标题 (部分条目结构不同)
  //
  // 修改入口: 如果接口结构变化，优先检查 json.data[*].target 的字段变化
  // ----------------------------------------------------------

  const list = json?.data;
  if (!Array.isArray(list)) {
    console.error(
      '[zhihu] 接口字段结构已变更 (json.data 不是数组)，请检查解析路径'
    );
    return [];
  }

  return list.slice(0, 10).map((entry, idx) => {
    // 标题: entry.target.title || entry.target.question.title
    const target = entry.target ?? entry.question ?? entry;
    const title = String(
      target.title ?? target.question?.title ?? ''
    ).trim();

    // URL: 提取问题 ID 构造 www 链接（API 返回的是 api.zhihu.com 的链接，不可直接访问）
    const questionId = target.id ?? '';
    const apiUrl = target.url ?? '';
    // 优先从 URL 中提取 ID: https://api.zhihu.com/questions/12345 → 12345
    const urlMatch = apiUrl.match(/\/questions?\/(\d+)/);
    const idFromUrl = urlMatch ? urlMatch[1] : '';
    const finalId = idFromUrl || String(questionId);
    const url = finalId
      ? `https://www.zhihu.com/question/${finalId}`
      : apiUrl.replace('api.zhihu.com', 'www.zhihu.com');

    // 热度: entry.detail_text → "1000 万热度" → 10000000
    const heat = _parseHeat(entry.detail_text ?? '');

    // 趋势: entry.children 有值表示正在上升 (多讨论)
    const children = entry.children ?? [];
    const trend = children.length > 0 ? 'up' : 'stable';

    return {
      rank: idx + 1,
      title,
      heat,
      url,
      trend,
    };
  });
}

/**
 * 解析知乎热度文本 → 数字
 * "1000 万热度" → 10000000
 * "1.5 亿热度" → 150000000
 * "6000 热度"   → 6000
 */
function _parseHeat(raw) {
  try {
    const cleaned = raw.replace(/热度|,/g, '').trim();
    if (cleaned.includes('亿')) {
      return Math.round(parseFloat(cleaned.replace('亿', '')) * 100_000_000);
    }
    if (cleaned.includes('万')) {
      return Math.round(parseFloat(cleaned.replace('万', '')) * 10_000);
    }
    return parseInt(cleaned, 10) || 0;
  } catch {
    return 0;
  }
}
