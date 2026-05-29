"""Pydantic 数据模型 —— 与前端 TypeScript 类型保持一致"""

from typing import Optional, List, Literal
from pydantic import BaseModel, Field


class HotItem(BaseModel):
    """单条热搜"""
    rank: int = Field(..., ge=1, description="排名")
    title: str = Field(..., description="热搜标题")
    url: str = Field(..., description="跳转链接")
    hot: Optional[int] = Field(None, description="热度值")
    trend: Literal["up", "down", "stable"] = Field("stable", description="趋势")
    is_new: bool = Field(False, alias="isNew", description="是否新上榜")

    model_config = {"populate_by_name": True}


class HotPlatform(BaseModel):
    """单个平台的热榜数据"""
    source: str = Field(..., description="平台标识: weibo|zhihu|bilibili|xiaohongshu")
    name: str = Field(..., description="平台显示名")
    logo: Optional[str] = Field(None, description="Logo URL")
    items: List[HotItem] = Field(default_factory=list, description="热搜列表")
    error: Optional[str] = Field(None, description="抓取失败时的错误信息")


class ApiResponse(BaseModel):
    """统一响应包装"""
    success: bool
    updated_at: str = Field(..., alias="updatedAt", description="ISO 8601 更新时间")
    data: Optional[List[HotPlatform]] = None
    error: Optional[str] = None

    model_config = {"populate_by_name": True}
