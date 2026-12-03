#!/usr/bin/env bash
# Runs .github/scripts/next-version.sh against a throwaway repo with fake tags and a fake gh: nothing leaves this machine.
set -euo pipefail
script=$(cd "$(dirname "$0")/.." && pwd)/.github/scripts/next-version.sh
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
# The fake gh: the PR lookup prints $LABELS; claiming a tag prints nothing and succeeds.
cat > "$work/bin/gh" <<'EOF'
#!/usr/bin/env bash
case "$2" in */pulls) printf '%s' "${LABELS:-}" ;; esac
EOF
chmod +x "$work/bin/gh"

git init -q --bare "$work/origin.git"
git init -q "$work/repo"; cd "$work/repo"
git -c user.name=t -c user.email=t@t commit -q --allow-empty -m one
old=$(git rev-parse HEAD)
git -c user.name=t -c user.email=t@t commit -q --allow-empty -m two
git remote add origin "$work/origin.git"

fails=0
check() { # check <tags> <bump> <labels> <expected>
  git push -q origin --delete $(git ls-remote --tags origin | sed 's|.*refs/tags/||') 2>/dev/null || true
  git tag -l | xargs -r git tag -d >/dev/null
  for t in $1; do git tag "$t" "$old"; done
  git push -q origin --tags 2>/dev/null || true
  : > "$work/out"
  PATH="$work/bin:$PATH" GITHUB_REPOSITORY=x/y GITHUB_SHA=$(git rev-parse HEAD) GITHUB_OUTPUT="$work/out" BUMP="$2" LABELS="$3" \
    bash "$script" >/dev/null
  got=$(sed -n 's/^version=//p' "$work/out")
  if [ "$got" = "$4" ]; then echo "ok   [$1] ${2:-label ${3:-none}} -> $got"; else echo "FAIL [$1] ${2:-label ${3:-none}} -> $got, wanted $4"; fails=1; fi
}

check 'v2.31 v2.32' patch '' v2.32.1
check 'v2.31 v2.32' minor '' v2.33.0
check 'v2.31 v2.32' major '' v3.0.0
check 'v2.32 v2.32.1' patch '' v2.32.2
check 'v2.32 v2.33.0 v2.9' minor '' v2.34.0
check 'v2.32' '' 'release:patch' v2.32.1
check 'v2.32' '' 'release:major' v3.0.0
check 'v2.32' '' "release:patch
release:major" v3.0.0
check 'v2.32' '' 'bug' v2.33.0
check 'v2.32' auto '' v2.33.0
check '' '' '' v0.1.0
exit $fails
