#!/usr/bin/env bash
# Claims a vX.Y tag for this commit: the newest existing major, minor + 1.
# The first release is v0.1. To start a new major, set .github/major to N in a commit: its release is vN.0.
# (Tagging vN.0 by hand also works; the next push then becomes vN.1.)
set -euo pipefail

pattern='^v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$'
version=''
major=$( [ -f .github/major ] && tr -cd '0-9' < .github/major || true ) # the major version the code asks for, if any

for attempt in 1 2 3 4 5; do
  git fetch --quiet --tags --force origin

  # Re-running the workflow for the same commit keeps its version.
  version=$(git tag --points-at "$GITHUB_SHA" | grep -E "$pattern" | sort -V | tail -n1 || true)
  [ -n "$version" ] && break

  latest=$(git tag --list 'v*' | grep -E "$pattern" | sort -V | tail -n1 || true)
  if [ -z "$latest" ]; then
    candidate='v0.1'
  else
    candidate="${latest%%.*}.$(( ${latest#*.} + 1 ))"
  fi
  newest=${latest:-v0.0}; newest=${newest#v}; newest=${newest%%.*}
  if [ -n "$major" ] && [ "$major" -gt "$newest" ]; then candidate="v$major.0"; fi # a new major starts at .0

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
echo "Releasing $version"
