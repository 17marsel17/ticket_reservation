import { Request, Response, NextFunction } from 'express';
import { postgresClient } from '../../infrastructure/database/postgres/postgres.client';
import { redisClient } from '../../infrastructure/database/redis/redis.client';
import { HealthResponseDto } from '../dtos/reserve.dto';

export class HealthController {
  /**
   * GET /health
   * Проверка здоровья сервиса
   */
  health = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      let postgresStatus: 'connected' | 'disconnected' = 'disconnected';
      let redisStatus: 'connected' | 'disconnected' = 'disconnected';

      // Проверка PostgreSQL
      try {
        await postgresClient.query('SELECT 1');
        postgresStatus = 'connected';
      } catch {
        postgresStatus = 'disconnected';
      }

      // Проверка Redis
      try {
        const client = redisClient.getClient();
        await client.ping();
        redisStatus = 'connected';
      } catch {
        redisStatus = 'disconnected';
      }

      const response: HealthResponseDto = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        database: {
          postgres: postgresStatus,
          redis: redisStatus,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };
}
