# GCP Cloud Run Setup

This project now supports a cheap deployment path:

- CI on GitHub Actions
- CD from GitHub Actions to a single Cloud Run service
- Google authentication through Workload Identity Federation
- No long-lived GCP JSON key stored in GitHub

## Why this shape

For this repository, the cheapest simple setup is usually one Cloud Run service that:

- serves the built React app
- exposes the Express API under `/api`
- scales to zero when idle

That keeps hosting, deployment, and runtime configuration much simpler than splitting frontend and backend across multiple products.

## What gets deployed

- [Dockerfile](Dockerfile) builds:
  - `frontend/dist`
  - `backend/dist`
- [backend/src/app.ts](backend/src/app.ts) now serves the built frontend when it exists
- [deploy-cloud-run.yml](.github/workflows/deploy-cloud-run.yml) deploys from source to Cloud Run

## GitHub repository variables

Create these repository variables in GitHub:

- `GCP_PROJECT_ID`
- `GCP_REGION`
- `GCP_WORKLOAD_IDENTITY_PROVIDER`
- `GCP_SERVICE_ACCOUNT_EMAIL`
- `CLOUD_RUN_SERVICE`

If you are using Google Cloud Shell for this dashboard, source
[ops/gcp/cloudshell-dashboard-env.sh](ops/gcp/cloudshell-dashboard-env.sh) first.
It preloads the current project defaults and prints the exact GitHub Actions
variable values to copy.

The repo also includes two GCP setup scripts:

- [ops/gcp/setup-dashboard-iam.sh](ops/gcp/setup-dashboard-iam.sh)
- [ops/gcp/deploy-dashboard-source.sh](ops/gcp/deploy-dashboard-source.sh)

These let you do the first GCP setup and the first manual Cloud Run deploy from
Google Cloud Shell without retyping long `gcloud` commands.

Example values:

- `GCP_PROJECT_ID=my-gcp-project`
- `GCP_REGION=us-central1`
- `GCP_WORKLOAD_IDENTITY_PROVIDER=projects/123456789/locations/global/workloadIdentityPools/github/providers/github`
- `GCP_SERVICE_ACCOUNT_EMAIL=github-deployer@my-gcp-project.iam.gserviceaccount.com`
- `CLOUD_RUN_SERVICE=knit-admin`

For the current dashboard setup, the defaults are:

- `GCP_PROJECT_ID=knitadmindashboard`
- `GCP_REGION=us-central1`
- `CLOUD_RUN_SERVICE=knit-admin`
- `GCP_SERVICE_ACCOUNT_EMAIL=github-deployer@knitadmindashboard.iam.gserviceaccount.com`

## Recommended GCP APIs

Enable these APIs in your GCP project:

- IAM API
- Cloud Resource Manager API
- IAM Service Account Credentials API
- Security Token Service API
- Cloud Run Admin API
- Cloud Build API
- Artifact Registry API

If you plan to store application secrets in GCP, also enable:

- Secret Manager API

## Recommended identity setup

### 1. Create a dedicated deploy service account

Example:

```text
github-deployer@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

### 2. Grant the deploy service account the minimum practical roles

For this workflow to deploy Cloud Run from source, the least-privilege starting
point is:

- `roles/run.sourceDeveloper` on the project
- `roles/serviceusage.serviceUsageConsumer` on the project
- `roles/iam.serviceAccountUser` on the Cloud Run runtime service account

If the runtime service needs to read Secret Manager secrets, also grant the
runtime service account:

- `roles/secretmanager.secretAccessor`

### 3. Grant the Cloud Run builder role to the default build identity

Cloud Run source deployments use Cloud Build behind the scenes. Grant:

- `roles/run.builder`

to:

```text
PROJECT_NUMBER-compute@developer.gserviceaccount.com
```

### 4. Create a workload identity pool and GitHub provider

Use a dedicated pool/provider for GitHub Actions.

A good starting attribute condition is:

```text
assertion.repository=='OWNER/REPO' && assertion.ref=='refs/heads/main'
```

You can tighten this further if you want to scope it to a specific workflow.

### 5. Allow the GitHub principal to impersonate the deploy service account

Grant `roles/iam.workloadIdentityUser` on the deploy service account to the GitHub pool principal that matches your repo condition.

## Recommended runtime settings

The deploy workflow currently pushes these Cloud Run settings:

- unauthenticated access enabled
- `cpu=1`
- `memory=512Mi`
- `min-instances=0`
- `max-instances=2`
- `concurrency=40`

That is a good low-cost default for an internal admin dashboard.

## Application configuration

The workflow only deploys code. It does not push your app secrets from GitHub into Cloud Run.

That is deliberate.

The safer setup is:

1. Deploy once.
2. Configure backend environment variables directly in Cloud Run or via Secret Manager.
3. Keep GitHub responsible for code deploys, not secret storage.

Important backend values include:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DESKTOP_SUPABASE_URL`
- `DESKTOP_SUPABASE_SERVICE_ROLE_KEY`
- `MOBILE_SUPABASE_URL`
- `MOBILE_SUPABASE_SERVICE_ROLE_KEY`
- `DIRECTORY_SUPABASE_URL`
- `DIRECTORY_SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`
- `AI_PROVIDER`
- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `GEMINI_API_BASE_URL`

If you use a custom domain or separate frontend host later, also set:

- `FRONTEND_URL`

For the included single-service setup, the frontend already talks to the API via `/api`.

## Recommended Cloud Shell flow

Because these helper scripts live in the repository, start by cloning the
GitHub repo into Cloud Shell:

```bash
git clone https://github.com/PhalePallo/KnitCash_Admin_Internal_Dashboard.git
cd KnitCash_Admin_Internal_Dashboard
source ops/gcp/cloudshell-dashboard-env.sh
```

This prints the resolved dashboard defaults. You can reprint them any time with:

```bash
knit_dashboard_summary
knit_dashboard_github_vars
```

### 1. Set up IAM, APIs, and GitHub OIDC

Run:

```bash
ops/gcp/setup-dashboard-iam.sh
```

This script:

- enables required APIs
- creates the deployer and runtime service accounts if they do not exist
- grants the deployer roles required for Cloud Run source deploys
- grants `roles/run.builder` to the default Cloud Build identity
- creates or updates the workload identity pool/provider for GitHub Actions
- grants the GitHub repo permission to impersonate the deployer service account
- grants `roles/secretmanager.secretAccessor` to the runtime service account

If you want to skip the project-level Secret Manager accessor grant and manage
per-secret access yourself later, run:

```bash
GRANT_RUNTIME_SECRET_ACCESSOR=0 ops/gcp/setup-dashboard-iam.sh
```

### 2. Create the runtime secrets in Secret Manager

At minimum, create these secrets before the first deploy:

- `SUPABASE_URL`
- `SUPABASE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `DESKTOP_SUPABASE_URL`
- `DESKTOP_SUPABASE_SERVICE_ROLE_KEY`
- `MOBILE_SUPABASE_URL`
- `MOBILE_SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`

Optional but recommended:

- `DIRECTORY_SUPABASE_URL`
- `DIRECTORY_SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

Create a new secret:

```bash
printf '%s' 'replace-me' | gcloud secrets create SECRET_NAME --data-file=-
```

Add a new version to an existing secret:

```bash
printf '%s' 'replace-me' | gcloud secrets versions add SECRET_NAME --data-file=-
```

### 3. Run the first manual Cloud Run deploy

After the required secrets exist, run:

```bash
ops/gcp/deploy-dashboard-source.sh
```

This script:

- verifies that the required secrets exist
- deploys the repo root to Cloud Run from source
- attaches the runtime service account
- configures the safe low-cost runtime flags already used in GitHub Actions
- wires the Secret Manager secrets into the Cloud Run service
- prints the deployed service URL and `/health` check

The script sets these non-secret env vars:

- `NODE_ENV=production`
- `AI_PROVIDER=google-gemini-api`
- `GEMINI_MODEL=gemini-2.5-flash`
- `GEMINI_API_BASE_URL=https://generativelanguage.googleapis.com`

### 4. Add GitHub repository variables

Copy the values printed by:

```bash
knit_dashboard_github_vars
```

into GitHub `Settings > Secrets and variables > Actions > Variables`.

### 5. Let GitHub Actions take over future deploys

After the first manual deploy succeeds and the GitHub repository variables are
set, future pushes to `main` can use
[deploy-cloud-run.yml](.github/workflows/deploy-cloud-run.yml).

## Suggested region choice

For the cheapest option, `us-central1` is often the best price anchor.

For the best real-world behavior, prefer the same region as:

- your Supabase project, or
- the closest region to your admin users

If cost and latency conflict, co-locating with your database is usually the better call.

## How deploys work

### CI

[ci.yml](.github/workflows/ci.yml) runs:

- backend `npm test`
- backend `npm run build`
- frontend `npm run lint`
- frontend `npm run build`

### CD

[deploy-cloud-run.yml](.github/workflows/deploy-cloud-run.yml) runs on:

- pushes to `main`
- manual dispatch

It:

1. validates required GitHub repository variables
2. authenticates to GCP using OIDC
3. deploys the repo root to Cloud Run from source
4. checks `GET /health`

## GitHub protection

Set branch protection on `main` and require the `CI` workflow to pass before merge.

That gives you the cheapest meaningful guardrail without adding more infrastructure.

## First deployment checklist

1. Clone the GitHub repo into Cloud Shell.
2. Source [ops/gcp/cloudshell-dashboard-env.sh](ops/gcp/cloudshell-dashboard-env.sh).
3. Run [ops/gcp/setup-dashboard-iam.sh](ops/gcp/setup-dashboard-iam.sh).
4. Create the required Secret Manager secrets.
5. Run [ops/gcp/deploy-dashboard-source.sh](ops/gcp/deploy-dashboard-source.sh).
6. Add the GitHub repository variables.
7. Re-run the GitHub deploy workflow once if you want to validate GitHub OIDC end to end.

## Cost notes

As of April 17, 2026:

- Cloud Run pricing page says services have an always-free tier including 2 million requests per month and free CPU/RAM usage thresholds, then pay-as-you-go beyond that.
- Cloud Build pricing says each billing account includes 2,500 free build-minutes per month.
- Artifact Registry pricing says storage is free up to 0.5 GB, then billed beyond that.

For an internal dashboard with light traffic and a small image count, this is usually a very low-cost setup.

## Sources

- Cloud Run pricing: https://cloud.google.com/run/pricing
- Cloud Build pricing: https://cloud.google.com/build/pricing
- Artifact Registry pricing: https://cloud.google.com/artifact-registry/pricing
- Workload Identity Federation overview: https://cloud.google.com/iam/docs/workload-identity-federation
- Workload Identity Federation with deployment pipelines: https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines
- Cloud Run deploy from source: https://cloud.google.com/run/docs/deploying-source-code
- `google-github-actions/deploy-cloudrun`: https://github.com/google-github-actions/deploy-cloudrun
