export class SeatId {
  private static readonly MAX_LENGTH = 50;
  private static readonly PATTERN = /^[a-zA-Z0-9_-]+$/;
  public readonly value: string;

  constructor(value: string) {
    // Проверка типа
    if (typeof value !== 'string') {
      throw new Error('SeatId must be a string');
    }

    // Trim и проверка на пустоту
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      throw new Error('SeatId cannot be empty');
    }

    // Проверка максимальной длины
    if (trimmed.length > SeatId.MAX_LENGTH) {
      throw new Error(`SeatId cannot exceed ${SeatId.MAX_LENGTH} characters`);
    }

    // Проверка допустимых символов (только буквы, цифры, _, -)
    if (!SeatId.PATTERN.test(trimmed)) {
      throw new Error('SeatId contains invalid characters. Only alphanumeric, underscore, and hyphen are allowed');
    }

    this.value = trimmed;
  }

  equals(other: SeatId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
