#!/usr/bin/env bash
# Source from Google Cloud Shell:
#   source ops/gcp/cloudshell-dashboard-env.sh

if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
  echo "Source this file instead:"
  echo "  source ops/gcp/cloudshell-dashboard-env.sh"
  exit 1
fi

export PROJECT_ID="${PROJECT_ID:-knitadmindashboard}"
export REGION="${REGION:-us-central1}"
export SERVICE="${SERVICE:-knit-admin}"
export POOL_ID="${POOL_ID:-github}"
export PROVIDER_ID="${PROVIDER_ID:-knit-dashboard-main}"
export DEPLOYER_SA="${DEPLOYER_SA:-github-deployer}"
export RUNTIME_SA="${RUNTIME_SA:-cloud-run-runtime}"
export REPO="${REPO:-PhalePallo/KnitCash_Admin_Internal_Dashboard}"
export DEFAULT_BRANCH="${DEFAULT_BRANCH:-main}"

if command -v gcloud >/dev/null 2>&1; then
  gcloud config set project "${PROJECT_ID}" >/dev/null 2>&1 || true
  PROJECT_NUMBER="$(
    gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)' 2>/dev/null || true
  )"
else
  PROJECT_NUMBER=""
fi

export PROJECT_NUMBER
export DEPLOYER_SA_EMAIL="${DEPLOYER_SA}@${PROJECT_ID}.iam.gserviceaccount.com"
export RUNTIME_SA_EMAIL="${RUNTIME_SA}@${PROJECT_ID}.iam.gserviceaccount.com"

if [[ -n "${PROJECT_NUMBER}" ]]; then
  export GCP_WORKLOAD_IDENTITY_PROVIDER="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/${POOL_ID}/providers/${PROVIDER_ID}"
else
  export GCP_WORKLOAD_IDENTITY_PROVIDER=""
fi

knit_dashboard_summary() {
  cat <<EOF
Dashboard Cloud Shell environment
PROJECT_ID=${PROJECT_ID}
PROJECT_NUMBER=${PROJECT_NUMBER:-<not resolved>}
REGION=${REGION}
SERVICE=${SERVICE}
POOL_ID=${POOL_ID}
PROVIDER_ID=${PROVIDER_ID}
DEPLOYER_SA_EMAIL=${DEPLOYER_SA_EMAIL}
RUNTIME_SA_EMAIL=${RUNTIME_SA_EMAIL}
REPO=${REPO}
DEFAULT_BRANCH=${DEFAULT_BRANCH}
GCP_WORKLOAD_IDENTITY_PROVIDER=${GCP_WORKLOAD_IDENTITY_PROVIDER:-<not resolved>}
EOF
}

knit_dashboard_github_vars() {
  cat <<EOF
Add these GitHub Actions repository variables:

GCP_PROJECT_ID=${PROJECT_ID}
GCP_REGION=${REGION}
GCP_WORKLOAD_IDENTITY_PROVIDER=${GCP_WORKLOAD_IDENTITY_PROVIDER:-<run after PROJECT_NUMBER resolves>}
GCP_SERVICE_ACCOUNT_EMAIL=${DEPLOYER_SA_EMAIL}
CLOUD_RUN_SERVICE=${SERVICE}
EOF
}

knit_dashboard_enable_apis() {
  gcloud services enable \
    run.googleapis.com \
    cloudbuild.googleapis.com \
    artifactregistry.googleapis.com \
    iam.googleapis.com \
    iamcredentials.googleapis.com \
    sts.googleapis.com \
    secretmanager.googleapis.com \
    cloudresourcemanager.googleapis.com
}

knit_dashboard_summary
