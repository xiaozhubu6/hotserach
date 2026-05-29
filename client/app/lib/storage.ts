import { MAX_LOCAL_STORAGE, STORAGE_KEYS } from './constants';

let memoryStore: Record<string, string> = {};
let localStorageAvailable: boolean | null = null;

/** 检测 localStorage 是否可用 */
export function isLocalStorageAvailable(): boolean {
  if (localStorageAvailable !== null) return localStorageAvailable;
  try {
    const test = '__ls_test__';
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    localStorageAvailable = true;
  } catch {
    localStorageAvailable = false;
  }
  return localStorageAvailable;
}

/** 获取所有存储的 key */
function getAllKeys(): string[] {
  if (isLocalStorageAvailable()) {
    return Object.keys(localStorage).filter((k) => k.startsWith('trendradar-'));
  }
  return Object.keys(memoryStore).filter((k) => k.startsWith('trendradar-'));
}

/** 估算 localStorage 总使用量 */
export function getStorageUsage(): number {
  if (isLocalStorageAvailable()) {
    let size = 0;
    for (const key of getAllKeys()) {
      size += localStorage.getItem(key)?.length ?? 0;
    }
    return size * 2; // UTF-16 编码，每个字符 2 字节
  }
  let size = 0;
  for (const key of getAllKeys()) {
    size += memoryStore[key]?.length ?? 0;
  }
  return size * 2;
}

/** 检查是否接近容量上限 */
export function isStorageNearlyFull(): boolean {
  return getStorageUsage() > MAX_LOCAL_STORAGE * 0.8; // 80% 阈值
}

export function getItem<T>(key: string): T | null {
  try {
    if (isLocalStorageAvailable()) {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : null;
    }
    const raw = memoryStore[key];
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function setItem<T>(key: string, value: T): boolean {
  try {
    const raw = JSON.stringify(value);
    if (isLocalStorageAvailable()) {
      localStorage.setItem(key, raw);
    } else {
      memoryStore[key] = raw;
    }
    return true;
  } catch {
    // 存储满或序列化失败
    return false;
  }
}

export function removeItem(key: string): void {
  if (isLocalStorageAvailable()) {
    localStorage.removeItem(key);
  } else {
    delete memoryStore[key];
  }
}

/** 导出选题库为 JSON 文件 */
export function exportTopicLibrary(): string {
  const raw = isLocalStorageAvailable()
    ? localStorage.getItem(STORAGE_KEYS.TOPIC_LIBRARY)
    : memoryStore[STORAGE_KEYS.TOPIC_LIBRARY];
  return raw ?? '[]';
}

/** base64 编码（简单混淆，非加密） */
export function obfuscateKey(key: string): string {
  try {
    return btoa(key);
  } catch {
    return key;
  }
}

/** base64 解码 */
export function deobfuscateKey(encoded: string): string {
  try {
    return atob(encoded);
  } catch {
    return encoded;
  }
}
