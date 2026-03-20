export interface ReserveRequestDto {
  user_id: string;
  seat_id: string;
}

export interface ReserveResponseDto {
  success: boolean;
  reservation?: {
    id: string;
    user_id: string;
    seat_id: string;
    status: string;
    expires_at: string;
    created_at: string;
  };
  error?: string;
}

export interface GetReservationResponseDto {
  id: string;
  user_id: string;
  seat_id: string;
  status: string;
  created_at: string;
  expires_at: string;
  confirmed_at?: string;
}

export interface HealthResponseDto {
  status: string;
  timestamp: string;
  database: {
    postgres: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
  };
}
