#!/usr/bin/env bash
# Create required secrets for Knit Admin Dashboard
# Fill in your actual values in the placeholders below

set -euo pipefail

echo "Creating secrets for Knit Admin Dashboard..."

# Required secrets - REPLACE THE PLACEHOLDER VALUES
SECRETS=(
    "SUPABASE_URL|your-supabase-url-here"
    "SUPABASE_KEY|your-supabase-anon-key-here"
    "SUPABASE_SERVICE_ROLE_KEY|your-supabase-service-role-key-here"
    "DESKTOP_SUPABASE_URL|your-desktop-supabase-url-here"
    "DESKTOP_SUPABASE_SERVICE_ROLE_KEY|your-desktop-supabase-service-role-key-here"
    "MOBILE_SUPABASE_URL|your-mobile-supabase-url-here"
    "MOBILE_SUPABASE_SERVICE_ROLE_KEY|your-mobile-supabase-service-role-key-here"
    "DIRECTORY_SUPABASE_URL|your-directory-supabase-url-here"
    "DIRECTORY_SUPABASE_SERVICE_ROLE_KEY|your-directory-supabase-service-role-key-here"
    "JWT_SECRET|your-jwt-secret-here"
    "GEMINI_API_KEY|your-gemini-api-key-here"
)

# Create or update each secret
for secret in "${SECRETS[@]}"; do
    IFS='|' read -r name value <<< "$secret"
    
    if [[ "$value" == *"your-"*"-here" ]]; then
        echo "SKIP: $name - please edit the script and replace the placeholder value"
        continue
    fi
    
    echo "Creating secret: $name"
    
    # Check if secret exists
    if gcloud secrets describe "$name" >/dev/null 2>&1; then
        echo "Secret $name already exists, adding new version..."
        printf '%s' "$value" | gcloud secrets versions add "$name" --data-file=-
    else
        echo "Creating new secret $name..."
        printf '%s' "$value" | gcloud secrets create "$name" --data-file=-
    fi
done

echo "Secret creation complete!"
echo ""
echo "Next steps:"
echo "1. Run: ops/gcp/deploy-dashboard-source.sh"
echo "2. Run: knit_dashboard_github_vars"
echo "3. Add the GitHub variables to your repository"
