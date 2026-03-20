import express from 'express';
import { config } from './config';
import { postgresClient } from './infrastructure/database/postgres/postgres.client';
import { redisClient } from './infrastructure/database/redis/redis.client';
import { createRouter } from './infrastructure/routes';
import { PostgresReservationRepository } from './infrastructure/repositories/reservation.postgres-repository';
import { migrate } from './infrastructure/database/postgres/migrate';

async function bootstrap(): Promise<void> {
  try {
    // Инициализация соединений
    console.log('Connecting to PostgreSQL...');
    postgresClient.connect();

    console.log('Connecting to Redis...');
    redisClient.connect();

    // Выполнение миграций
    console.log('Running database migrations...');
    await migrate();

    // Создание репозитория
    const reservationRepository = new PostgresReservationRepository();

    // Создание Express приложения
    const app = express();

    // Middleware
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    // Логгирование запросов (в development)
    if (config.server.nodeEnv === 'development') {
      app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
        next();
      });
    }

    // Роуты
    app.use('/api/v1', createRouter(reservationRepository));

    // Global error handler
    app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Unhandled error:', err);
      res.status(500).json({
        error: 'Internal server error',
        message: config.server.nodeEnv === 'development' ? err.message : undefined,
      });
    });

    // Запуск сервера
    app.listen(config.server.port, () => {
      console.log(`Server is running on http://localhost:${config.server.port}`);
      console.log(`Environment: ${config.server.nodeEnv}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  await postgresClient.close();
  await redisClient.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully...');
  await postgresClient.close();
  await redisClient.close();
  process.exit(0);
});

// Запуск
bootstrap().catch((err) => {
  console.error('Bootstrap error:', err);
  process.exit(1);
});
