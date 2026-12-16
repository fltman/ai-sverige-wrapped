#!/usr/bin/env bash
# Skapa en ny wrap-mapp ur mallen.
#   new_wrap.sh <mapp> --name "Ditt Namn" [--user-id 123] [--group "AI Sverige"] [--group-id 594222752463207] [--year 2026]
# Kopierar mallen, fyller i wrap.json, installerar Remotion och typkontrollerar.
# Filmen renderar direkt med exempeldata (EXEMPELDATA-stämpel) tills data/wrapped.json byggts från riktiga data.
set -euo pipefail
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
DIR="${1:?ange en mapp}"; shift
NAME=""; USER_ID=""; GROUP="AI Sverige"; GROUP_ID="594222752463207"; YEAR="$(date +%Y)"
while [[ $# -gt 0 ]]; do
  case "$1" in
    --name) NAME="$2"; shift 2;;
    --user-id) USER_ID="$2"; shift 2;;
    --group) GROUP="$2"; shift 2;;
    --group-id) GROUP_ID="$2"; shift 2;;
    --year) YEAR="$2"; shift 2;;
    *) echo "okänt argument: $1"; exit 1;;
  esac
done
[[ -n "$NAME" ]] || { echo "--name krävs (ditt namn som det står på Facebook)"; exit 1; }
[[ -e "$DIR" ]] && { echo "$DIR finns redan"; exit 1; }

cp -R "$SKILL/template" "$DIR"
mv "$DIR/gitignore" "$DIR/.gitignore"
python3 -I - "$DIR/wrap.json" "$NAME" "$USER_ID" "$GROUP" "$GROUP_ID" "$YEAR" <<'PY'
import json, sys
p, name, uid, group, gid, year = sys.argv[1:]
d = json.load(open(p))
d.update(name=name, userId=uid, group=group, groupId=gid, year=int(year))
json.dump(d, open(p, "w"), ensure_ascii=False, indent=2)
PY
(cd "$DIR/video" && npm ci --no-audit --no-fund --loglevel=error && npx tsc --noEmit -p .)
echo "klar: $DIR"
echo "nästa: lägg Metas export i $DIR/data/fb-export/ och skrapan i $DIR/data/feed-scrape.json (se SKILL.md)"
