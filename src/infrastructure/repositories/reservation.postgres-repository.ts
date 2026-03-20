import { Reservation } from '../../domains/reservation/entities';
import { UserId, SeatId, ReservationStatus } from '../../domains/reservation/value-objects';
import { IReservationRepository } from '../../domains/reservation/repositories';
import { postgresClient } from '../database/postgres/postgres.client';
import { redisClient } from '../database/redis/redis.client';

export class PostgresReservationRepository implements IReservationRepository {
  /**
   * Проверка формата UUID
   */
  private isValidUUID(id: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(id);
  }

  /**
   * Найти бронь по ID
   */
  async findById(id: string): Promise<Reservation | null> {
    // Валидация формата UUID
    if (!this.isValidUUID(id)) {
      throw new Error('Invalid reservation ID format');
    }

    const result = await postgresClient.query<{
      id: string;
      user_id: string;
      seat_id: string;
      status: string;
      created_at: Date;
      expires_at: Date;
      confirmed_at: Date | null;
    }>(
      'SELECT * FROM reservations WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return this.mapToEntity(row);
  }

  /**
   * Найти активную бронь по seatId
   */
  async findActiveBySeatId(seatId: SeatId): Promise<Reservation | null> {
    const result = await postgresClient.query<{
      id: string;
      user_id: string;
      seat_id: string;
      status: string;
      created_at: Date;
      expires_at: Date;
      confirmed_at: Date | null;
    }>(
      `SELECT * FROM reservations 
       WHERE seat_id = $1 
       AND status IN ($2, $3)
       AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [seatId.toString(), ReservationStatus.PENDING, ReservationStatus.CONFIRMED]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return this.mapToEntity(row);
  }

  /**
   * Сохранить новую бронь
   */
  async save(reservation: Reservation): Promise<void> {
    await postgresClient.query(
      `INSERT INTO reservations (id, user_id, seat_id, status, created_at, expires_at, confirmed_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        reservation.id,
        reservation.userId.toString(),
        reservation.seatId.toString(),
        reservation.status,
        reservation.createdAt,
        reservation.expiresAt,
        reservation.confirmedAt || null,
      ]
    );
  }

  /**
   * Обновить существующую бронь
   */
  async update(reservation: Reservation): Promise<void> {
    await postgresClient.query(
      `UPDATE reservations 
       SET status = $1, confirmed_at = $2, updated_at = NOW()
       WHERE id = $3`,
      [reservation.status, reservation.confirmedAt || null, reservation.id]
    );
  }

  /**
   * Проверить, существует ли активная бронь для места
   */
  async existsActiveBySeatId(seatId: SeatId): Promise<boolean> {
    // Сначала проверяем Redis lock (быстрая проверка)
    const isLocked = await redisClient.isSeatLocked(seatId.toString());
    if (isLocked) {
      return true;
    }

    // Затем проверяем PostgreSQL
    const result = await postgresClient.query<{ count: string }>(
      `SELECT COUNT(*) as count FROM reservations 
       WHERE seat_id = $1 
       AND status IN ($2, $3)
       AND expires_at > NOW()`,
      [seatId.toString(), ReservationStatus.PENDING, ReservationStatus.CONFIRMED]
    );

    return parseInt(result.rows[0].count, 10) > 0;
  }

  /**
   * Получить все брони для пользователя
   */
  async findByUserId(userId: string): Promise<Reservation[]> {
    const result = await postgresClient.query<{
      id: string;
      user_id: string;
      seat_id: string;
      status: string;
      created_at: Date;
      expires_at: Date;
      confirmed_at: Date | null;
    }>(
      'SELECT * FROM reservations WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    return result.rows.map((row: any) => this.mapToEntity(row));
  }

  /**
   * Удалить все данные (для тестов)
   */
  async deleteAll(): Promise<void> {
    await postgresClient.query('TRUNCATE TABLE reservations CASCADE');
  }

  /**
   * Маппинг из строки БД в Entity
   */
  private mapToEntity(row: {
    id: string;
    user_id: string;
    seat_id: string;
    status: string;
    created_at: Date;
    expires_at: Date;
    confirmed_at: Date | null;
  }): Reservation {
    return new Reservation({
      id: row.id,
      userId: new UserId(row.user_id),
      seatId: new SeatId(row.seat_id),
      status: row.status as ReservationStatus,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      confirmedAt: row.confirmed_at || undefined,
    });
  }
}
