"""微博热搜抓取服务"""

import httpx
from typing import List

from app.models.schemas import HotItem

HEADERS = {
    "User-Agent": "TrendRadar/0.1 (https://github.com; multi-platform hot trend aggregator for creators; educational project)",
    "Accept": "application/json, text/plain, */*",
    "Referer": "https://weibo.com/",
}

API_URL = "https://weibo.com/ajax/side/hotSearch"


async def fetch_weibo() -> List[HotItem]:
    """抓取微博热搜 Top 10

    Returns:
        热搜条目列表，失败时返回空数组
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(API_URL, headers=HEADERS)
            resp.raise_for_status()
            data = resp.json()

        if data.get("ok") != 1:
            return _fallback_items()

        realtime = data.get("data", {}).get("realtime", [])
        items: List[HotItem] = []

        for entry in realtime[:10]:
            word = entry.get("word", "")
            # word_scheme 有时包含跳转用的编码
            raw = entry.get("raw_hot") or entry.get("num") or 0

            items.append(HotItem(
                rank=entry.get("rank") or len(items) + 1,
                title=word,
                url=f"https://s.weibo.com/weibo?q=%23{word}%23",
                hot=_normalize_hot(raw),
                trend="up" if entry.get("icon_desc") == "热" else "stable",
                is_new=entry.get("is_new") == "1",
            ))

        return items if items else _fallback_items()

    except Exception:
        return []


def _normalize_hot(raw) -> int:
    """标准化热度值为整数"""
    try:
        return int(raw)
    except (TypeError, ValueError):
        return 0


def _fallback_items() -> List[HotItem]:
    """占位数据，仅在后端无法连通时返回"""
    return []
