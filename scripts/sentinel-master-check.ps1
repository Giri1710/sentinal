$ErrorActionPreference = "Continue"
$Base = "http://localhost:5000"
$Results = [System.Collections.Generic.List[object]]::new()

function Add-Result($Task, $Status, $Details) {
    $Results.Add([PSCustomObject]@{
        Task = $Task
        Status = $Status
        Details = $Details
    })
    $color = if ($Status -eq "PASS") { "Green" } elseif ($Status -eq "BLOCKED") { "Yellow" } else { "Red" }
    Write-Host "$Status : $Task - $Details" -ForegroundColor $color
}

Write-Host "`n========== SENTINEL X MASTER CHECK ==========" -ForegroundColor Cyan

# 1. Backend
try {
    Invoke-RestMethod "$Base/api/health" | Out-Null
    Add-Result "Backend" "PASS" "Health endpoint responding"
} catch {
    Add-Result "Backend" "FAIL" $_.Exception.Message
}

# 2. Frontend build
try {
    Push-Location .\frontend
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed" }
    Pop-Location
    Add-Result "React dashboard build" "PASS" "Production build successful"
} catch {
    Pop-Location -ErrorAction SilentlyContinue
    Add-Result "React dashboard build" "FAIL" $_.Exception.Message
}

# 3. Prometheus
try {
    Invoke-WebRequest "http://localhost:9090/-/healthy" | Out-Null
    Add-Result "Prometheus" "PASS" "Healthy"
} catch {
    Add-Result "Prometheus" "FAIL" "Not responding"
}

# 4. Admin login
$adminHeaders = $null
try {
    $admin = Get-Credential -Message "Enter Admin credentials"
    $body = @{
        email = $admin.UserName
        password = $admin.GetNetworkCredential().Password
    } | ConvertTo-Json

    $login = Invoke-RestMethod "$Base/api/auth/login" `
        -Method POST -ContentType "application/json" -Body $body

    $adminHeaders = @{ Authorization = "Bearer $($login.token)" }
    Add-Result "Admin authentication" "PASS" "Admin login successful"
} catch {
    Add-Result "Admin authentication" "FAIL" "Login failed"
}

# 5. Incident and audit APIs
if ($adminHeaders) {
    try {
        $incidents = Invoke-RestMethod "$Base/api/incidents" -Headers $adminHeaders
        Add-Result "Incident history" "PASS" "$($incidents.incidents.Count) incidents"
    } catch {
        Add-Result "Incident history" "FAIL" $_.Exception.Message
    }

    try {
        Invoke-RestMethod "$Base/api/recovery/audit" -Headers $adminHeaders | Out-Null
        Add-Result "Audit history" "PASS" "API responding"
    } catch {
        Add-Result "Audit history" "FAIL" $_.Exception.Message
    }
}

# 6. Email configuration (values are never displayed)
try {
    $envText = Get-Content .\.env -Raw
    $emailUser = $envText -match '(?m)^EMAIL_USER=.+'
    $emailPass = $envText -match '(?m)^EMAIL_PASS=.+'
    $approver = $envText -match '(?m)^APPROVER_EMAIL=.+'

    if ($emailUser -and $emailPass -and $approver) {
        Add-Result "Approval email configuration" "PASS" "Required settings present"
    } else {
        Add-Result "Approval email configuration" "BLOCKED" "Configure EMAIL_USER, EMAIL_PASS and APPROVER_EMAIL in .env"
    }
} catch {
    Add-Result "Approval email configuration" "BLOCKED" ".env unavailable"
}

# 7. Member 2 integration / Git
try {
    $branch = git branch --show-current
    $changes = git status --short
    Add-Result "Git integration" "PASS" "Current branch: $branch; inspect working-tree changes before merging"
    if ($changes) {
        Write-Host "`nGit changes:" -ForegroundColor Yellow
        $changes
    }
} catch {
    Add-Result "Git integration" "BLOCKED" "Git status unavailable"
}

# 8. Docker
try {
    $dockerState = docker inspect -f '{{.State.Running}}' sentinel-prometheus 2>$null
    if ($dockerState -eq "true") {
        Add-Result "Docker" "PASS" "Prometheus container running"
    } else {
        Add-Result "Docker" "FAIL" "Prometheus container is not running"
    }
} catch {
    Add-Result "Docker" "BLOCKED" "Container unavailable"
}

# 9. Demo files
$requiredFiles = @(
    "README.md",
    "docs/API_CONTRACT.md",
    "docker-compose.yml",
    "monitoring/prometheus.yml"
)

foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Add-Result "File: $file" "PASS" "Present"
    } else {
        Add-Result "File: $file" "FAIL" "Missing"
    }
}

# 10. Deployment readiness
$renderConfig = Test-Path "render.yaml"
if ($renderConfig) {
    Add-Result "Deployment configuration" "PASS" "render.yaml present; cloud deployment still requires credentials"
} else {
    Add-Result "Deployment configuration" "BLOCKED" "No render.yaml; cloud deployment not performed"
}

# Final report
Write-Host "`n========== FINAL READINESS REPORT ==========" -ForegroundColor Cyan
$Results | Format-Table -Wrap -AutoSize

$Results | Export-Csv ".\sentinel-final-report.csv" -NoTypeInformation

Write-Host "Report saved: sentinel-final-report.csv" -ForegroundColor Green
Write-Host "PASS: $(@($Results | Where-Object Status -eq 'PASS').Count)"
Write-Host "FAIL: $(@($Results | Where-Object Status -eq 'FAIL').Count)"
Write-Host "BLOCKED: $(@($Results | Where-Object Status -eq 'BLOCKED').Count)"
Write-Host "`nNo cloud deployment, PR merge, or real recovery was performed automatically." -ForegroundColor Yellow
