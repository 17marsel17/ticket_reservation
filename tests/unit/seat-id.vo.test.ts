import { describe, it, expect } from 'vitest';
import { SeatId } from '../../src/domains/reservation/value-objects/seat-id.vo';

describe('SeatId', () => {
  describe('constructor', () => {
    it('should create a valid SeatId with non-empty string', () => {
      const seatId = new SeatId('seat-A1');
      expect(seatId.value).toBe('seat-A1');
    });

    it('should throw error for empty string', () => {
      expect(() => new SeatId('')).toThrow('SeatId cannot be empty');
    });

    it('should throw error for whitespace-only string', () => {
      expect(() => new SeatId('   ')).toThrow('SeatId cannot be empty');
    });

    it('should throw error for null/undefined', () => {
      expect(() => new SeatId(null as any)).toThrow('SeatId must be a string');
      expect(() => new SeatId(undefined as any)).toThrow('SeatId must be a string');
    });

    it('should throw error for exceeding max length', () => {
      const longString = 'a'.repeat(51);
      expect(() => new SeatId(longString)).toThrow('SeatId cannot exceed 50 characters');
    });

    it('should throw error for invalid characters', () => {
      expect(() => new SeatId('seat@A1')).toThrow('SeatId contains invalid characters');
      expect(() => new SeatId('seat A1')).toThrow('SeatId contains invalid characters');
    });

    it('should trim whitespace from value', () => {
      const seatId = new SeatId('  seat-A1  ');
      expect(seatId.value).toBe('seat-A1');
    });
  });

  describe('equals', () => {
    it('should return true for equal SeatIds', () => {
      const seatId1 = new SeatId('seat-A1');
      const seatId2 = new SeatId('seat-A1');
      expect(seatId1.equals(seatId2)).toBe(true);
    });

    it('should return false for different SeatIds', () => {
      const seatId1 = new SeatId('seat-A1');
      const seatId2 = new SeatId('seat-B2');
      expect(seatId1.equals(seatId2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return the string value', () => {
      const seatId = new SeatId('seat-A1');
      expect(seatId.toString()).toBe('seat-A1');
    });
  });
});
