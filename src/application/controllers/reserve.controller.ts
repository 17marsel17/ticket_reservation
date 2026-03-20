import { Request, Response, NextFunction } from 'express';
import { ReservationDomainService } from '../../domains/reservation/services';
import { redisClient } from '../../infrastructure/database/redis/redis.client';
import { config } from '../../config';
import { ReserveRequestDto, ReserveResponseDto } from '../dtos/reserve.dto';
import { ReservationMapper } from '../mappers/reservation.mapper';
import { IReservationRepository } from '../../domains/reservation/repositories';
import { Reservation } from '../../domains/reservation/entities';

export class ReserveController {
  constructor(
    private readonly domainService: ReservationDomainService,
    private readonly reservationRepository: IReservationRepository
  ) {}

  /**
   * POST /reserve
   * Бронирование места с защитой от race condition
   */
  reserve = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { user_id, seat_id } = req.body as ReserveRequestDto;

      // Валидация входных данных
      if (!user_id || !seat_id) {
        res.status(400).json({
          success: false,
          error: 'user_id and seat_id are required',
        });
        return;
      }

      // Попытка захватить блокировку в Redis
      // Возвращает lockId если успешно, null если уже заблокировано
      const lockId = await redisClient.acquireSeatLock(
        seat_id,
        config.reservation.expiryMinutes * 60
      );

      if (!lockId) {
        // Место уже блокируется другим запросом
        res.status(409).json({
          success: false,
          error: `Seat ${seat_id} is being reserved by another user`,
        });
        return;
      }

      try {
        // Создаём бронь
        const result = await this.domainService.createReservation(
          user_id,
          seat_id,
          config.reservation.expiryMinutes
        );

        if (result.success) {
          res.status(201).json(ReservationMapper.toReserveResponse(result.reservation, true));
        } else {
          res.status(409).json(ReservationMapper.toReserveErrorResponse(result.error.message));
        }
      } finally {
        // Освобождаем блокировку ТОЛЬКО если мы владельцы
        await redisClient.releaseSeatLock(seat_id, lockId);
      }
    } catch (error) {
      // Обработка ошибок валидации
      if (error instanceof Error) {
        if (error.message.includes('invalid characters') || 
            error.message.includes('cannot be empty') ||
            error.message.includes('must be a string') ||
            error.message.includes('cannot exceed')) {
          res.status(400).json({
            success: false,
            error: error.message,
          });
          return;
        }
      }
      next(error);
    }
  };

  /**
   * GET /reservations/:id
   * Получить информацию о брони
   */
  getReservation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const reservation = await this.domainService.getReservation(id);

      res.status(200).json(ReservationMapper.toGetReservationResponse(reservation));
    } catch (error) {
      if (error instanceof Error) {
        // Сначала проверяем not found (404) - это важнее
        if (error.message.includes('not found')) {
          res.status(404).json({ error: error.message });
          return;
        }
        // Затем Invalid format (400)
        if (error.message.includes('Invalid')) {
          res.status(400).json({ error: error.message });
          return;
        }
      }
      next(error);
    }
  };

  /**
   * POST /reservations/:id/confirm
   * Подтвердить бронь
   */
  confirmReservation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const reservation = await this.domainService.confirmReservation(id);

      res.status(200).json(ReservationMapper.toGetReservationResponse(reservation));
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('not found')) {
          res.status(404).json({ error: error.message });
        } else if (error.message.includes('expired')) {
          res.status(410).json({ error: error.message });
        } else {
          res.status(400).json({ error: error.message });
        }
      } else {
        next(error);
      }
    }
  };

  /**
   * POST /reservations/:id/cancel
   * Отменить бронь
   */
  cancelReservation = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;

      const reservation = await this.domainService.cancelReservation(id);

      res.status(200).json(ReservationMapper.toGetReservationResponse(reservation));
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('not found')) {
          res.status(404).json({ error: error.message });
        } else {
          res.status(400).json({ error: error.message });
        }
      } else {
        next(error);
      }
    }
  };
}
