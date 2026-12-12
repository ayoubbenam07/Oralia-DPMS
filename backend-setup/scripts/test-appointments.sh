#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://127.0.0.1:5001/api/v1}"
PG_CONTAINER="${PG_CONTAINER:-oralia-pg}"
RUN_TAG="$(date +%s)"
PHONE_A="0555000000"
PHONE_B="0666${RUN_TAG: -6}"

PASS=0
FAIL=0

check() {
  local label="$1"
  local expected="$2"
  local actual="$3"
  local body="${4:-}"
  if [ "$expected" = "$actual" ]; then
    echo "PASS [$actual] $label"
    PASS=$((PASS + 1))
  else
    echo "FAIL [expected=$expected actual=$actual] $label :: $body"
    FAIL=$((FAIL + 1))
  fi
}

req() {
  local method="$1"
  local path="$2"
  local token="${3:-}"
  local data="${4:-}"
  local tmp
  tmp="$(mktemp)"
  local code
  if [ -n "$token" ] && [ -n "$data" ]; then
    code="$(curl -s -o "$tmp" -w "%{http_code}" -X "$method" "$BASE_URL$path" \
      -H "Authorization: Bearer $token" \
      -H "Content-Type: application/json" \
      -d "$data")"
  elif [ -n "$token" ]; then
    code="$(curl -s -o "$tmp" -w "%{http_code}" -X "$method" "$BASE_URL$path" \
      -H "Authorization: Bearer $token")"
  elif [ -n "$data" ]; then
    code="$(curl -s -o "$tmp" -w "%{http_code}" -X "$method" "$BASE_URL$path" \
      -H "Content-Type: application/json" \
      -d "$data")"
  else
    code="$(curl -s -o "$tmp" -w "%{http_code}" -X "$method" "$BASE_URL$path")"
  fi
  RESP_CODE="$code"
  RESP_BODY="$(cat "$tmp")"
  rm -f "$tmp"
}

json_get() {
  local expr="$1"
  python3 -c "import json,sys; d=json.load(sys.stdin); print($expr)" <<< "$RESP_BODY"
}

echo "=== Oralia Appointments Integration Test ($BASE_URL) ==="

# 1. Log in as patient A (Ayoub Demo) and patient B (other patient) and staff (dentist)
req POST /auth/patient/login "" "{\"firstName\":\"Ayoub\",\"surname\":\"Demo\",\"telephone\":\"$PHONE_A\"}"
check "Patient A login" "ok" "$([ "$RESP_CODE" = "200" ] || [ "$RESP_CODE" = "201" ] && echo ok || echo "$RESP_CODE")" "$RESP_BODY"
TOKEN_A="$(json_get "d['token']")"
PATIENT_A_ID="$(json_get "d['patient']['id']")"

req POST /auth/patient/login "" "{\"firstName\":\"Other\",\"surname\":\"Patient\",\"telephone\":\"$PHONE_B\"}"
check "Patient B login" "ok" "$([ "$RESP_CODE" = "200" ] || [ "$RESP_CODE" = "201" ] && echo ok || echo "$RESP_CODE")" "$RESP_BODY"
TOKEN_B="$(json_get "d['token']")"
PATIENT_B_ID="$(json_get "d['patient']['id']")"

req POST /auth/staff/login "" '{"username":"dentist","password":"Oralia2026!"}'
check "Staff login (dentist)" "200" "$RESP_CODE" "$RESP_BODY"
STAFF_TOKEN="$(json_get "d['token']")"

# 2. GET /appointments/my for a new patient -> 200 []
req GET /appointments/my "$TOKEN_B"
check "GET /appointments/my (new patient empty list)" "200" "$RESP_CODE" "$RESP_BODY"
IS_EMPTY="$(json_get "'yes' if isinstance(d, list) and len(d) == 0 else 'no'")"
check "GET /appointments/my body is []" "yes" "$IS_EMPTY" "$RESP_BODY"

# 3. GET /appointments/my auth checks
req GET /appointments/my ""
check "GET /appointments/my without token -> 401" "401" "$RESP_CODE" "$RESP_BODY"

req GET /appointments/my "$STAFF_TOKEN"
check "GET /appointments/my with staff token -> 403" "403" "$RESP_CODE" "$RESP_BODY"

# 4. Create treatment plan, session, and future appointments (Mon/Tue/Wed in future)
req POST /treatments "$STAFF_TOKEN" "{\"patientId\":\"$PATIENT_A_ID\",\"workCategory\":\"PROTHESE_FIXE\",\"totalPriceDA\":50000}"
check "Create treatment plan" "201" "$RESP_CODE" "$RESP_BODY"
PLAN_ID="$(json_get "d['id']")"

req POST /sessions "$STAFF_TOKEN" "{\"patientId\":\"$PATIENT_A_ID\",\"treatmentPlanId\":\"$PLAN_ID\",\"workPerformed\":\"PROTHESE_FIXE\",\"progressNotes\":\"Session 1\"}"
check "Create clinical session" "201" "$RESP_CODE" "$RESP_BODY"

# Pick unique future dates (Mon/Tue/Wed/Thu/Sat) so repeated runs don't collide on exactSlotTime
DATES="$(python3 -c "
import datetime
offset = ($RUN_TAG % 200) + 2
d = datetime.date.today() + datetime.timedelta(days=offset)
picked = []
while len(picked) < 3:
    if d.weekday() not in (4, 6): # skip Fri (4) and Sun (6)
        picked.append(d.isoformat())
    d += datetime.timedelta(days=1)
print(' '.join(picked))
")"
read -r DATE_1 DATE_2 DATE_3 <<< "$DATES"

req POST /appointments/staff "$STAFF_TOKEN" "{\"patientId\":\"$PATIENT_A_ID\",\"treatmentPlanId\":\"$PLAN_ID\",\"appointmentDate\":\"$DATE_1\",\"shift\":\"MORNING_4H\",\"exactSlotTime\":\"${DATE_1}T09:00:00.000Z\",\"progressNote\":\"First\"}"
check "Book appt 1 ($DATE_1) with treatmentPlan" "201" "$RESP_CODE" "$RESP_BODY"
APPT_1_ID="$(json_get "d['id']")"

req POST /appointments/staff "$STAFF_TOKEN" "{\"patientId\":\"$PATIENT_A_ID\",\"appointmentDate\":\"$DATE_2\",\"shift\":\"MORNING_4H\",\"exactSlotTime\":\"${DATE_2}T09:30:00.000Z\",\"progressNote\":\"Second\"}"
check "Book appt 2 ($DATE_2) for confirm regression" "201" "$RESP_CODE" "$RESP_BODY"
APPT_2_ID="$(json_get "d['id']")"

req POST /appointments/staff "$STAFF_TOKEN" "{\"patientId\":\"$PATIENT_B_ID\",\"appointmentDate\":\"$DATE_3\",\"shift\":\"AFTERNOON_3H\",\"exactSlotTime\":\"${DATE_3}T14:00:00.000Z\",\"progressNote\":\"Other patient\"}"
check "Book appt 3 ($DATE_3) for patient B" "201" "$RESP_CODE" "$RESP_BODY"
APPT_B_ID="$(json_get "d['id']")"

# 5. GET /appointments/my after booking -> 200, sorted desc, includes treatmentPlan.workCategory
req GET /appointments/my "$TOKEN_A"
check "GET /appointments/my (patient A after booking)" "200" "$RESP_CODE" "$RESP_BODY"
SORT_AND_PLAN="$(python3 -c "
import json, sys
rows = json.load(sys.stdin)
dates = [r['appointmentDate'] for r in rows]
sorted_desc = dates == sorted(dates, reverse=True)
has_cat = any(r.get('treatmentPlan') and r['treatmentPlan'].get('workCategory') == 'PROTHESE_FIXE' for r in rows)
print('ok' if (len(rows) >= 2 and sorted_desc and has_cat) else f'bad: sorted={sorted_desc} has_cat={has_cat} len={len(rows)}')
" <<< "$RESP_BODY")"
check "GET /appointments/my sorted desc + treatmentPlan.workCategory" "ok" "$SORT_AND_PLAN" "$RESP_BODY"

# 6. PATCH /:id/confirm regression check
req PATCH "/appointments/$APPT_2_ID/confirm" "$TOKEN_A"
check "PATCH /:id/confirm regression -> 200" "200" "$RESP_CODE" "$RESP_BODY"
CONFIRM_STATUS="$(json_get "d['status']")"
check "PATCH /:id/confirm sets PATIENT_CONFIRMED" "PATIENT_CONFIRMED" "$CONFIRM_STATUS" "$RESP_BODY"

# 7. PATCH /:id/absence checks
req PATCH "/appointments/$APPT_1_ID/absence" "$TOKEN_A"
check "PATCH /:id/absence own future BOOKED -> 200" "200" "$RESP_CODE" "$RESP_BODY"
ABS_STATUS="$(json_get "d['status']")"
check "PATCH /:id/absence sets CANCELLED" "CANCELLED" "$ABS_STATUS" "$RESP_BODY"

req PATCH "/appointments/$APPT_1_ID/absence" "$TOKEN_A"
check "PATCH /:id/absence same appt again -> 400" "400" "$RESP_CODE" "$RESP_BODY"

req PATCH "/appointments/$APPT_B_ID/absence" "$TOKEN_A"
check "PATCH /:id/absence another patient's appt -> 403" "403" "$RESP_CODE" "$RESP_BODY"

req PATCH "/appointments/00000000-0000-0000-0000-000000000000/absence" "$TOKEN_A"
check "PATCH /:id/absence unknown id -> 404" "404" "$RESP_CODE" "$RESP_BODY"

req PATCH "/appointments/$APPT_2_ID/absence" ""
check "PATCH /:id/absence no token -> 401" "401" "$RESP_CODE" "$RESP_BODY"

req PATCH "/appointments/$APPT_2_ID/absence" "$STAFF_TOKEN"
check "PATCH /:id/absence staff token -> 403" "403" "$RESP_CODE" "$RESP_BODY"

# 8. Past appointment inserted directly into local Postgres -> 400
PAST_APPT_ID="11111111-1111-4111-8111-$(printf '%012d' "$((RUN_TAG % 999999999999))")"
docker exec -i "$PG_CONTAINER" psql -U postgres -d oralia -v ON_ERROR_STOP=1 -q <<SQL
INSERT INTO "Appointment" ("id", "patientId", "appointmentDate", "shift", "status", "isNewPatientSlot", "reminder24hSent", "createdAt")
VALUES ('$PAST_APPT_ID', '$PATIENT_A_ID', '2026-12-10', 'MORNING_4H', 'BOOKED', false, false, NOW());
SQL

req PATCH "/appointments/$PAST_APPT_ID/absence" "$TOKEN_A"
check "PATCH /:id/absence past appointment -> 400" "400" "$RESP_CODE" "$RESP_BODY"

echo "=== Summary: $PASS passed, $FAIL failed ==="
[ "$FAIL" -eq 0 ]
