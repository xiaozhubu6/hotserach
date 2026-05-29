"""B站热搜抓取服务"""

import httpx
from typing import List

from app.models.schemas import HotItem

HEADERS = {
    "User-Agent": "TrendRadar/0.1 (https://github.com; multi-platform hot trend aggregator for creators; educational project)",
    "Accept": "application/json",
    "Referer": "https://www.bilibili.com/",
}

API_URL = "https://api.bilibili.com/x/web-interface/wbi/search/square"
# 备用：热门榜 https://api.bilibili.com/x/web-interface/popular?pn=1&ps=10
API_URL_POPULAR = "https://api.bilibili.com/x/web-interface/popular"


async def fetch_bilibili() -> List[HotItem]:
    """抓取 B 站热搜 / 热门 Top 10"""
    items = await _fetch_trending()
    if not items:
        items = await _fetch_popular()
    return items


async def _fetch_trending() -> List[HotItem]:
    try:
        params = {"limit": 10}
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(API_URL, headers=HEADERS, params=params)
            resp.raise_for_status()
            data = resp.json()

        if data.get("code") != 0:
            return []

        trending = data.get("data", {}).get("trending", {})
        raw_items = trending.get("list", [])

        items: List[HotItem] = []
        for i, entry in enumerate(raw_items[:10]):
            keyword = entry.get("keyword", entry.get("show_name", ""))
            if not keyword:
                continue

            items.append(HotItem(
                rank=i + 1,
                title=keyword,
                url=f"https://search.bilibili.com/all?keyword={keyword}",
                trend="up" if entry.get("is_new") else "stable",
                is_new=entry.get("is_new") or False,
            ))

        return items

    except Exception:
        return []


async def _fetch_popular() -> List[HotItem]:
    """备用：从热门榜获取"""
    try:
        params = {"pn": 1, "ps": 10}
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(API_URL_POPULAR, headers=HEADERS, params=params)
            resp.raise_for_status()
            data = resp.json()

        if data.get("code") != 0:
            return []

        raw_items = data.get("data", {}).get("list", [])

        items: List[HotItem] = []
        for i, entry in enumerate(raw_items[:10]):
            title = entry.get("title", "")
            bvid = entry.get("bvid", "")
            stat = entry.get("stat", {})
            url = f"https://www.bilibili.com/video/{bvid}" if bvid else ""

            items.append(HotItem(
                rank=i + 1,
                title=title,
                url=url,
                hot=stat.get("view", 0),
                trend="stable",
            ))

        return items

    except Exception:
        return []
