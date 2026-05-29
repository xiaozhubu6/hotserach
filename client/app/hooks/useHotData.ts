'use client';

import useSWR from 'swr';
import type { HotListResponse } from '@/app/types';
import { getItem, setItem } from '@/app/lib/storage';
import { STORAGE_KEYS } from '@/app/lib/constants';
import mockData from '@/mock/hot.json';

const fetcher = async (url: string): Promise<HotListResponse> => {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json: HotListResponse = await res.json();
    // 缓存到本地
    setItem(STORAGE_KEYS.HOT_CACHE, { data: json, timestamp: Date.now() });
    return json;
  } catch (err) {
    // 降级: 尝试本地缓存
    const cached = getItem<{ data: HotListResponse; timestamp: number }>(STORAGE_KEYS.HOT_CACHE);
    if (cached) {
      return cached.data;
    }
    // 最后降级到 mock 数据
    console.warn('后端不可用，使用 mock 数据', err);
    return mockData as unknown as HotListResponse;
  }
};

export function useHotData(source?: string) {
  const url = source ? `/api/hot/${source}` : '/api/hot';

  const { data, error, isLoading, mutate } = useSWR<HotListResponse>(url, fetcher, {
    dedupingInterval: 5000,
    revalidateOnFocus: false,
    errorRetryCount: 1,
  });

  return {
    platforms: data?.data ?? null,
    isLoading,
    isError: !!error,
    updatedAt: data?.updatedAt ?? null,
    refresh: mutate,
  };
}
