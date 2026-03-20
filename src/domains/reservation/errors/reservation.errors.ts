export class ReservationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReservationError';
  }
}

export class SeatAlreadyReservedError extends ReservationError {
  constructor(seatId: string) {
    super(`Seat ${seatId} is already reserved`);
    this.name = 'SeatAlreadyReservedError';
  }
}

export class ReservationNotFoundError extends ReservationError {
  constructor(reservationId: string) {
    super(`Reservation ${reservationId} not found`);
    this.name = 'ReservationNotFoundError';
  }
}

export class ReservationExpiredError extends ReservationError {
  constructor(reservationId: string) {
    super(`Reservation ${reservationId} has expired`);
    this.name = 'ReservationExpiredError';
  }
}

export class InvalidReservationError extends ReservationError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidReservationError';
  }
}
