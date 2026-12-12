#!/usr/bin/env bash
# 📝 Deploy logProfileChange (profile change log) as Cloud Run + a hand-made Eventarc trigger.
# Why: the Firestore database is in asia-southeast3, and Cloud Functions refuses Firestore triggers there
# ("Trigger region 'asia-southeast3' is not supported"), while Eventarc itself supports it. So the trigger sits in the
# database region and sends the event (protobuf, with auth context) to this service in asia-southeast1.
# Run from a worktree of origin/production with functions/node_modules installed:  bash scripts/deploy-profile-log-run.sh
# `firebase deploy` never touches this: functions/index.js only exports logProfileChange when PROFILE_LOG_RUN=1.
set -euo pipefail
P=intern-port-edfa7; SVC=profile-change-log-run; RUN_REGION=asia-southeast1; DB_REGION=asia-southeast3; TRIGGER=profile-change-log
SA="$(gcloud projects describe $P --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
cd "$(dirname "$0")/../functions"
gcloud run deploy $SVC --source . --function logProfileChange --base-image nodejs22 --region $RUN_REGION --project $P \
  --no-allow-unauthenticated --memory 256Mi --timeout 30 --max-instances 10 --service-account "$SA" \
  --set-env-vars '^@^PROFILE_LOG_RUN=1@FUNCTION_SIGNATURE_TYPE=cloudevent@GCLOUD_PROJECT=intern-port-edfa7@FIREBASE_CONFIG={"projectId":"intern-port-edfa7"}' \
  --labels app=intern-port,role=profile-change-log --quiet
gcloud run services add-iam-policy-binding $SVC --region $RUN_REGION --project $P \
  --member "serviceAccount:$SA" --role roles/run.invoker --quiet >/dev/null
if ! gcloud eventarc triggers describe $TRIGGER --location $DB_REGION --project $P >/dev/null 2>&1; then
  gcloud eventarc triggers create $TRIGGER --location $DB_REGION --project $P \
    --destination-run-service $SVC --destination-run-region $RUN_REGION \
    --event-filters type=google.cloud.firestore.document.v1.updated.withAuthContext \
    --event-filters database='(default)' --event-filters namespace='(default)' \
    --event-filters-path-pattern document='users/{userId}' \
    --event-data-content-type application/protobuf --service-account "$SA"
fi
gcloud eventarc triggers describe $TRIGGER --location $DB_REGION --project $P \
  --format='value(name.basename(),destination.cloudRun.service,destination.cloudRun.region)'
