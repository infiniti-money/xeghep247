#!/usr/bin/env bash
set -euo pipefail
# Chỉ kiểm tra artifact đúng workflow và đúng ID vừa tải lên. Không in token.
: "${GITHUB_REPOSITORY:?Thiếu repository}"
: "${GITHUB_RUN_ID:?Thiếu run ID}"
: "${ARTIFACT_ID:?Thiếu artifact ID}"
[[ "$GITHUB_RUN_ID" =~ ^[0-9]+$ && "$ARTIFACT_ID" =~ ^[0-9]+$ ]] || { echo "ID không hợp lệ" >&2; exit 1; }
delay="${PAGES_POLL_DELAY:-5}"
[[ "$delay" =~ ^[0-5]$ ]] || exit 1
for attempt in {1..8}; do
  if count="$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/artifacts?name=github-pages&per_page=100" --jq ".artifacts | map(select(.id == $ARTIFACT_ID and .name == \"github-pages\" and .expired == false)) | length")" && [[ "$count" == "1" ]]; then
    echo "Đã xác minh artifact github-pages $ARTIFACT_ID."
    exit 0
  fi
  echo "Chưa tìm thấy metadata artifact đúng ID (lượt $attempt/8)."
  if [[ "$attempt" != "8" ]]; then sleep "$delay"; fi
done
echo "Không thể xác minh artifact trong thời gian giới hạn; không triển khai." >&2
exit 1
