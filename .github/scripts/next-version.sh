#!/usr/bin/env bash
# Claims a vX.Y.Z tag for this commit, one bump up from the newest tag (an old vX.Y counts as vX.Y.0).
# The bump: BUMP (major, minor or patch) if set, as the Run workflow button does; otherwise the release:* label of the
# pull request merged as this commit; otherwise minor. The first release is v0.1.0.
set -euo pipefail

pattern='^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?$'
bump=${BUMP:-}
if [ -z "$bump" ] || [ "$bump" = auto ]; then
  labels=$(gh api "repos/$GITHUB_REPOSITORY/commits/$GITHUB_SHA/pulls" --jq '.[] | select(.merged_at) | .labels[].name' 2>/dev/null || true)
  bump=minor
  for b in patch minor major; do grep -qx "release:$b" <<< "$labels" && bump=$b; done # the biggest wins
fi
case "$bump" in major|minor|patch) ;; *) echo "Bad bump \"$bump\": expected major, minor or patch" >&2; exit 1 ;; esac

version=''
for attempt in 1 2 3 4 5; do
  git fetch --quiet --tags --force origin

  # Re-running the workflow for the same commit keeps its version.
  version=$(git tag --points-at "$GITHUB_SHA" | grep -E "$pattern" | sort -V | tail -n1 || true)
  [ -n "$version" ] && break

  latest=$(git tag --list 'v*' | grep -E "$pattern" | sort -V | tail -n1 || true)
  IFS=. read -r x y z <<< "${latest:-v0.0.0}"; x=${x#v}; z=${z:-0}
  case "$bump" in
    major) candidate="v$(( x + 1 )).0.0" ;;
    minor) candidate="v$x.$(( y + 1 )).0" ;;
    patch) candidate="v$x.$y.$(( z + 1 ))" ;;
  esac

  # Creating a ref is atomic, so two quick pushes can't take the same number.
  if gh api "repos/$GITHUB_REPOSITORY/git/refs" -f ref="refs/tags/$candidate" -f sha="$GITHUB_SHA" >/dev/null; then
    version=$candidate
    break
  fi
  sleep $(( attempt * 2 ))
done

if [ -z "$version" ]; then
  echo 'Could not claim a version tag' >&2
  exit 1
fi
echo "version=$version" >> "$GITHUB_OUTPUT"
echo "Releasing $version ($bump)"
