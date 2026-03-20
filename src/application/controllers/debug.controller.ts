import { Request, Response, NextFunction } from 'express';
import { IReservationRepository } from '../../domains/reservation/repositories';
import { redisClient } from '../../infrastructure/database/redis/redis.client';
import { config } from '../../config';

export class DebugController {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  /**
   * POST /debug/reset
   * Сброс всех данных (только для development/testing)
   * ЗАПРЕЩЕНО в production
   */
  reset = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Блокировка для production
      if (config.server.nodeEnv === 'production') {
        res.status(403).json({
          error: 'Debug endpoint is disabled in production environment',
        });
        return;
      }

      console.warn('⚠️  DEBUG RESET CALLED - Clearing all data');

      // Очистка PostgreSQL
      await this.reservationRepository.deleteAll();

      // Очистка Redis (ключи lock:*)
      const client = redisClient.getClient();
      const keys = await client.keys('cadex:lock:seat:*');
      if (keys.length > 0) {
        await client.del(...keys);
      }

      console.log('✓ All data has been reset');

      res.status(200).json({
        success: true,
        message: 'All data has been reset',
      });
    } catch (error) {
      console.error('Debug reset failed:', error);
      next(error);
    }
  };
}
