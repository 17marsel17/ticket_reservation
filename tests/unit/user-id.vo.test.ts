import { describe, it, expect } from 'vitest';
import { UserId } from '../../src/domains/reservation/value-objects/user-id.vo';

describe('UserId', () => {
  describe('constructor', () => {
    it('should create a valid UserId with non-empty string', () => {
      const userId = new UserId('user-123');
      expect(userId.value).toBe('user-123');
    });

    it('should throw error for empty string', () => {
      expect(() => new UserId('')).toThrow('UserId cannot be empty');
    });

    it('should throw error for whitespace-only string', () => {
      expect(() => new UserId('   ')).toThrow('UserId cannot be empty');
    });

    it('should throw error for null/undefined', () => {
      expect(() => new UserId(null as any)).toThrow('UserId must be a string');
      expect(() => new UserId(undefined as any)).toThrow('UserId must be a string');
    });

    it('should throw error for exceeding max length', () => {
      const longString = 'a'.repeat(256);
      expect(() => new UserId(longString)).toThrow('UserId cannot exceed 255 characters');
    });

    it('should throw error for invalid characters', () => {
      expect(() => new UserId('user@123')).toThrow('UserId contains invalid characters');
      expect(() => new UserId('user 123')).toThrow('UserId contains invalid characters');
    });

    it('should trim whitespace from value', () => {
      const userId = new UserId('  user-123  ');
      expect(userId.value).toBe('user-123');
    });
  });

  describe('equals', () => {
    it('should return true for equal UserIds', () => {
      const userId1 = new UserId('user-123');
      const userId2 = new UserId('user-123');
      expect(userId1.equals(userId2)).toBe(true);
    });

    it('should return false for different UserIds', () => {
      const userId1 = new UserId('user-123');
      const userId2 = new UserId('user-456');
      expect(userId1.equals(userId2)).toBe(false);
    });
  });

  describe('toString', () => {
    it('should return the string value', () => {
      const userId = new UserId('user-123');
      expect(userId.toString()).toBe('user-123');
    });
  });
});
