import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Counter } from 'k6/metrics';

// Кастомные метрики
const successRate = new Rate('success_rate');
const conflictCount = new Counter('conflict_count');

// Конфигурация
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000/api/v1';

// Один и тот же seat для всех - создаём максимальную конкуренцию
const CONTESTED_SEAT = 'seat-A1';

export default function () {
  const payload = JSON.stringify({
    user_id: `user-${__VU}-${__ITER}`, // Уникальный user_id для каждого виртуального пользователя
    seat_id: CONTESTED_SEAT,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const response = http.post(`${BASE_URL}/reserve`, payload, params);

  const success = response.status === 201 || response.status === 409;
  successRate.add(success);

  if (response.status === 201) {
    check(response, {
      'reservation created': (r) => {
        const body = r.json();
        return body.success === true;
      },
    });
  } else if (response.status === 409) {
    conflictCount.add(1);
    check(response, {
      'conflict handled': (r) => {
        const body = r.json();
        return body.success === false && body.error !== undefined;
      },
    });
  } else {
    check(response, {
      'unexpected status': () => false,
    });
  }

  sleep(0.05); // Минимальная задержка для максимальной конкуренции
}

export const options = {
  stages: [
    { duration: '5s', target: 50 },    // Быстрый разгон до 50 пользователей
    { duration: '15s', target: 50 },   // Держим 50 пользователей
    { duration: '5s', target: 100 },   // Пик до 100 пользователей
    { duration: '10s', target: 100 },  // Держим 100 пользователей
    { duration: '5s', target: 0 },     // Остановка
  ],

  thresholds: {
    http_req_duration: ['p(95)<200'],  // 95% запросов < 200ms
    success_rate: ['rate>0.99'],       // 99% успешных ответов (201 или 409)
  },

  // Настройка для высокой конкуренции
  noConnectionReuse: false,
};
