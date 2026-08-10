# ============================================================
# FlowMate — Google Cloud Run Deployment Script
# ============================================================
# Usage: .\deploy.ps1 -EmailUser "your@gmail.com" -EmailPass "xxxx xxxx xxxx xxxx"
# ============================================================

param(
    [string]$EmailUser = "",
    [string]$EmailPass = "",
    [string]$ProjectId = "flowmate-501012",
    [string]$Region    = "us-central1",
    [string]$ServiceName = "flowmate",
    [string]$ImageName = "gcr.io/$ProjectId/$ServiceName"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  FlowMate — Google Cloud Run Deployment" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# --- Step 1: Verify gcloud is available ---
Write-Host "[1/7] Checking gcloud CLI..." -ForegroundColor Yellow
try {
    $gcloudVersion = gcloud --version 2>&1 | Select-Object -First 1
    Write-Host "  OK: $gcloudVersion" -ForegroundColor Green
} catch {
    Write-Host "  ERROR: gcloud CLI not found. Please install it first." -ForegroundColor Red
    exit 1
}

# --- Step 2: Set project ---
Write-Host "[2/7] Setting GCP project to $ProjectId..." -ForegroundColor Yellow
gcloud config set project $ProjectId
Write-Host "  OK: Project set to $ProjectId" -ForegroundColor Green

# --- Step 3: Enable APIs ---
Write-Host "[3/7] Enabling required GCP APIs (this may take ~1 min)..." -ForegroundColor Yellow
gcloud services enable `
    cloudbuild.googleapis.com `
    run.googleapis.com `
    containerregistry.googleapis.com `
    --project $ProjectId
Write-Host "  OK: APIs enabled" -ForegroundColor Green

# --- Step 4: Read existing .env values ---
Write-Host "[4/7] Reading server environment variables..." -ForegroundColor Yellow
$envFile = Join-Path $PSScriptRoot "server\.env"
$envContent = Get-Content $envFile -ErrorAction SilentlyContinue
$envMap = @{}
foreach ($line in $envContent) {
    if ($line -match "^([^#=]+)=(.*)$") {
        $envMap[$matches[1].Trim()] = $matches[2].Trim()
    }
}

$mongoUri    = $envMap["MONGODB_URI"]
$geminiKey   = $envMap["GEMINI_API_KEY"]
$fbProjectId = $envMap["FIREBASE_PROJECT_ID"]
$fbPrivKey   = $envMap["FIREBASE_PRIVATE_KEY"]
$fbClientEmail = $envMap["FIREBASE_CLIENT_EMAIL"]

# Use passed params or fallback to env file
if (-not $EmailUser) { $EmailUser = $envMap["EMAIL_USER"] }
if (-not $EmailPass) { $EmailPass = $envMap["EMAIL_PASS"] }

Write-Host "  OK: Env vars loaded" -ForegroundColor Green

# --- Step 5: Build & push via Cloud Build ---
Write-Host "[5/7] Building Docker image via Google Cloud Build (takes 3-8 min)..." -ForegroundColor Yellow
Write-Host "  Image: $ImageName" -ForegroundColor Gray
Push-Location $PSScriptRoot
gcloud builds submit --tag $ImageName .
Pop-Location
Write-Host "  OK: Image built and pushed to $ImageName" -ForegroundColor Green

# --- Step 6: Get the Cloud Run URL first to set CLIENT_URL ---
$deployedUrl = "https://$ServiceName-$(gcloud config get-value project 2>$null).$Region.run.app"

# Compose env vars string
$envVarsList = @(
    "NODE_ENV=production",
    "PORT=8080",
    "MONGODB_URI=$mongoUri",
    "GEMINI_API_KEY=$geminiKey",
    "FIREBASE_PROJECT_ID=$fbProjectId",
    "FIREBASE_CLIENT_EMAIL=$fbClientEmail",
    "EMAIL_USER=$EmailUser",
    "EMAIL_PASS=$EmailPass"
)

# Only add private key if it's not a placeholder
if ($fbPrivKey -and -not $fbPrivKey.Contains("BEGIN PRIVATE KEY-----\n...")) {
    $envVarsList += "FIREBASE_PRIVATE_KEY=$fbPrivKey"
}

$envVarsString = $envVarsList -join ","

# --- Step 7: Deploy to Cloud Run ---
Write-Host "[6/7] Deploying to Cloud Run ($Region)..." -ForegroundColor Yellow
gcloud run deploy $ServiceName `
    --image $ImageName `
    --platform managed `
    --region $Region `
    --allow-unauthenticated `
    --port 8080 `
    --memory 512Mi `
    --cpu 1 `
    --min-instances 0 `
    --max-instances 10 `
    --set-env-vars $envVarsString `
    --project $ProjectId

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host "  DEPLOYMENT COMPLETE!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host ""

# --- Get service URL ---
Write-Host "[7/7] Getting deployed URL..." -ForegroundColor Yellow
$serviceUrl = gcloud run services describe $ServiceName `
    --platform managed `
    --region $Region `
    --format "value(status.url)" `
    --project $ProjectId

Write-Host ""
Write-Host "  FlowMate is live at:" -ForegroundColor Cyan
Write-Host "  $serviceUrl" -ForegroundColor White -BackgroundColor DarkGreen
Write-Host ""
Write-Host "  Health check: $serviceUrl/health" -ForegroundColor Gray
Write-Host ""
Write-Host "  NOTE: Update client/.env VITE_API_URL to: $serviceUrl" -ForegroundColor Yellow
Write-Host "  Then rebuild and redeploy if needed." -ForegroundColor Yellow
Write-Host ""
