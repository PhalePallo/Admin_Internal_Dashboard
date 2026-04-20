#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=ops/gcp/cloudshell-dashboard-env.sh
source "${SCRIPT_DIR}/cloudshell-dashboard-env.sh"

ATTRIBUTE_MAPPING="${ATTRIBUTE_MAPPING:-google.subject=assertion.sub,attribute.actor=assertion.actor,attribute.repository=assertion.repository,attribute.repository_owner=assertion.repository_owner,attribute.ref=assertion.ref,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id}"
ATTRIBUTE_CONDITION="${ATTRIBUTE_CONDITION:-assertion.repository=='${REPO}' && assertion.ref=='refs/heads/${DEFAULT_BRANCH}'}"
GRANT_RUNTIME_SECRET_ACCESSOR="${GRANT_RUNTIME_SECRET_ACCESSOR:-1}"

require_command() {
  if ! command -v "$1" >/dev/null 2>&1; then
    echo "Missing required command: $1" >&2
    exit 1
  fi
}

ensure_service_account() {
  local account_id="$1"
  local display_name="$2"
  local email="${account_id}@${PROJECT_ID}.iam.gserviceaccount.com"

  if gcloud iam service-accounts describe "${email}" >/dev/null 2>&1; then
    echo "Service account already exists: ${email}"
    return
  fi

  echo "Creating service account: ${email}"
  gcloud iam service-accounts create "${account_id}" \
    --display-name="${display_name}"
}

ensure_workload_identity_pool() {
  if gcloud iam workload-identity-pools describe "${POOL_ID}" \
    --location="global" >/dev/null 2>&1; then
    echo "Workload identity pool already exists: ${POOL_ID}"
    return
  fi

  echo "Creating workload identity pool: ${POOL_ID}"
  gcloud iam workload-identity-pools create "${POOL_ID}" \
    --location="global" \
    --display-name="GitHub Actions Pool"
}

ensure_workload_identity_provider() {
  if gcloud iam workload-identity-pools providers describe "${PROVIDER_ID}" \
    --location="global" \
    --workload-identity-pool="${POOL_ID}" >/dev/null 2>&1; then
    echo "Updating workload identity provider: ${PROVIDER_ID}"
    gcloud iam workload-identity-pools providers update-oidc "${PROVIDER_ID}" \
      --location="global" \
      --workload-identity-pool="${POOL_ID}" \
      --issuer-uri="https://token.actions.githubusercontent.com" \
      --attribute-mapping="${ATTRIBUTE_MAPPING}" \
      --attribute-condition="${ATTRIBUTE_CONDITION}"
    return
  fi

  echo "Creating workload identity provider: ${PROVIDER_ID}"
  gcloud iam workload-identity-pools providers create-oidc "${PROVIDER_ID}" \
    --location="global" \
    --workload-identity-pool="${POOL_ID}" \
    --display-name="Dashboard GitHub Provider" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="${ATTRIBUTE_MAPPING}" \
    --attribute-condition="${ATTRIBUTE_CONDITION}"
}

require_command gcloud

if [[ -z "${PROJECT_NUMBER}" ]]; then
  echo "Could not resolve PROJECT_NUMBER for PROJECT_ID=${PROJECT_ID}" >&2
  echo "Check gcloud auth and project access, then re-source cloudshell-dashboard-env.sh." >&2
  exit 1
fi

echo "Enabling required APIs in ${PROJECT_ID}"
knit_dashboard_enable_apis

ensure_service_account "${DEPLOYER_SA}" "GitHub deployer"
ensure_service_account "${RUNTIME_SA}" "Cloud Run runtime"

echo "Granting deploy roles to ${DEPLOYER_SA_EMAIL}"
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${DEPLOYER_SA_EMAIL}" \
  --role="roles/run.sourceDeveloper"

gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${DEPLOYER_SA_EMAIL}" \
  --role="roles/serviceusage.serviceUsageConsumer"

echo "Allowing ${DEPLOYER_SA_EMAIL} to attach runtime identity ${RUNTIME_SA_EMAIL}"
gcloud iam service-accounts add-iam-policy-binding "${RUNTIME_SA_EMAIL}" \
  --member="serviceAccount:${DEPLOYER_SA_EMAIL}" \
  --role="roles/iam.serviceAccountUser"

echo "Granting Cloud Run builder to ${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"
gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/run.builder"

if [[ "${GRANT_RUNTIME_SECRET_ACCESSOR}" == "1" ]]; then
  echo "Granting Secret Manager accessor to ${RUNTIME_SA_EMAIL}"
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${RUNTIME_SA_EMAIL}" \
    --role="roles/secretmanager.secretAccessor"
fi

ensure_workload_identity_pool
ensure_workload_identity_provider

POOL_NAME="$(gcloud iam workload-identity-pools describe "${POOL_ID}" \
  --location="global" --format='value(name)')"

echo "Allowing GitHub repo ${REPO} to impersonate ${DEPLOYER_SA_EMAIL}"
gcloud iam service-accounts add-iam-policy-binding "${DEPLOYER_SA_EMAIL}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/${POOL_NAME}/attribute.repository/${REPO}"

export GCP_WORKLOAD_IDENTITY_PROVIDER="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"

echo
knit_dashboard_summary
echo
knit_dashboard_github_vars
