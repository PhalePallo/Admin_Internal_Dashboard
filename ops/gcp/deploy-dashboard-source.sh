#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
# shellcheck source=ops/gcp/cloudshell-dashboard-env.sh
source "${SCRIPT_DIR}/cloudshell-dashboard-env.sh"

DEFAULT_RUNTIME_ENV_VARS="${DEFAULT_RUNTIME_ENV_VARS:-NODE_ENV=production,AI_PROVIDER=google-gemini-api,GEMINI_MODEL=gemini-2.5-flash,GEMINI_API_BASE_URL=https://generativelanguage.googleapis.com}"
DEFAULT_REQUIRED_SECRETS=(
  SUPABASE_URL
  SUPABASE_KEY
  SUPABASE_SERVICE_ROLE_KEY
  DESKTOP_SUPABASE_URL
  DESKTOP_SUPABASE_SERVICE_ROLE_KEY
  MOBILE_SUPABASE_URL
  MOBILE_SUPABASE_SERVICE_ROLE_KEY
  JWT_SECRET
)
DEFAULT_OPTIONAL_SECRETS=(
  DIRECTORY_SUPABASE_URL
  DIRECTORY_SUPABASE_SERVICE_ROLE_KEY
  GEMINI_API_KEY
)

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

ensure_secret_exists() {
  local secret_name="$1"
  gcloud secrets describe "${secret_name}" >/dev/null 2>&1
}

join_by_comma() {
  local IFS=","
  echo "$*"
}

require_command gcloud

missing_secrets=()
for secret_name in "${DEFAULT_REQUIRED_SECRETS[@]}"; do
  if ! ensure_secret_exists "${secret_name}"; then
    missing_secrets+=("${secret_name}")
  fi
done

if (( ${#missing_secrets[@]} > 0 )); then
  echo "Missing required Secret Manager secrets in ${PROJECT_ID}:" >&2
  for secret_name in "${missing_secrets[@]}"; do
    echo "  - ${secret_name}" >&2
  done
  echo >&2
  echo "Create them first, for example:" >&2
  echo "  printf '%s' 'your-value' | gcloud secrets create SECRET_NAME --data-file=-" >&2
  echo "  printf '%s' 'updated-value' | gcloud secrets versions add SECRET_NAME --data-file=-" >&2
  exit 1
fi

required_secret_mappings=()
for secret_name in "${DEFAULT_REQUIRED_SECRETS[@]}"; do
  required_secret_mappings+=("${secret_name}=${secret_name}:latest")
done

optional_secret_mappings=()
for secret_name in "${DEFAULT_OPTIONAL_SECRETS[@]}"; do
  if ensure_secret_exists "${secret_name}"; then
    optional_secret_mappings+=("${secret_name}=${secret_name}:latest")
  fi
done

all_secret_mappings=("${required_secret_mappings[@]}")
if (( ${#optional_secret_mappings[@]} > 0 )); then
  all_secret_mappings+=("${optional_secret_mappings[@]}")
fi

secret_arg="$(join_by_comma "${all_secret_mappings[@]}")"

echo "Deploying ${SERVICE} to Cloud Run from source in ${ROOT_DIR}"
gcloud run deploy "${SERVICE}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --source="${ROOT_DIR}" \
  --service-account="${RUNTIME_SA_EMAIL}" \
  --allow-unauthenticated \
  --port="8080" \
  --cpu="1" \
  --memory="512Mi" \
  --min-instances="0" \
  --max-instances="2" \
  --concurrency="40" \
  --update-env-vars="${DEFAULT_RUNTIME_ENV_VARS}" \
  --update-secrets="${secret_arg}"

SERVICE_URL="$(gcloud run services describe "${SERVICE}" \
  --project="${PROJECT_ID}" \
  --region="${REGION}" \
  --format='value(status.url)')"

echo
echo "Deployment complete:"
echo "SERVICE_URL=${SERVICE_URL}"
echo "Health check:"
echo "  curl \"${SERVICE_URL}/health\""
