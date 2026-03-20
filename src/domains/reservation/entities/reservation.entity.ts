import { UserId, SeatId, ReservationStatus } from '../value-objects';

export interface ReservationProps {
  id: string;
  userId: UserId;
  seatId: SeatId;
  status: ReservationStatus;
  createdAt: Date;
  expiresAt: Date;
  confirmedAt?: Date;
}

export class Reservation {
  public readonly id: string;
  public readonly userId: UserId;
  public readonly seatId: SeatId;
  public status: ReservationStatus;
  public readonly createdAt: Date;
  public readonly expiresAt: Date;
  public confirmedAt?: Date;

  constructor(props: ReservationProps) {
    this.id = props.id;
    this.userId = props.userId;
    this.seatId = props.seatId;
    this.status = props.status;
    this.createdAt = props.createdAt;
    this.expiresAt = props.expiresAt;
    this.confirmedAt = props.confirmedAt;
  }

  isExpired(): boolean {
    if (this.status === ReservationStatus.EXPIRED) {
      return true;
    }
    return new Date() > this.expiresAt;
  }

  canBeConfirmed(): boolean {
    return this.status === ReservationStatus.PENDING && !this.isExpired();
  }

  confirm(): void {
    if (!this.canBeConfirmed()) {
      throw new Error('Cannot confirm reservation: invalid status or expired');
    }
    this.status = ReservationStatus.CONFIRMED;
    this.confirmedAt = new Date();
  }

  cancel(): void {
    if (this.status !== ReservationStatus.PENDING) {
      throw new Error('Can only cancel pending reservations');
    }
    this.status = ReservationStatus.CANCELLED;
  }

  expire(): void {
    this.status = ReservationStatus.EXPIRED;
  }

  toObject(): ReservationProps {
    return {
      id: this.id,
      userId: this.userId,
      seatId: this.seatId,
      status: this.status,
      createdAt: this.createdAt,
      expiresAt: this.expiresAt,
      confirmedAt: this.confirmedAt,
    };
  }
}
