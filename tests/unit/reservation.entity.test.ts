import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Reservation } from '../../src/domains/reservation/entities/reservation.entity';
import { UserId, SeatId, ReservationStatus } from '../../src/domains/reservation/value-objects';

describe('Reservation', () => {
  const createReservation = (overrides?: Partial<Reservation>) => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000); // 5 minutes

    return new Reservation({
      id: 'reservation-123',
      userId: new UserId('user-123'),
      seatId: new SeatId('seat-A1'),
      status: ReservationStatus.PENDING,
      createdAt: now,
      expiresAt,
      ...overrides,
    });
  };

  describe('constructor', () => {
    it('should create a reservation with valid props', () => {
      const reservation = createReservation();

      expect(reservation.id).toBe('reservation-123');
      expect(reservation.userId.toString()).toBe('user-123');
      expect(reservation.seatId.toString()).toBe('seat-A1');
      expect(reservation.status).toBe(ReservationStatus.PENDING);
    });
  });

  describe('isExpired', () => {
    it('should return false for non-expired reservation', () => {
      const reservation = createReservation();
      expect(reservation.isExpired()).toBe(false);
    });

    it('should return true for expired reservation', () => {
      const now = new Date();
      const expiredAt = new Date(now.getTime() - 1000); // 1 second ago

      const reservation = createReservation({
        expiresAt: expiredAt,
        status: ReservationStatus.EXPIRED,
      });

      expect(reservation.isExpired()).toBe(true);
    });

    it('should return true when current time is past expiresAt', () => {
      const past = new Date(Date.now() - 10000); // 10 seconds ago

      const reservation = createReservation({
        expiresAt: past,
      });

      expect(reservation.isExpired()).toBe(true);
    });
  });

  describe('canBeConfirmed', () => {
    it('should return true for pending non-expired reservation', () => {
      const reservation = createReservation();
      expect(reservation.canBeConfirmed()).toBe(true);
    });

    it('should return false for expired reservation', () => {
      const past = new Date(Date.now() - 10000);
      const reservation = createReservation({
        expiresAt: past,
      });
      expect(reservation.canBeConfirmed()).toBe(false);
    });

    it('should return false for confirmed reservation', () => {
      const reservation = createReservation({
        status: ReservationStatus.CONFIRMED,
      });
      expect(reservation.canBeConfirmed()).toBe(false);
    });

    it('should return false for cancelled reservation', () => {
      const reservation = createReservation({
        status: ReservationStatus.CANCELLED,
      });
      expect(reservation.canBeConfirmed()).toBe(false);
    });
  });

  describe('confirm', () => {
    it('should confirm a valid pending reservation', () => {
      const reservation = createReservation();

      reservation.confirm();

      expect(reservation.status).toBe(ReservationStatus.CONFIRMED);
      expect(reservation.confirmedAt).toBeDefined();
    });

    it('should throw error for already confirmed reservation', () => {
      const reservation = createReservation({
        status: ReservationStatus.CONFIRMED,
      });

      expect(() => reservation.confirm()).toThrow('Cannot confirm reservation');
    });

    it('should throw error for expired reservation', () => {
      const past = new Date(Date.now() - 10000);
      const reservation = createReservation({
        expiresAt: past,
      });

      expect(() => reservation.confirm()).toThrow('Cannot confirm reservation');
    });
  });

  describe('cancel', () => {
    it('should cancel a pending reservation', () => {
      const reservation = createReservation();

      reservation.cancel();

      expect(reservation.status).toBe(ReservationStatus.CANCELLED);
    });

    it('should throw error for non-pending reservation', () => {
      const reservation = createReservation({
        status: ReservationStatus.CONFIRMED,
      });

      expect(() => reservation.cancel()).toThrow('Can only cancel pending reservations');
    });
  });

  describe('expire', () => {
    it('should mark reservation as expired', () => {
      const reservation = createReservation();

      reservation.expire();

      expect(reservation.status).toBe(ReservationStatus.EXPIRED);
    });
  });

  describe('toObject', () => {
    it('should return plain object representation', () => {
      const reservation = createReservation();

      const obj = reservation.toObject();

      expect(obj).toEqual({
        id: reservation.id,
        userId: reservation.userId,
        seatId: reservation.seatId,
        status: reservation.status,
        createdAt: reservation.createdAt,
        expiresAt: reservation.expiresAt,
        confirmedAt: reservation.confirmedAt,
      });
    });
  });
});
