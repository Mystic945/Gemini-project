#!/bin/bash
# ─────────────────────────────────────────────────────────
# FlowMind — Google Cloud Run Deployment Script
# Usage: bash deploy.sh
# ─────────────────────────────────────────────────────────

set -e

# ── Config (edit these) ──────────────────────────────────
PROJECT_ID="your-gcp-project-id"
REGION="us-central1"
SERVICE_NAME="flowmind"
IMAGE="gcr.io/$PROJECT_ID/$SERVICE_NAME"

# ── Step 1: Auth ─────────────────────────────────────────
echo "🔑 Authenticating with Google Cloud..."
gcloud auth configure-docker --quiet

# ── Step 2: Build & push image ───────────────────────────
echo "🐳 Building Docker image..."
docker build -t $IMAGE .

echo "📤 Pushing image to Container Registry..."
docker push $IMAGE

# ── Step 3: Deploy to Cloud Run ──────────────────────────
echo "🚀 Deploying to Cloud Run..."
gcloud run deploy $SERVICE_NAME \
  --image $IMAGE \
  --platform managed \
  --region $REGION \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --max-instances 3 \
  --set-env-vars "GEMINI_API_KEY=$GEMINI_API_KEY" \
  --project $PROJECT_ID

echo ""
echo "✅ Deployment complete!"
echo "🌐 Your app is live at:"
gcloud run services describe $SERVICE_NAME \
  --platform managed \
  --region $REGION \
  --project $PROJECT_ID \
  --format "value(status.url)"
