import { Reservation } from '../entities';
import { SeatId, ReservationStatus } from '../value-objects';

export interface IReservationRepository {
  /**
   * Найти бронь по ID
   */
  findById(id: string): Promise<Reservation | null>;

  /**
   * Найти активную бронь по seatId
   */
  findActiveBySeatId(seatId: SeatId): Promise<Reservation | null>;

  /**
   * Сохранить новую бронь
   */
  save(reservation: Reservation): Promise<void>;

  /**
   * Обновить существующую бронь
   */
  update(reservation: Reservation): Promise<void>;

  /**
   * Проверить, существует ли активная бронь для места
   */
  existsActiveBySeatId(seatId: SeatId): Promise<boolean>;

  /**
   * Получить все брони для пользователя
   */
  findByUserId(userId: string): Promise<Reservation[]>;

  /**
   * Удалить все данные (для тестов)
   */
  deleteAll(): Promise<void>;
}
