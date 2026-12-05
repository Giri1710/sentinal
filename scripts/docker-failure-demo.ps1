Write-Host "=== SENTINEL X FAILURE DEMO ===" -ForegroundColor Cyan

docker compose ps

Write-Host "`nStopping Prometheus for failure simulation..."
docker compose stop prometheus

Start-Sleep -Seconds 5

Write-Host "`nChecking container status..."
docker compose ps -a

Write-Host "`nRestarting Prometheus..."
docker compose start prometheus

Start-Sleep -Seconds 5

Write-Host "`nChecking Prometheus..."
try {
    $response = Invoke-WebRequest "http://localhost:9090/-/healthy"
    Write-Host "PASS: Prometheus recovered" -ForegroundColor Green
} catch {
    Write-Host "Prometheus is not healthy yet. Check Docker logs." -ForegroundColor Yellow
    docker compose logs --tail=30 prometheus
}

Write-Host "`n=== FAILURE DEMO FINISHED ===" -ForegroundColor Cyan
