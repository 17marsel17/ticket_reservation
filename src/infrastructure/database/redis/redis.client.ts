import Redis from 'ioredis';
import { v4 as uuidv4 } from 'uuid';
import { config } from '../../../config';

// Lua-скрипт для атомарной разблокировки с проверкой владельца
const RELEASE_LOCK_SCRIPT = `
  if redis.call("get", KEYS[1]) == ARGV[1] then
    return redis.call("del", KEYS[1])
  else
    return 0
  end
`;

export class RedisClient {
  private client: Redis | null = null;
  private releaseLockScriptSha: string | null = null;

  connect(): Redis {
    if (this.client) {
      return this.client;
    }

    this.client = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        if (times > 3) {
          return null;
        }
        return Math.min(times * 50, 2000);
      },
    });

    this.client.on('error', (err) => {
      console.error('Redis connection error:', err);
    });

    this.client.on('connect', () => {
      console.log('Redis connected');
    });

    return this.client;
  }

  getClient(): Redis {
    return this.connect();
  }

  async close(): Promise<void> {
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }

  /**
   * Атомарная блокировка места с TTL
   * Использует команду SET с опциями NX и EX для атомарности
   * @param seatId - ID места
   * @param ttlSeconds - время блокировки в секундах
   * @returns lockId если блокировка установлена, null если место уже заблокировано
   */
  async acquireSeatLock(seatId: string, ttlSeconds: number = 300): Promise<string | null> {
    const client = this.connect();
    const lockKey = `cadex:lock:seat:${seatId}`;
    const lockId = uuidv4(); // Уникальный ID владельца блокировки
    
    // Атомарная операция: SET key value NX EX ttl
    // NX = установить только если не существует
    // EX = установить срок жизни в секундах
    const result = await client.set(lockKey, lockId, 'EX', ttlSeconds, 'NX');
    
    return result === 'OK' ? lockId : null;
  }

  /**
   * Освободить блокировку места с проверкой владельца
   * Использует Lua-скрипт для атомарной проверки и удаления
   * @param seatId - ID места
   * @param lockId - ID блокировки (владелец)
   * @returns true если блокировка успешно снята, false если не принадлежит или уже удалена
   */
  async releaseSeatLock(seatId: string, lockId: string): Promise<boolean> {
    const client = this.connect();
    const lockKey = `cadex:lock:seat:${seatId}`;
    
    try {
      // Используем Lua-скрипт для атомарной проверки владельца и удаления
      const result = await client.eval(
        RELEASE_LOCK_SCRIPT,
        1,           // количество ключей
        lockKey,     // KEYS[1]
        lockId       // ARGV[1]
      );
      
      return result === 1;
    } catch (error) {
      console.error('Error releasing lock:', error);
      return false;
    }
  }

  /**
   * Проверить, заблокировано ли место
   */
  async isSeatLocked(seatId: string): Promise<boolean> {
    const client = this.connect();
    const lockKey = `cadex:lock:seat:${seatId}`;
    const exists = await client.exists(lockKey);
    return exists === 1;
  }

  /**
   * Получить владельца блокировки (для отладки)
   */
  async getLockOwner(seatId: string): Promise<string | null> {
    const client = this.connect();
    const lockKey = `cadex:lock:seat:${seatId}`;
    return await client.get(lockKey);
  }
}

export const redisClient = new RedisClient();
