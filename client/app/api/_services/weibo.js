/**
 * 微博热搜抓取服务
 *
 * 数据源: 微博移动端 JSON 接口 (无需 cookie, 公开可读)
 * 接口地址: https://weibo.com/ajax/side/hotSearch
 * 请求频率限制: ≥ 60 秒/次 (遵守 robots.txt)
 */

const API_URL = 'https://weibo.com/ajax/side/hotSearch';

/** 移动端请求头，User-Agent 和 Referer 明确标识项目身份 */
const REQUEST_HEADERS = {
  'User-Agent':
    'TrendRadar/0.1 (https://github.com; hot-trend aggregator for content creators; educational project)',
  // 关键：必须带 Referer，否则接口可能拒绝
  Referer: 'https://weibo.com/',
  Accept: 'application/json, text/plain, */*',
};

/**
 * @typedef {Object} HotItem
 * @property {number} rank  - 排名
 * @property {string} title - 热搜词条
 * @property {number} heat  - 热度值
 * @property {string} url   - 微博搜索跳转链接
 * @property {'up'|'down'|'stable'} trend - 趋势
 * @property {boolean} [isNew] - 是否新上榜
 */

/**
 * 抓取微博热搜 Top 10
 * @returns {Promise<HotItem[]>}
 */
export async function fetchWeiboHot() {
  let json;
  try {
    const resp = await fetch(API_URL, {
      headers: REQUEST_HEADERS,
      signal: AbortSignal.timeout(10_000),
    });

    if (!resp.ok) {
      throw new Error(
        `微博接口返回异常状态码 (${resp.status}), 请检查接口是否需要更新 User-Agent 或 Referer`
      );
    }

    json = await resp.json();
  } catch (err) {
    if (err instanceof TypeError) {
      throw new Error(`微博接口网络请求失败: ${err.message}`);
    }
    throw err;
  }

  // --- 字段解析说明 ---
  // json.data.realtime           → Array  热搜实时榜
  //   [*].rank                   → number 排名 (微博返回的是 rank 字段)
  //   [*].word                   → string 热搜词条文字 (解析来源)
  //   [*].raw_hot                → number 原始热度值 (解析来源，部分条目为 num)
  //   [*].word_scheme            → string URL 编码的搜索词 (用于构造跳转链接)
  //   [*].icon_desc              → string 趋势标签 ("热" / "沸" / "新" 等)
  //   [*].is_new                 → string 是否新上榜 ("1" / "0")
  //   [*].note                   → string 副标题/标签 (如 "综艺"、"同城")
  //   [*].small_icon_desc        → string 小图标文字 (备选趋势标识)
  //
  // 修改入口：如果接口返回结构变化，调整 json.data.realtime 路径和以下字段映射即可
  // ----------------------------------------------------------

  if (json?.ok !== 1) {
    throw new Error(
      `微博接口返回异常 (ok=${json?.ok}), 请检查是否需要添加 Cookie 或更新接口参数`
    );
  }

  const list = json?.data?.realtime;
  if (!Array.isArray(list)) {
    throw new Error(
      '微博接口字段结构已变更 (json.data.realtime 不是数组)，请调整解析路径'
    );
  }

  return list.slice(0, 10).map((entry, idx) => {
    // 标题: entry.word                       ← 热搜词条原文
    const title = String(entry.word ?? '').trim();

    // 热度: entry.raw_hot || entry.num       ← 优先 raw_hot，备选 num
    const rawHeat = entry.raw_hot ?? entry.num ?? 0;
    const heat = typeof rawHeat === 'number' ? Math.round(rawHeat) : parseInt(rawHeat, 10) || 0;

    // URL: entry.word_scheme → 编码后拼搜索链接
    // word_scheme 是微博预编码的 url 片段，可能含 #、空格等特殊字符
    const rawScheme = entry.word_scheme || title;
    const scheme = encodeURIComponent(rawScheme);
    const url = `https://s.weibo.com/weibo?q=${scheme}`;

    // 趋势: entry.icon_desc                  ← "热"/"沸"→up, "新"→up+isNew, 其余→stable
    const iconDesc = entry.icon_desc ?? '';

    return {
      rank: idx + 1,  // 强制顺序编号，忽略微博可能返回的 rank: 0（置顶/异常条目）
      title,
      heat,
      url,
      trend: iconDesc === '热' || iconDesc === '沸' || iconDesc === '新' ? 'up' : 'stable',
      isNew: entry.is_new === '1' || iconDesc === '新',
    };
  });
}
