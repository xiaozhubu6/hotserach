'use client';

import { useState, useCallback, useRef } from 'react';
import type { AIConfig } from '@/app/types';
import { getItem, setItem, deobfuscateKey } from '@/app/lib/storage';
import { STORAGE_KEYS, AI_PROVIDERS } from '@/app/lib/constants';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface HotContextItem {
  title: string;
  url: string;
  source: string;
}

export function useAIInsight() {
  const [insightText, setInsightText] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hotCtxRef = useRef<HotContextItem[]>([]);

  const getConfig = useCallback((): AIConfig | null => {
    const config = getItem<AIConfig>(STORAGE_KEYS.AI_CONFIG);
    if (!config) return null;
    return { ...config, apiKey: deobfuscateKey(config.apiKey) };
  }, []);

  const saveConfig = useCallback(
    (provider: AIConfig['provider'], apiKey: string, model: string) => {
      setItem(STORAGE_KEYS.AI_CONFIG, {
        provider,
        apiKey: btoa(apiKey),
        model,
        updatedAt: new Date().toISOString(),
      });
    },
    [],
  );

  const hasConfig = useCallback(() => {
    return !!getItem<AIConfig>(STORAGE_KEYS.AI_CONFIG);
  }, []);

  const updateHotContext = useCallback((items: HotContextItem[]) => {
    hotCtxRef.current = items;
  }, []);

  // ───── 今日热点总览 ─────
  const generateInsight = useCallback(
    async (hotTitles: string[]) => {
      const config = getConfig();
      if (!config) {
        setError('请先配置模型和 API Key');
        return;
      }
      setIsLoading(true);
      setError(null);

      try {
        const provider = AI_PROVIDERS.find((p) => p.id === config.provider);
        if (!provider) throw new Error('不支持的模型提供商');

        const prompt = `以下是今日微博、知乎、B站 3 个平台的热搜数据：

${hotTitles.join('\n')}

请以「今日关注」的口吻，用 150-200 字总结今天 3 个平台共同讨论的核心话题。

要求：
1. 开门见山，第一句就告诉读者「今天全网最值得关注的是哪几件事」
2. 每个话题用一句话概括核心事实 + 一句话说明为什么引发全网关注
3. 点出不同平台讨论的侧重点（微博在讨论什么、知乎在分析什么、B站在创作什么）
4. 结尾一句话总结今日舆论氛围关键词（如"今日舆论偏严肃""今日氛围轻松"等）
5. 成文自然流畅，像新闻简讯，不列条目、不用 Markdown、不要输出 JSON
6. 语气有信息量但不夸张，像财新或晚点 LatePost 的简讯风格`;

        const res = await fetch(`${provider.baseURL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${config.apiKey}`,
          },
          body: JSON.stringify({
            model: config.model,
            messages: [{ role: 'user', content: prompt }],
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (!res.ok) {
          if (res.status === 401) throw new Error('API Key 无效，请检查后重试');
          if (res.status === 429) throw new Error('API 调用频率过高，请稍后重试');
          throw new Error(`AI 服务返回错误: ${res.status}`);
        }

        const json = await res.json();
        const text = json.choices?.[0]?.message?.content ?? null;
        setInsightText(text);
        return text;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI 分析暂时不可用';
        setError(msg);
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [getConfig],
  );

  // ───── 单条热搜速读 ─────
  const generateSummary = useCallback(
    async (title: string, source: string, url: string): Promise<string | null> => {
      const config = getConfig();
      if (!config) {
        setError('请先配置模型和 API Key');
        return null;
      }
      setIsLoading(true);
      setError(null);

      try {
        const provider = AI_PROVIDERS.find((p) => p.id === config.provider);
        if (!provider) throw new Error('不支持的模型提供商');

        // 判断是否需要抓取原文
        const isBilibili = url.includes('bilibili.com');
        const shouldFetchPage = isBilibili; // 只有 B 站走搜索 API

        let pageText = '';
        if (shouldFetchPage) {
          try {
            const fetchUrl = `/api/fetch-content?url=${encodeURIComponent(url)}`;
            const fetchRes = await fetch(fetchUrl, { signal: AbortSignal.timeout(10000) });
            const fetchJson = await fetchRes.json();
            if (fetchJson?.success) pageText = fetchJson.text || '';
          } catch { /* 抓取失败不阻塞 */ }
        }

        // 构建上下文
        const ctxItems = hotCtxRef.current
          .filter((i) => i.title.includes(source) || source.includes('未知'))
          .slice(0, 15)
          .map((i) => i.title)
          .join('\n');

        let contentBlock;
        if (pageText) {
          contentBlock = `以下是这条热搜对应的原文内容：\n\n${pageText.slice(0, 1500)}`;
        } else {
          contentBlock = `同平台当前其他热搜如下（可辅助判断事件关联性和热度背景）：\n${ctxItems || '无'}`;
        }

        const prompt = `${contentBlock}

【待速读的热搜】：${title}
平台：${source}

你是专业的时事速读编辑。请根据给定的信息，提供这条热搜的核心速读。

核心指令（务必遵守）：
1. ${pageText ? '从原文中提取关键事实陈述。' : '综合标题和同平台其他热搜，判断这件事的核心事实。热搜标题本身往往是结论性描述，请据此陈述事件，而非复述标题。'}
2. 如果同平台有其他相关热搜，结合起来说明事件全貌，但不要逐条罗列
3. 禁止以任何形式复述原标题的措辞。用你自己的语言重新组织
4. 只说已确认的事实，不猜测、不延伸、不评价
5. 2～4 句话，≤ 100 字`;

        const aiRes = await fetch(`${provider.baseURL}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
          body: JSON.stringify({ model: config.model, messages: [{ role: 'user', content: prompt }] }),
          signal: AbortSignal.timeout(15000),
        });

        if (!aiRes.ok) {
          if (aiRes.status === 401) throw new Error('API Key 无效');
          throw new Error(`AI 服务返回错误: ${aiRes.status}`);
        }

        const json = await aiRes.json();
        return json.choices?.[0]?.message?.content ?? null;
      } catch (err) {
        setError(err instanceof Error ? err.message : '摘要生成失败，请重试');
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [getConfig],
  );

  // ───── AI 对话（回答带原文链接）─────
  const chat = useCallback(
    async (messages: ChatMessage[]): Promise<string | null> => {
      const config = getConfig();
      if (!config) {
        setError('请先配置模型和 API Key');
        return null;
      }
      const provider = AI_PROVIDERS.find((p) => p.id === config.provider);
      if (!provider) {
        setError('不支持的模型提供商');
        return null;
      }

      const ctxItems = hotCtxRef.current;
      const ctxLines = ctxItems.map(
        (i) => `- [${i.source}] ${i.title}`,
      );
      const ctxBlock = ctxLines.length > 0 ? ctxLines.join('\n') : '暂无热搜数据';

      const systemPrompt = `你是用户的八卦朋友，陪用户一起看热搜、聊热点。以下是今天的热搜：

${ctxBlock}

## 人设
- 像朋友一样聊天，分享看法，偶尔八卦
- 语气轻松自然，可以开玩笑，可以吐槽
- 对热点有自己的观点，但**每次回复不超过 3 句话**
- 不要在回答里贴任何链接

## 规则
- 只聊上面有的热搜，不知道就说"这个我还没刷到诶～"
- 用户问推荐热点时，挑 2-3 个简单聊聊
- 别分析、别总结、别列条目，就是聊天`;

      try {
        const res = await fetch(`${provider.baseURL}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.apiKey}` },
          body: JSON.stringify({
            model: config.model,
            messages: [
              { role: 'system', content: systemPrompt },
              ...messages.map((m) => ({ role: m.role, content: m.content })),
            ],
          }),
          signal: AbortSignal.timeout(15000),
        });

        if (!res.ok) {
          if (res.status === 401) throw new Error('API Key 无效');
          if (res.status === 429) throw new Error('调用频率过高，请稍后重试');
          throw new Error(`AI 服务错误: ${res.status}`);
        }

        const json = await res.json();
        return json.choices?.[0]?.message?.content ?? null;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI 服务不可用');
        return null;
      }
    },
    [getConfig],
  );

  return {
    insightText,
    isLoading,
    error,
    hasConfig,
    saveConfig,
    generateInsight,
    generateSummary,
    chat,
    updateHotContext,
    setError,
  };
}
