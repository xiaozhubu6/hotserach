"""Redis 缓存客户端"""

import json
from typing import Optional, Any

import redis.asyncio as redis


class RedisClient:
    """Redis 异步客户端封装"""

    CACHE_TTL = 300         # 平台数据 5 分钟
    LOCK_TTL = 30           # 互斥锁 30 秒
    NULL_CACHE_TTL = 60     # 空结果缓存 1 分钟

    def __init__(self, url: str = "redis://localhost:6379"):
        self._url = url
        self._client: Optional[redis.Redis] = None

    async def connect(self) -> None:
        """建立连接"""
        try:
            self._client = redis.from_url(self._url, decode_responses=True)
            await self._client.ping()
            print(f"[Redis] Connected: {self._url}")
        except Exception as e:
            print(f"[Redis] Connection failed, running without cache: {e}")
            self._client = None

    async def disconnect(self) -> None:
        """断开连接"""
        if self._client:
            await self._client.close()

    @property
    def available(self) -> bool:
        return self._client is not None

    async def get(self, key: str) -> Optional[Any]:
        """读取缓存"""
        if not self._client:
            return None
        try:
            raw = await self._client.get(key)
            return json.loads(raw) if raw else None
        except Exception:
            return None

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> bool:
        """写入缓存"""
        if not self._client:
            return False
        try:
            ttl = ttl or self.CACHE_TTL
            raw = json.dumps(value, ensure_ascii=False)
            await self._client.setex(key, ttl, raw)
            return True
        except Exception:
            return False

    async def acquire_lock(self, key: str) -> bool:
        """获取互斥锁"""
        if not self._client:
            return True  # 无 Redis 时不加锁
        try:
            lock_key = f"lock:{key}"
            return await self._client.set(lock_key, "1", nx=True, ex=self.LOCK_TTL)
        except Exception:
            return True

    async def release_lock(self, key: str) -> None:
        """释放互斥锁"""
        if not self._client:
            return
        try:
            await self._client.delete(f"lock:{key}")
        except Exception:
            pass

    def platform_key(self, source: str) -> str:
        return f"hot:{source}"

    def all_key(self) -> str:
        return "hot:all"
