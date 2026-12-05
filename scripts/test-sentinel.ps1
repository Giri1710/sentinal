$ErrorActionPreference = "Stop"
$BaseUrl = "http://localhost:5000"

Write-Host "`n=== SENTINEL X AUTOMATED TEST ===" -ForegroundColor Cyan

Write-Host "`n[1] Backend health"
$health = Invoke-RestMethod "$BaseUrl/api/health"
Write-Host "PASS" -ForegroundColor Green

Write-Host "`n[2] Admin login"
$credential = Get-Credential

$loginBody = @{
    email = $credential.UserName
    password = $credential.GetNetworkCredential().Password
} | ConvertTo-Json

$login = Invoke-RestMethod -Uri "$BaseUrl/api/auth/login" -Method POST -ContentType "application/json" -Body $loginBody

$headers = @{ Authorization = "Bearer $($login.token)" }

Write-Host "PASS - Login successful" -ForegroundColor Green

Write-Host "`n[3] Authentication"
$me = Invoke-RestMethod "$BaseUrl/api/auth/me" -Headers $headers
Write-Host "PASS - Role: $($me.user.role)" -ForegroundColor Green

Write-Host "`n[4] Incident history"
$incidents = Invoke-RestMethod "$BaseUrl/api/incidents" -Headers $headers
Write-Host "PASS - Incidents: $($incidents.incidents.Count)" -ForegroundColor Green

Write-Host "`n[5] Audit history"
$audit = Invoke-RestMethod "$BaseUrl/api/recovery/audit" -Headers $headers
Write-Host "PASS - Audit endpoint responded" -ForegroundColor Green

Write-Host "`n[6] Unauthenticated access"
try {
    Invoke-RestMethod "$BaseUrl/api/incidents" | Out-Null
    Write-Host "FAIL - Unauthenticated access allowed" -ForegroundColor Red
} catch {
    if ($_.Exception.Response.StatusCode.value__ -eq 401) {
        Write-Host "PASS - Access blocked" -ForegroundColor Green
    } else {
        throw
    }
}

Write-Host "`n=== TEST COMPLETED ===" -ForegroundColor Cyan
