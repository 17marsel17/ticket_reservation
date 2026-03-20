import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ReservationDomainService } from '../../src/domains/reservation/services/reservation.domain-service';
import { IReservationRepository } from '../../src/domains/reservation/repositories';
import { Reservation } from '../../src/domains/reservation/entities/reservation.entity';
import { UserId, SeatId, ReservationStatus } from '../../src/domains/reservation/value-objects';

// Мок репозитория
const createMockRepository = () => {
  const store = new Map<string, Reservation>();

  return {
    findById: vi.fn(async (id: string) => store.get(id) || null),
    findActiveBySeatId: vi.fn(async (seatId: SeatId) => {
      for (const reservation of store.values()) {
        if (
          reservation.seatId.equals(seatId) &&
          (reservation.status === ReservationStatus.PENDING ||
            reservation.status === ReservationStatus.CONFIRMED) &&
          !reservation.isExpired()
        ) {
          return reservation;
        }
      }
      return null;
    }),
    save: vi.fn(async (reservation: Reservation) => {
      store.set(reservation.id, reservation);
    }),
    update: vi.fn(async (reservation: Reservation) => {
      store.set(reservation.id, reservation);
    }),
    existsActiveBySeatId: vi.fn(async (seatId: SeatId) => {
      for (const reservation of store.values()) {
        if (
          reservation.seatId.equals(seatId) &&
          (reservation.status === ReservationStatus.PENDING ||
            reservation.status === ReservationStatus.CONFIRMED) &&
          !reservation.isExpired()
        ) {
          return true;
        }
      }
      return false;
    }),
    findByUserId: vi.fn(async (userId: string) => {
      return Array.from(store.values()).filter(
        (r) => r.userId.toString() === userId
      );
    }),
    deleteAll: vi.fn(async () => {
      store.clear();
    }),
  };
};

type MockRepository = ReturnType<typeof createMockRepository>;

describe('ReservationDomainService', () => {
  let mockRepository: MockRepository;
  let service: ReservationDomainService;

  beforeEach(() => {
    mockRepository = createMockRepository();
    service = new ReservationDomainService(mockRepository as unknown as IReservationRepository);
  });

  describe('createReservation', () => {
    it('should successfully create a reservation for available seat', async () => {
      const result = await service.createReservation('user-123', 'seat-A1', 5);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.reservation.userId.toString()).toBe('user-123');
        expect(result.reservation.seatId.toString()).toBe('seat-A1');
        expect(result.reservation.status).toBe(ReservationStatus.PENDING);
        expect(mockRepository.save).toHaveBeenCalled();
      }
    });

    it('should fail when seat is already reserved', async () => {
      // Создаём первую бронь
      await service.createReservation('user-123', 'seat-A1', 5);

      // Пытаемся забронировать то же место другим пользователем
      const result = await service.createReservation('user-456', 'seat-A1', 5);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('already reserved');
      }
    });

    it('should allow different seats for same user', async () => {
      await service.createReservation('user-123', 'seat-A1', 5);
      const result = await service.createReservation('user-123', 'seat-A2', 5);

      expect(result.success).toBe(true);
    });

    it('should set correct expiration time', async () => {
      const beforeCreate = Date.now();
      const result = await service.createReservation('user-123', 'seat-A1', 10);

      if (result.success) {
        const expiresAt = result.reservation.expiresAt.getTime();
        const expectedExpiresAt = beforeCreate + 10 * 60 * 1000;
        const diff = Math.abs(expiresAt - expectedExpiresAt);
        
        // Разница не больше 1 секунды
        expect(diff).toBeLessThan(1000);
      }
    });
  });

  describe('confirmReservation', () => {
    it('should confirm a pending reservation', async () => {
      const createResult = await service.createReservation('user-123', 'seat-A1', 5);
      
      if (createResult.success) {
        const confirmed = await service.confirmReservation(createResult.reservation.id);
        
        expect(confirmed.status).toBe(ReservationStatus.CONFIRMED);
        expect(confirmed.confirmedAt).toBeDefined();
      }
    });

    it('should throw error for non-existent reservation', async () => {
      await expect(service.confirmReservation('non-existent-id'))
        .rejects.toThrow('not found');
    });

    it('should throw error for expired reservation', async () => {
      // Создаём бронь с прошедшим временем
      mockRepository.findActiveBySeatId.mockResolvedValue(null);
      
      const createResult = await service.createReservation('user-123', 'seat-A1', 0);
      
      if (createResult.success) {
        // Имитируем истечение времени
        const expiredReservation = createResult.reservation;
        expiredReservation.expire();
        await mockRepository.update(expiredReservation);
        
        await expect(service.confirmReservation(createResult.reservation.id))
          .rejects.toThrow('expired');
      }
    });
  });

  describe('cancelReservation', () => {
    it('should cancel a pending reservation', async () => {
      const createResult = await service.createReservation('user-123', 'seat-A1', 5);
      
      if (createResult.success) {
        const cancelled = await service.cancelReservation(createResult.reservation.id);
        
        expect(cancelled.status).toBe(ReservationStatus.CANCELLED);
      }
    });

    it('should throw error for non-existent reservation', async () => {
      await expect(service.cancelReservation('non-existent-id'))
        .rejects.toThrow('not found');
    });
  });

  describe('getReservation', () => {
    it('should return reservation by id', async () => {
      const createResult = await service.createReservation('user-123', 'seat-A1', 5);
      
      if (createResult.success) {
        const fetched = await service.getReservation(createResult.reservation.id);
        
        expect(fetched.id).toBe(createResult.reservation.id);
      }
    });

    it('should throw error for non-existent reservation', async () => {
      await expect(service.getReservation('non-existent-id'))
        .rejects.toThrow('not found');
    });
  });

  describe('isSeatAvailable', () => {
    it('should return true for available seat', async () => {
      const available = await service.isSeatAvailable('seat-A1');
      expect(available).toBe(true);
    });

    it('should return false for reserved seat', async () => {
      await service.createReservation('user-123', 'seat-A1', 5);
      
      const available = await service.isSeatAvailable('seat-A1');
      expect(available).toBe(false);
    });
  });
});
