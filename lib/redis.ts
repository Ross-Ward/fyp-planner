// Redis client implementation
import { createClient } from 'redis';
import logger from './logger';

class RedisClient {
  private client: any = null;
  private isConnected = false;

  async connect() {
    if (this.isConnected) return;

    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
      });

      this.client.on('error', (err: Error) => {
        logger.error('Redis Client Error:', err);
      });

      this.client.on('connect', () => {
        logger.info('Redis Client Connected');
        this.isConnected = true;
      });

      this.client.on('disconnect', () => {
        logger.warn('Redis Client Disconnected');
        this.isConnected = false;
      });

      await this.client.connect();
    } catch (error) {
      logger.error('Redis connection error:', error);
      // Use in-memory fallback
      this.client = new InMemoryRedis();
      this.isConnected = true;
    }
  }

  async get(key: string): Promise<string | null> {
    if (!this.isConnected) await this.connect();
    try {
      return await this.client.get(key);
    } catch (error) {
      logger.error('Redis GET error:', error);
      return null;
    }
  }

  async set(key: string, value: string): Promise<void> {
    if (!this.isConnected) await this.connect();
    try {
      await this.client.set(key, value);
    } catch (error) {
      logger.error('Redis SET error:', error);
    }
  }

  async setex(key: string, seconds: number, value: string): Promise<void> {
    if (!this.isConnected) await this.connect();
    try {
      await this.client.setEx(key, seconds, value);
    } catch (error) {
      logger.error('Redis SETEX error:', error);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.isConnected) await this.connect();
    try {
      await this.client.del(key);
    } catch (error) {
      logger.error('Redis DEL error:', error);
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.isConnected) await this.connect();
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis EXISTS error:', error);
      return false;
    }
  }
}

// In-memory fallback for development/testing
class InMemoryRedis {
  private store = new Map<string, { value: string; expires?: number }>();

  async get(key: string): Promise<string | null> {
    const item = this.store.get(key);
    if (!item) return null;
    
    if (item.expires && Date.now() > item.expires) {
      this.store.delete(key);
      return null;
    }
    
    return item.value;
  }

  async set(key: string, value: string): Promise<void> {
    this.store.set(key, { value });
  }

  async setEx(key: string, seconds: number, value: string): Promise<void> {
    this.store.set(key, {
      value,
      expires: Date.now() + seconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async exists(key: string): Promise<boolean> {
    return this.store.has(key);
  }
}

const redis = new RedisClient();
export default redis;