#!/usr/bin/env bash
# Пуска тестове от регистъра и записва доказателството им: bash tools/c20/record.sh <id> [<id> …] | --task F04 | --check [--strict]
# Няколко независими теста: bash tools/c20/record.sh -j 3 <id> <id> <id>
set -uo pipefail; . "$(dirname "$0")/env.sh"; cd "$(dirname "$0")/../.."; mkdir -p reports/cooking-20
nd() { docker run --rm -u 0 -e C20_ENV="$C20_IMG $(docker version -f '{{.Server.Version}}' 2>/dev/null)" -v "$C20_ROOT:/r" -w /r "$C20_IMG" node --disable-warning=ExperimentalWarning "$@"; }
[ "${1:-}" = --check ] && { shift; nd scripts/roadmap/check.mjs --status "$@"; exit $?; }
J=1; [ "${1:-}" = -j ] && { J="$2"; shift 2; }
[ "${1:-}" = --task ] && set -- $(nd scripts/roadmap/record.mjs --ids "$2" | tr -d '\r')
export C20_RUN="${C20_RUN:-$(date -u +%Y%m%dT%H%M%SZ)}"; mkdir -p "reports/cooking-20/$C20_RUN"
one() { local id="$1" cmd fp log="$C20_RUN/$1.log" utc rc; cmd="$(nd scripts/roadmap/record.mjs --cmd "$id" | tr -d '\r')" || return 3; fp="$(nd scripts/roadmap/record.mjs --print "$id" | tr -d '\r')"; utc="$(date -u +%FT%TZ)"
  bash -c "$cmd" > "reports/cooking-20/$log" 2>&1; rc=$?; nd scripts/roadmap/record.mjs "$id" "$rc" "$log" "$(git rev-parse --short=10 HEAD)" "$utc" "$fp" || { tail -25 "reports/cooking-20/$log"; return 1; }; }
bad=0; pids=(); for id in "$@"; do one "$id" & pids+=($!); while [ "$(jobs -rp | wc -l)" -ge "$J" ]; do sleep 0.3; done; done; for p in "${pids[@]}"; do wait "$p" || bad=1; done; exit $bad
