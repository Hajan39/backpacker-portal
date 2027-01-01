#!/bin/bash
# Lets a workflow read one service of Google without a stored key (docs/seo.md). The
# owner runs it in Cloud Shell: bash google-setup.sh search, analytics, speed or more of
# them. It may run again and goes on where it stopped. What it prints are names, not
# secrets.
set -eo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
# The number of this repository, which stays when it is renamed.
REPO=950071826

if [ $# = 0 ] || printf '%s\n' "$@" | grep -qvxE 'search|analytics|speed'; then
  echo "Použití: google-setup.sh search analytics speed"
  exit 1
fi
project=$(gcloud projects list --filter="projectId:bpp-seo-*" --sort-by=createTime --limit=1 --format="value(projectId)")
if [ -z "$project" ]; then
  project="bpp-seo-$RANDOM$RANDOM"
  gcloud projects create "$project" --name="Backpacker SEO"
fi
export CLOUDSDK_CORE_PROJECT="$project"
number=$(gcloud projects describe "$project" --format="value(projectNumber)")
printed=""

for service in "$@"; do
  case "$service" in
    search) name=search-console apis=(searchconsole.googleapis.com) ;;
    analytics) name=google-analytics apis=(analyticsdata.googleapis.com analyticsadmin.googleapis.com) ;;
    speed) name=page-speed apis=(pagespeedonline.googleapis.com) ;;
  esac
  workflow="Hajan39/backpacker-portal/.github/workflows/seo-$service.yml@refs/heads/main"
  account="$name@$project.iam.gserviceaccount.com"
  in_pool=(--location=global "--workload-identity-pool=$name")
  pool="projects/$number/locations/global/workloadIdentityPools/$name"

  gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com "${apis[@]}"
  gcloud iam service-accounts describe "$account" >/dev/null 2>&1 ||
    gcloud iam service-accounts create "$name" --display-name="$name, read only"
  gcloud iam workload-identity-pools describe "$name" --location=global >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools create "$name" --location=global
  gcloud iam workload-identity-pools providers describe github "${in_pool[@]}" >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools providers create-oidc github "${in_pool[@]}" \
      --issuer-uri="https://token.actions.githubusercontent.com" \
      --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.workflow_ref=assertion.workflow_ref" \
      --attribute-condition="assertion.repository_id == '$REPO' && assertion.workflow_ref == '$workflow'"
  # The account was made a moment ago, and Google may need a while to know it everywhere.
  for try in 1 2 3 4 5 6; do
    gcloud iam service-accounts add-iam-policy-binding "$account" --role=roles/iam.workloadIdentityUser \
      --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/$REPO" >/dev/null && break
    [ "$try" = 6 ] && exit 1
    sleep 10
  done
  printed+=$(printf '\n\nGOOGLE_%s_PROVIDER\n%s\n\nGOOGLE_%s_ACCOUNT\n%s' \
    "${service^^}" "$pool/providers/github" "${service^^}" "$account")
done
printf '\nHOTOVO%s\n' "$printed"
