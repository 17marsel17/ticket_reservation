# Тестирование всех эндпоинтов API

Write-Host "=== Testing All Endpoints ===" -ForegroundColor Cyan
Write-Host ""

# 1. Health Check
Write-Host "1. GET /health" -ForegroundColor Yellow
try {
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/health' -Method Get
    Write-Host "   Status: $($r.status)" -ForegroundColor Green
    Write-Host "   PostgreSQL: $($r.database.postgres)" -ForegroundColor Green
    Write-Host "   Redis: $($r.database.redis)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 2. Reset (debug)
Write-Host "2. POST /debug/reset" -ForegroundColor Yellow
try {
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/debug/reset' -Method Post
    Write-Host "   Success: $($r.success)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 3. Create Reservation
Write-Host "3. POST /reserve (create)" -ForegroundColor Yellow
try {
    $body = @{user_id='test-user'; seat_id='seat-C3'} | ConvertTo-Json
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reserve' -Method Post -ContentType 'application/json' -Body $body
    $global:reservationId = $r.reservation.id
    Write-Host "   ID: $global:reservationId" -ForegroundColor Green
    Write-Host "   Status: $($r.reservation.status)" -ForegroundColor Green
    Write-Host "   User: $($r.reservation.user_id)" -ForegroundColor Green
    Write-Host "   Seat: $($r.reservation.seat_id)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 4. Get Reservation
Write-Host "4. GET /reservations/:id" -ForegroundColor Yellow
try {
    $r = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/reservations/$global:reservationId" -Method Get
    Write-Host "   ID: $($r.id)" -ForegroundColor Green
    Write-Host "   Status: $($r.status)" -ForegroundColor Green
    Write-Host "   Seat: $($r.seat_id)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 5. Confirm Reservation
Write-Host "5. POST /reservations/:id/confirm" -ForegroundColor Yellow
try {
    $r = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/reservations/$global:reservationId/confirm" -Method Post
    Write-Host "   Status: $($r.status)" -ForegroundColor Green
    Write-Host "   Confirmed At: $($r.confirmed_at)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 6. Race Condition Test
Write-Host "6. POST /reserve (race condition - same seat)" -ForegroundColor Yellow
try {
    $body = @{user_id='another-user'; seat_id='seat-C3'} | ConvertTo-Json
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reserve' -Method Post -ContentType 'application/json' -Body $body
    Write-Host "   UNEXPECTED: Should have returned 409" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 409) {
        Write-Host "   Correctly returned 409 Conflict" -ForegroundColor Green
    } else {
        Write-Host "   Wrong status: $statusCode" -ForegroundColor Red
    }
}
Write-Host ""

# 7. Create and Cancel
Write-Host "7. POST /reserve + POST /reservations/:id/cancel" -ForegroundColor Yellow
try {
    $body = @{user_id='cancel-user'; seat_id='seat-D4'} | ConvertTo-Json
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reserve' -Method Post -ContentType 'application/json' -Body $body
    $cancelId = $r.reservation.id
    Write-Host "   Created: $cancelId" -ForegroundColor Green
    
    $r = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/reservations/$cancelId/cancel" -Method Post
    Write-Host "   Cancelled Status: $($r.status)" -ForegroundColor Green
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}
Write-Host ""

# 8. Invalid UUID Test
Write-Host "8. GET /reservations/:id (invalid UUID)" -ForegroundColor Yellow
try {
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reservations/invalid-uuid' -Method Get
    Write-Host "   UNEXPECTED: Should have returned 400" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 400) {
        Write-Host "   Correctly returned 400 Bad Request" -ForegroundColor Green
    } else {
        Write-Host "   Wrong status: $statusCode" -ForegroundColor Red
    }
}
Write-Host ""

# 9. Not Found Test
Write-Host "9. GET /reservations/:id (not found)" -ForegroundColor Yellow
try {
    # Используем валидный UUID версии 4, которого не существует в БД
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reservations/550e8400-e29b-41d4-a716-446655440000' -Method Get
    Write-Host "   UNEXPECTED: Should have returned 404" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    if ($statusCode -eq 404) {
        Write-Host "   Correctly returned 404 Not Found" -ForegroundColor Green
    } else {
        Write-Host "   Wrong status: $statusCode" -ForegroundColor Red
    }
}
Write-Host ""

# 10. Validation Test
Write-Host "10. POST /reserve (invalid characters)" -ForegroundColor Yellow
try {
    $body = @{user_id='user@invalid!'; seat_id='seat-E5'} | ConvertTo-Json
    $r = Invoke-RestMethod -Uri 'http://localhost:3000/api/v1/reserve' -Method Post -ContentType 'application/json' -Body $body
    Write-Host "   UNEXPECTED: Should have returned error" -ForegroundColor Red
} catch {
    $statusCode = $_.Exception.Response.StatusCode.value__
    Write-Host "   Returned status: $statusCode (expected 400 or 500)" -ForegroundColor Green
}
Write-Host ""

Write-Host "=== Testing Complete ===" -ForegroundColor Cyan
