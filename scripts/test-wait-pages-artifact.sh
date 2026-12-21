#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cat > "$tmp/gh" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
[[ "$1" == "api" && "$2" == "repos/test/repo/actions/runs/123/artifacts?name=github-pages&per_page=100" && "$3" == "--jq" && "$4" == *".id == 456"* ]] || exit 2
n=0
if [[ -f "$MOCK_COUNT" ]]; then read -r n < "$MOCK_COUNT"; fi
n=$((n+1)); echo "$n" > "$MOCK_COUNT"
if [[ "${MOCK_MODE:-}" == "duplicate" ]]; then echo 2; elif [[ "${MOCK_MODE:-}" == "never" ]]; then echo 0; elif [[ "$n" == 1 ]]; then exit 1; elif [[ "$n" == 2 ]]; then echo 0; else echo 1; fi
MOCK
chmod +x "$tmp/gh"
export PATH="$tmp:$PATH" GITHUB_REPOSITORY=test/repo GITHUB_RUN_ID=123 ARTIFACT_ID=456 PAGES_POLL_DELAY=0 MOCK_COUNT="$tmp/count"
bash "$root/scripts/wait-pages-artifact.sh"
[[ "$(cat "$MOCK_COUNT")" == "3" ]]
rm "$MOCK_COUNT"
export MOCK_MODE=never
if bash "$root/scripts/wait-pages-artifact.sh"; then echo "Không được triển khai khi thiếu artifact" >&2; exit 1; fi
[[ "$(cat "$MOCK_COUNT")" == "8" ]]
rm "$MOCK_COUNT"
if MOCK_MODE=duplicate bash "$root/scripts/wait-pages-artifact.sh"; then
  echo "Không được triển khai khi metadata khớp nhiều hơn một bản" >&2; exit 1
fi
[[ "$(cat "$MOCK_COUNT")" == "8" ]]
rm "$MOCK_COUNT"
for assignment in ARTIFACT_ID=invalid GITHUB_RUN_ID=invalid PAGES_POLL_DELAY=6; do
  if env "$assignment" bash "$root/scripts/wait-pages-artifact.sh"; then
    echo "Không được chấp nhận đầu vào sai: $assignment" >&2; exit 1
  fi
  [[ ! -e "$MOCK_COUNT" ]] || { echo "Đã gọi API dù đầu vào sai: $assignment" >&2; exit 1; }
done
echo "Kiểm thử kiểm tra metadata Pages thành công."
