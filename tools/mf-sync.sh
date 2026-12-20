#!/usr/bin/env bash
# Обёртка: свежие данные → правка через mf.mjs → коммит и push в mam-french-data.
# Использование: tools/mf-sync.sh <путь к клону mam-french-data> "<сообщение коммита>" <команда mf> [аргументы...]
# Пример: tools/mf-sync.sh ~/mam-french-data "claude: колода Кухня" import decks/kuhnya.txt
# Если между pull и push приложение успело записать data.json — повторяем с начала (до 3 раз).
set -euo pipefail
REPO="$1"; MSG="$2"; shift 2
TOOL="$(cd "$(dirname "$0")" && pwd)/mf.mjs"
for attempt in 1 2 3; do
  git -C "$REPO" fetch -q --depth=1 origin main
  git -C "$REPO" reset -q --hard origin/main
  node "$TOOL" "$REPO/data.json" "$@"
  if git -C "$REPO" diff --quiet; then echo "нет изменений"; exit 0; fi
  git -C "$REPO" -c user.name="Claude" -c user.email="noreply@anthropic.com" commit -qam "$MSG"
  if git -C "$REPO" -c push.negotiate=true push -q origin HEAD:main 2>/dev/null; then echo "отправлено ✓"; exit 0; fi
  echo "данные изменились на устройстве, повтор ($attempt)…"; sleep 2
done
echo "не удалось отправить"; exit 1
