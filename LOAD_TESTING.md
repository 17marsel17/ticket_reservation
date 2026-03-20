# Нагрузочное тестирование с k6

## Установка k6

### Windows (Chocolatey)
```bash
choco install k6
```

### Windows (winget)
```bash
winget install k6
```

### macOS
```bash
brew install k6
```

### Linux
```bash
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update
sudo apt-get install k6
```

## Запуск тестов

### 1. Подготовка
```bash
# Запустить сервис
npm run dev

# В отдельном терминале - запустить Docker
docker-compose up -d
```

### 2. Базовый нагрузочный тест
Тестирует обычную нагрузку с постепенным увеличением пользователей:
```bash
npm run load:test
```

**Параметры:**
- Разгон до 50 пользователей за 10 секунд
- Пик до 100 пользователей
- Длительность: ~100 секунд

### 3. Тест на race condition
Тестирует защиту от одновременного бронирования одного места:
```bash
npm run load:test:race
```

**Параметры:**
- 50-100 одновременных пользователей
- Все пытаются забронировать одно место (`seat-A1`)
- Проверяет, что только один пользователь получает успех

### 4. Массовое бронирование
Тестирует создание множества бронирований:
```bash
npm run load:test:bulk
```

## Интерпретация результатов

### Пример вывода k6
```
     ✓ reservation_success rate > 0.5

     checks.........................: 100.00% ✓ 1234      ✗ 0
     data_received..................: 256 kB  4.3 kB/s
     data_sent......................: 1.2 MB  20 kB/s
     http_req_duration..............: avg=45ms  min=12ms  med=42ms  max=156ms  p(90)=67ms  p(95)=89ms  p(99)=134ms
     http_req_failed................: 0.00%   ✓ 0         ✗ 0
     http_reqs......................: 5432    90.5/s
     reservation_response_time......: avg=43ms  min=10ms  med=40ms  max=150ms  p(90)=65ms  p(95)=85ms  p(99)=130ms
     reservation_success............: 100.00% ✓ 2716      ✗ 0
     vus............................: 50      min=50      max=100
     vus_max........................: 100     min=100     max=100
```

### Ключевые метрики

| Метрика | Описание | Хорошее значение |
|---------|----------|------------------|
| `http_req_duration p(95)` | 95% запросов быстрее | < 500ms |
| `http_req_failed` | Процент ошибок | < 10% |
| `reservation_success` | Успешные бронирования | > 50% |
| `conflict_count` | Конфликты (409) | Зависит от теста |

## Интеграция с Grafana

### 1. Запуск Grafana + InfluxDB
```bash
docker run -d -p 8086:8086 --name influxdb influxdb:1.8
docker run -d -p 3000:3000 --name grafana grafana/grafana
```

### 2. Запуск k6 с выводом в InfluxDB
```bash
k6 run --out influxdb=http://localhost:8086/k6 tests/load/reserve.load-test.js
```

### 3. Настройка Grafana
1. Открыть http://localhost:3000 (admin/admin)
2. Добавить Data Source → InfluxDB
3. URL: `http://influxdb:8086`, Database: `k6`
4. Импортировать дашборд ID: `2587` (официальный k6 dashboard)

## Настройка пороговых значений

В файле теста можно настроить thresholds:

```javascript
export const options = {
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% запросов < 500ms
    http_req_failed: ['rate<0.1'],    // Менее 10% ошибок
    reservation_success: ['rate>0.5'], // Более 50% успешных
  },
};
```

## Тестирование на 50,000 пользователей

Для симуляции 50k пользователей используйте cloud-решения:

### k6 Cloud
```bash
k6 login cloud
k6 cloud --vus 50000 --duration 60s tests/load/reserve.load-test.js
```

### Распределённый запуск (local)
```bash
# Запустить 5 инстансов k6
for i in {1..5}; do
  k6 run --vus 10000 --duration 60s tests/load/reserve.load-test.js &
done
wait
```

## Рекомендации

1. **Перед тестом**: Очистите базу данных (`POST /api/v1/debug/reset`)
2. **Мониторинг**: Следите за потреблением памяти и CPU
3. **Постепенность**: Начинайте с малой нагрузки, увеличивайте постепенно
4. **Race condition**: Тестируйте сценарий с одним местом для проверки блокировок
5. **Длительность**: Для стабильных результатов запускайте тесты минимум на 60 секунд
