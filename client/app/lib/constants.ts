import type { HotPlatform } from '@/app/types';

export const PLATFORMS: { source: string; name: string; logo: string; color: string }[] = [
  { source: 'weibo', name: '微博热搜', logo: '/logos/weibo.svg', color: '#E6162D' },
  { source: 'zhihu', name: '知乎热榜', logo: '/logos/zhihu.svg', color: '#0084FF' },
  { source: 'bilibili', name: 'B站热搜', logo: '/logos/bilibili.svg', color: '#FB7299' },
];

export const TREND_LABELS: Record<HotPlatform['items'][number]['trend'], string> = {
  up: '🔺',
  down: '🔻',
  stable: '➖',
};

export const TRACK_LABELS: Record<string, string> = {
  'short-video': '🎬 短视频脚本',
  'xiaohongshu': '📕 小红书图文',
  'zhihu': '📚 知乎回答',
  'weibo': '💬 微博文案',
};

export const ANGLE_OPTIONS = ['科普向', '观点向', '情绪向', '盘点向', '教程向'] as const;

export const AI_PROVIDERS = [
  { id: 'deepseek', name: 'DeepSeek', baseURL: 'https://api.deepseek.com/v1' },
  { id: 'claude', name: 'Claude', baseURL: 'https://api.anthropic.com/v1' },
  { id: 'openrouter', name: 'OpenRouter', baseURL: 'https://openrouter.ai/api/v1' },
] as const;

export const STORAGE_KEYS = {
  TOPIC_LIBRARY: 'trendradar-topic-library',
  AI_CONFIG: 'trendradar-ai-config',
  HOT_CACHE: 'trendradar-hot-cache',
  AI_INSIGHT_CACHE: 'trendradar-ai-insight',
} as const;

export const MAX_LOCAL_STORAGE = 4 * 1024 * 1024; // 4MB
