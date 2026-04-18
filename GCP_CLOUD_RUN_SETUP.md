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

For this workflow to deploy Cloud Run from source, the most practical starting point is:

- `roles/run.admin`
- `roles/iam.serviceAccountUser`

If you tighten this later, validate the deploy workflow after every IAM change.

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

1. Enable the required GCP APIs.
2. Create the deploy service account.
3. Set up Workload Identity Federation for GitHub.
4. Add the GitHub repository variables.
5. Merge to `main` or run the deploy workflow manually.
6. Add your runtime env vars and secrets in Cloud Run.
7. Redeploy once after setting env if needed.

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
