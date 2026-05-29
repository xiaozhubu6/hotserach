"""知乎热榜抓取服务"""

import httpx
from typing import List

from app.models.schemas import HotItem

HEADERS = {
    "User-Agent": "TrendRadar/0.1 (https://github.com; multi-platform hot trend aggregator for creators; educational project)",
    "Accept": "application/json",
}

API_URL = "https://www.zhihu.com/api/v3/feed/topstory/hot-lists/total"
# 部分场景需要 cookie

API_URL_FALLBACK = "https://api.zhihu.com/topstory/hot-list"


async def fetch_zhihu() -> List[HotItem]:
    """抓取知乎热榜 Top 10"""
    items = await _try_fetch(API_URL)

    if not items:
        items = await _try_fetch(API_URL_FALLBACK)

    return items


async def _try_fetch(url: str) -> List[HotItem]:
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, headers={**HEADERS, "Referer": "https://www.zhihu.com/"})
            resp.raise_for_status()
            data = resp.json()

        raw_items = data.get("data", [])
        items: List[HotItem] = []

        for i, entry in enumerate(raw_items[:10]):
            target = entry.get("target", entry)
            title = target.get("title", target.get("question", {}).get("title", ""))
            item_url = target.get("url", f"https://www.zhihu.com/question/{target.get('id', '')}")
            hot_text = entry.get("detail_text", "0")
            hot = _parse_zhihu_hot(hot_text)

            items.append(HotItem(
                rank=i + 1,
                title=title,
                url=item_url,
                hot=hot,
                trend="stable",
            ))

        return items

    except Exception:
        return []


def _parse_zhihu_hot(raw: str) -> int:
    """解析知乎热度文本: '1000 万热度' -> 10000000"""
    try:
        num_str = raw.replace("热度", "").replace(",", "").strip()
        if "万" in num_str:
            return int(float(num_str.replace("万", "")) * 10000)
        if "亿" in num_str:
            return int(float(num_str.replace("亿", "")) * 100000000)
        return int(num_str)
    except (ValueError, TypeError):
        return 0
