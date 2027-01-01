#!/bin/bash
# Makes the service account of docs/seo.md an owner of our site in Search Console.
# Google cannot add new service accounts there by hand ("email not found"), so the
# account proves itself with a record in DNS. The owner runs it in Cloud Shell, as
# often as needed. It prints no token, only the record, which is public anyway.
set -eo pipefail
export CLOUDSDK_CORE_DISABLE_PROMPTS=1
DOMAIN=backpackerportal.com
CLOUDSDK_CORE_PROJECT=$(gcloud projects list --filter="projectId:bpp-seo-*" --sort-by=createTime --limit=1 --format="value(projectId)")
export CLOUDSDK_CORE_PROJECT
ACCOUNT="search-console@$CLOUDSDK_CORE_PROJECT.iam.gserviceaccount.com"
SITE="{\"type\":\"INET_DOMAIN\",\"identifier\":\"$DOMAIN\"}"
VERIFY=https://www.googleapis.com/siteVerification/v1
SITES=https://www.googleapis.com/webmasters/v3/sites
OWNER=user:$(gcloud config get-value account 2>/dev/null)
ROLE=roles/iam.serviceAccountTokenCreator

# The token goes through a file handle, so it is in no list of processes.
ask() {
  curl -sS --max-time 30 -H @<(printf 'Authorization: Bearer %s' "$1") \
    -H 'Content-Type: application/json' "${@:2}"
}
fail() {
  echo "CHYBA: $1"
  exit 1
}
# Who of us holds the right, as Google writes it: it may use other capitals than we do.
holders() {
  gcloud iam service-accounts get-iam-policy "$ACCOUNT" --format=json |
    jq -r --arg role "$ROLE" --arg owner "$OWNER" '.bindings[]? | select(.role == $role)
      | .members[] | select(ascii_downcase == ($owner | ascii_downcase))'
}
take_right_back() {
  local member left
  for member in $(holders); do
    gcloud iam service-accounts remove-iam-policy-binding "$ACCOUNT" \
      --member="$member" --role="$ROLE" --all >/dev/null || true
  done
  if left=$(holders) && [ -z "$left" ]; then
    echo "Dočasné právo je odebrané."
  else
    echo "POZOR: dočasné právo se nepodařilo odebrat, spusťte to znovu."
  fi
}

gcloud services enable siteverification.googleapis.com
# The owner may act for the account only until it has its token, for half an hour.
trap take_right_back EXIT
gcloud iam service-accounts add-iam-policy-binding "$ACCOUNT" \
  --member="$OWNER" --role="$ROLE" >/dev/null 2>&1
echo "Čekám, až Google práva rozšíří. Může to trvat i několik minut."
token=
for _ in $(seq 40); do
  token=$(ask "$(gcloud auth print-access-token)" \
    "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/$ACCOUNT:generateAccessToken" \
    -d '{"scope":["https://www.googleapis.com/auth/siteverification","https://www.googleapis.com/auth/webmasters"],"lifetime":"1800s"}' |
    jq -r '.accessToken // empty') || true
  [ -n "$token" ] && break
  sleep 10
done
trap - EXIT
take_right_back
[ -n "$token" ] || fail "Právo se ještě nerozšířilo. Spusťte to za pár minut znovu."

record=
for _ in $(seq 12); do
  answer=$(ask "$token" "$VERIFY/token" -d "{\"site\":$SITE,\"verificationMethod\":\"DNS_TXT\"}") || true
  record=$(jq -r '.token // empty' <<<"$answer")
  [ -n "$record" ] && break
  sleep 10
done
[ -n "$record" ] || fail "$(jq -r '.error.message' <<<"$answer")"

in_dns() {
  curl -sS --max-time 30 "https://dns.google/resolve?name=$DOMAIN&type=TXT" | grep -qF -- "$record"
}
if ! in_dns; then
  printf '\nVLOŽTE DO DNS\nTyp:     TXT\nNázev:   nechte prázdný\nHodnota: %s\n\nČekám na něj 20 minut, můžete odejít.\n' "$record"
  for _ in $(seq 60); do
    sleep 20
    in_dns && break
  done
  in_dns || fail "Záznam v DNS zatím není. Až ho přidáte, spusťte to znovu."
fi

answer=$(ask "$token" "$VERIFY/webResource?verificationMethod=DNS_TXT" -d "{\"site\":$SITE}")
jq -e .id <<<"$answer" >/dev/null || fail "$(jq -r '.error.message' <<<"$answer")"
ask "$token" -X PUT -H 'Content-Length: 0' "$SITES/sc-domain%3A$DOMAIN" >/dev/null
level=$(ask "$token" "$SITES" |
  jq -r --arg site "sc-domain:$DOMAIN" '.siteEntry[]? | select(.siteUrl == $site) | .permissionLevel')
[ -n "$level" ] && [ "$level" != siteUnverifiedUser ] ||
  fail "Web je ověřený, ale Search Console ho účtu neukazuje."
printf '\nHOTOVO, oprávnění: %s\n' "$level"
