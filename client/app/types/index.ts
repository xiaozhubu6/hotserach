export interface HotItem {
  rank: number;
  title: string;
  url: string;
  hot?: number;
  trend: 'up' | 'down' | 'stable';
  isNew?: boolean;
}

export interface HotPlatform {
  source: string;
  name: string;
  logo?: string;
  items: HotItem[];
  error?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  updatedAt: string;
  data?: T;
  error?: string;
}

export type HotListResponse = ApiResponse<HotPlatform[]>;

export interface AIConfig {
  provider: 'deepseek' | 'claude' | 'openrouter';
  apiKey: string;
  model: string;
  updatedAt: string;
}
