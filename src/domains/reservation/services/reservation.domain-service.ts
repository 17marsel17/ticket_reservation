import { v4 as uuidv4 } from 'uuid';
import { Reservation } from '../entities';
import { UserId, SeatId, ReservationStatus } from '../value-objects';
import { IReservationRepository } from '../repositories';
import { SeatAlreadyReservedError } from '../errors';

export interface ReservationResult {
  reservation: Reservation;
  success: true;
}

export interface ReservationFailure {
  error: SeatAlreadyReservedError;
  success: false;
}

export type ReservationOutcome = ReservationResult | ReservationFailure;

/**
 * Domain Service для управления бронированием мест
 * Инкапсулирует бизнес-логику бронирования
 */
export class ReservationDomainService {
  constructor(private readonly reservationRepository: IReservationRepository) {}

  /**
   * Создать новую бронь
   * @param userId - ID пользователя
   * @param seatId - ID места
   * @param expiryMinutes - время действия брони в минутах
   */
  async createReservation(
    userId: string,
    seatId: string,
    expiryMinutes: number = 5
  ): Promise<ReservationOutcome> {
    const userIdVO = new UserId(userId);
    const seatIdVO = new SeatId(seatId);

    // Проверяем, нет ли уже активной брони на это место
    const existingReservation = await this.reservationRepository.findActiveBySeatId(seatIdVO);

    if (existingReservation) {
      return {
        success: false,
        error: new SeatAlreadyReservedError(seatId),
      };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000);

    const reservation = new Reservation({
      id: uuidv4(),
      userId: userIdVO,
      seatId: seatIdVO,
      status: ReservationStatus.PENDING,
      createdAt: now,
      expiresAt,
    });

    await this.reservationRepository.save(reservation);

    return {
      success: true,
      reservation,
    };
  }

  /**
   * Подтвердить бронь
   */
  async confirmReservation(reservationId: string): Promise<Reservation> {
    const reservation = await this.reservationRepository.findById(reservationId);

    if (!reservation) {
      throw new Error(`Reservation ${reservationId} not found`);
    }

    if (!reservation.canBeConfirmed()) {
      if (reservation.isExpired()) {
        reservation.expire();
        await this.reservationRepository.update(reservation);
        throw new Error('Reservation has expired');
      }
      throw new Error('Reservation cannot be confirmed in current status');
    }

    reservation.confirm();
    await this.reservationRepository.update(reservation);

    return reservation;
  }

  /**
   * Отменить бронь
   */
  async cancelReservation(reservationId: string): Promise<Reservation> {
    const reservation = await this.reservationRepository.findById(reservationId);

    if (!reservation) {
      throw new Error(`Reservation ${reservationId} not found`);
    }

    if (reservation.status !== ReservationStatus.PENDING) {
      throw new Error('Can only cancel pending reservations');
    }

    reservation.cancel();
    await this.reservationRepository.update(reservation);

    return reservation;
  }

  /**
   * Получить бронь по ID
   */
  async getReservation(reservationId: string): Promise<Reservation> {
    const reservation = await this.reservationRepository.findById(reservationId);

    if (!reservation) {
      throw new Error(`Reservation ${reservationId} not found`);
    }

    return reservation;
  }

  /**
   * Проверить доступность места
   */
  async isSeatAvailable(seatId: string): Promise<boolean> {
    const seatIdVO = new SeatId(seatId);
    const exists = await this.reservationRepository.existsActiveBySeatId(seatIdVO);
    return !exists;
  }
}
