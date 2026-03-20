import { Reservation } from '../../domains/reservation/entities';
import { GetReservationResponseDto, ReserveResponseDto } from '../dtos/reserve.dto';

export class ReservationMapper {
  static toGetReservationResponse(reservation: Reservation): GetReservationResponseDto {
    return {
      id: reservation.id,
      user_id: reservation.userId.toString(),
      seat_id: reservation.seatId.toString(),
      status: reservation.status,
      created_at: reservation.createdAt.toISOString(),
      expires_at: reservation.expiresAt.toISOString(),
      confirmed_at: reservation.confirmedAt?.toISOString(),
    };
  }

  static toReserveResponse(
    reservation: Reservation,
    success: true
  ): ReserveResponseDto {
    return {
      success,
      reservation: {
        id: reservation.id,
        user_id: reservation.userId.toString(),
        seat_id: reservation.seatId.toString(),
        status: reservation.status,
        expires_at: reservation.expiresAt.toISOString(),
        created_at: reservation.createdAt.toISOString(),
      },
    };
  }

  static toReserveErrorResponse(error: string): ReserveResponseDto {
    return {
      success: false,
      error,
    };
  }
}
