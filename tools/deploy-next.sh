#!/usr/bin/env bash
# Выкладывает ветку next в папку next/ ветки main (GitHub Pages: …/mam-french-app/next/).
# Остальные файлы main не трогает. Запускать из ветки next после коммита.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
W=$(mktemp -d); trap 'git worktree remove --force "$W"' EXIT
git fetch -q --depth=20 origin main
git worktree add -q --detach "$W" origin/main
rm -rf "$W/next"; mkdir "$W/next"
git archive HEAD index.html manifest.webmanifest sw.js css js content fonts icons | tar -x -C "$W/next"
git -C "$W" add -A next
git -C "$W" diff --cached --quiet && { echo "нет изменений"; exit 0; }
git -C "$W" -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "next/: пробная версия из ветки next ($(git rev-parse --short HEAD))"
echo "вне next/ изменено файлов: $(git -C "$W" diff --name-only origin/main HEAD | grep -vc '^next/' || true)"
git -C "$W" -c push.negotiate=true push -q origin HEAD:main && echo "выложено"
