#!/bin/bash
# Lets one workflow read one service of Google without a stored key (docs/seo.md). The
# owner runs it in Cloud Shell: bash google-setup.sh search, or analytics. It may run
# again and goes on where it stopped. What it prints are names, not secrets.
set -eo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
case "$1" in
  search) NAME=search-console APIS=(searchconsole.googleapis.com) ;;
  analytics) NAME=google-analytics APIS=(analyticsdata.googleapis.com analyticsadmin.googleapis.com) ;;
  *)
    echo "Použití: google-setup.sh search | analytics"
    exit 1
    ;;
esac
# The number of this repository, which stays when it is renamed.
REPO=950071826
WORKFLOW="Hajan39/backpacker-portal/.github/workflows/seo-$1.yml@refs/heads/main"

project=$(gcloud projects list --filter="projectId:bpp-seo-*" --sort-by=createTime --limit=1 --format="value(projectId)")
if [ -z "$project" ]; then
  project="bpp-seo-$RANDOM$RANDOM"
  gcloud projects create "$project" --name="Backpacker SEO"
fi
export CLOUDSDK_CORE_PROJECT="$project"
account="$NAME@$project.iam.gserviceaccount.com"
in_pool=(--location=global "--workload-identity-pool=$NAME")

gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com "${APIS[@]}"
gcloud iam service-accounts describe "$account" >/dev/null 2>&1 ||
  gcloud iam service-accounts create "$NAME" --display-name="$NAME, read only"
gcloud iam workload-identity-pools describe "$NAME" --location=global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create "$NAME" --location=global
gcloud iam workload-identity-pools providers describe github "${in_pool[@]}" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc github "${in_pool[@]}" \
    --issuer-uri="https://token.actions.githubusercontent.com" \
    --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.workflow_ref=assertion.workflow_ref" \
    --attribute-condition="assertion.repository_id == '$REPO' && assertion.workflow_ref == '$WORKFLOW'"
pool="projects/$(gcloud projects describe "$project" --format="value(projectNumber)")/locations/global/workloadIdentityPools/$NAME"
# The account was made a moment ago, and Google may need a while to know it everywhere.
for try in 1 2 3 4 5 6; do
  gcloud iam service-accounts add-iam-policy-binding "$account" --role=roles/iam.workloadIdentityUser \
    --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/$REPO" >/dev/null && break
  [ "$try" = 6 ] && exit 1
  sleep 10
done
printf '\nHOTOVO\n\nGOOGLE_%s_PROVIDER\n%s\n\nGOOGLE_%s_ACCOUNT\n%s\n' \
  "${1^^}" "$pool/providers/github" "${1^^}" "$account"
