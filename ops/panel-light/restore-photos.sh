#!/bin/bash
# Puts the old photos back. Use: restore-photos.sh <version> /root/backup-light-...
set -uo pipefail
B=/var/www/news_backend; L=$B/.light; S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/$1/ops/panel-light
[ -s "$2/old-photos.jsonl" ] || { echo "no old photos in $2"; exit 1; }
mkdir -p $L && cp $2/old-photos.jsonl $L/ && chmod -R a+rwX $L && curl -fsSo /tmp/cards.py $S/cards.py || exit 1
docker exec -e CARDS=restore news_backend-web-1 python manage.py shell -c "$(cat /tmp/cards.py)"; rm -rf $L
