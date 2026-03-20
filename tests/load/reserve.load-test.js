import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Кастомные метрики
const reservationSuccessRate = new Rate('reservation_success');
const reservationResponseTime = new Trend('reservation_response_time');

// Конфигурация
const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000/api/v1';
const TOTAL_SEATS = 100;

// Генерация случайного seat_id
function getRandomSeat() {
  const row = String.fromCharCode(65 + Math.floor(Math.random() * 5)); // A-E
  const number = Math.floor(Math.random() * 20) + 1; // 1-20
  return `seat-${row}${number}`;
}

// Генерация случайного user_id
function getRandomUserId() {
  return `user-${Math.floor(Math.random() * 10000)}`;
}

// Сценарий бронирования
export function reserveScenario() {
  const payload = JSON.stringify({
    user_id: getRandomUserId(),
    seat_id: getRandomSeat(),
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const startTime = Date.now();
  const response = http.post(`${BASE_URL}/reserve`, payload, params);
  const responseTime = Date.now() - startTime;

  reservationResponseTime.add(responseTime);

  const success = check(response, {
    'status is 201 or 409': (r) => r.status === 201 || r.status === 409,
  });

  reservationSuccessRate.add(success);

  if (response.status === 201) {
    check(response, {
      'reservation created successfully': (r) => {
        const body = r.json();
        return body.success === true && body.reservation !== undefined;
      },
    });
  } else if (response.status === 409) {
    check(response, {
      'conflict handled correctly': (r) => {
        const body = r.json();
        return body.success === false && body.error !== undefined;
      },
    });
  }

  sleep(0.1); // Небольшая задержка между запросами
}

// Сценарий проверки здоровья
export function healthCheckScenario() {
  const response = http.get(`${BASE_URL}/health`);

  check(response, {
    'health status is 200': (r) => r.status === 200,
    'postgres connected': (r) => {
      const body = r.json();
      return body.database?.postgres === 'connected';
    },
    'redis connected': (r) => {
      const body = r.json();
      return body.database?.redis === 'connected';
    },
  });

  sleep(0.5);
}

// Основной экспорт сценариев
export default function () {
  reserveScenario();
}

// Опции для различных сценариев нагрузки
export const options = {
  // Базовый тест - 10 секунд
  stages: [
    { duration: '10s', target: 10 },   // Разгон до 10 пользователей
    { duration: '20s', target: 50 },   // Разгон до 50 пользователей
    { duration: '30s', target: 50 },   // Держим 50 пользователей
    { duration: '10s', target: 100 },  // Пик до 100 пользователей
    { duration: '20s', target: 100 },  // Держим 100 пользователей
    { duration: '10s', target: 0 },    // Остановка
  ],

  // Пороговые значения
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% запросов < 500ms
    http_req_failed: ['rate<0.1'],    // Менее 10% ошибок
    reservation_success: ['rate>0.5'], // Более 50% успешных бронирований
    reservation_response_time: ['p(95)<300'], // 95% бронирований < 300ms
  },

  // Настройки
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};
