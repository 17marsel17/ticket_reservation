export class UserId {
  private static readonly MAX_LENGTH = 255;
  private static readonly PATTERN = /^[a-zA-Z0-9_-]+$/;
  public readonly value: string;

  constructor(value: string) {
    // Проверка типа
    if (typeof value !== 'string') {
      throw new Error('UserId must be a string');
    }

    // Trim и проверка на пустоту
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      throw new Error('UserId cannot be empty');
    }

    // Проверка максимальной длины
    if (trimmed.length > UserId.MAX_LENGTH) {
      throw new Error(`UserId cannot exceed ${UserId.MAX_LENGTH} characters`);
    }

    // Проверка допустимых символов (только буквы, цифры, _, -)
    if (!UserId.PATTERN.test(trimmed)) {
      throw new Error('UserId contains invalid characters. Only alphanumeric, underscore, and hyphen are allowed');
    }

    this.value = trimmed;
  }

  equals(other: UserId): boolean {
    return this.value === other.value;
  }

  toString(): string {
    return this.value;
  }
}
