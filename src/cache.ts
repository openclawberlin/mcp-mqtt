export interface CachedMessage {
  topic: string;
  payload: string;
  timestamp: number;
}

class MessageCache {
  private cache = new Map<string, CachedMessage>();

  set(topic: string, payload: string): void {
    this.cache.set(topic, { topic, payload, timestamp: Date.now() });
  }

  get(topic: string): CachedMessage | undefined {
    return this.cache.get(topic);
  }

  getAll(): CachedMessage[] {
    return Array.from(this.cache.values());
  }

  getTopics(): string[] {
    return Array.from(this.cache.keys());
  }

  getByPrefix(prefix: string): CachedMessage[] {
    return this.getAll().filter((m) => m.topic.startsWith(prefix));
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

export const cache = new MessageCache();
