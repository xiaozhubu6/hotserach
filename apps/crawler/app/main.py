"""热点雷达 - 多平台热搜数据抓取服务"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import hot, health
from app.cache.redis_client import RedisClient
from app.utils.rate_limiter import RateLimiter

app = FastAPI(
    title="TrendRadar Crawler",
    description="多平台热搜数据抓取服务",
    version="0.1.0",
)

# CORS - 生产环境严格配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",          # 开发环境
        "https://trend-radar.netlify.app",  # 生产环境
    ],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

# 初始化组件
redis_client = RedisClient()
rate_limiter = RateLimiter()

# 注册路由
app.include_router(hot.router, prefix="/hot", tags=["热搜数据"])
app.include_router(health.router, prefix="/health", tags=["健康检查"])


@app.on_event("startup")
async def startup():
    """服务启动：初始化 Redis 连接"""
    await redis_client.connect()


@app.on_event("shutdown")
async def shutdown():
    """服务关闭：断开 Redis 连接"""
    await redis_client.disconnect()
