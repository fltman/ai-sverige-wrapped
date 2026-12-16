#!/usr/bin/env bash
# Installera skillen ai-sverige-wrapped för Claude Code.
#   ./install.sh            kopiera till ~/.claude/skills/ai-sverige-wrapped
#   ./install.sh --link     symlänka i stället (följer den här utcheckningen)
set -euo pipefail
SRC="$(cd "$(dirname "$0")" && pwd)/skills/ai-sverige-wrapped"
DST="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}/ai-sverige-wrapped"
mkdir -p "$(dirname "$DST")"
if [[ -e "$DST" || -L "$DST" ]]; then
  echo "$DST finns redan — ta bort den först för att installera om"; exit 1
fi
if [[ "${1:-}" == "--link" ]]; then ln -s "$SRC" "$DST"; else cp -R "$SRC" "$DST"; fi
echo "installerad: $DST"
echo "ny wrap:     $DST/scripts/new_wrap.sh ~/wraps/ai-sverige-2026 --name \"Ditt Namn\""
