import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000/api/v1';

// Сброс данных перед тестом
export function setup() {
  http.post(`${BASE_URL}/debug/reset`);
  return { startTime: Date.now() };
}

export default function () {
  // Создаём 100 бронирований на разные места
  for (let i = 0; i < 100; i++) {
    const payload = JSON.stringify({
      user_id: `user-${i}`,
      seat_id: `seat-${String.fromCharCode(65 + Math.floor(i / 10))}${(i % 10) + 1}`,
    });

    const response = http.post(`${BASE_URL}/reserve`, payload, {
      headers: { 'Content-Type': 'application/json' },
    });

    check(response, {
      'bulk reservation success': (r) => r.status === 201,
    });
  }

  sleep(1);
}

export const options = {
  vus: 1,
  iterations: 1,
};
