#!/bin/bash
# Lighter admin panel: small photos in lists, and only the last 30 days in the plain post list (older news by search).
# Then, on news from before 1 November 2026, puts a light Hello Probash card in place of the photo.
# Deletes no news. Keeps the database and every old photo in /root/backup-light-*. Each part goes back by itself if it fails.
set -uo pipefail
B=/var/www/news_backend; C=news_backend-web-1; T=$(date +%Y%m%d-%H%M%S); K=/root/backup-light-$T; W=$(mktemp -d)
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/${1:-main}/ops/panel-light
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
code(){ curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
wait_up(){ for i in $(seq 20); do sleep 2; [ "$(code 'http://127.0.0.1:8000/api/posts?limit=1')" = 200 ] && return 0; done; return 1; }
[ -f $B/api/views.py ] && [ -f $B/core/settings.py ] || die "no backend here"
for f in light.py edit.py check.py cards.py HindSiliguri-Bold.ttf; do curl -fsSo $W/$f $S/$f || die "download $f"; done
mkdir -p $K/api $K/core && chmod 700 $K && cp -a $B/api/views.py $K/api/ && cp -a $B/core/settings.py $K/core/ || die backup
say "backup in $K"
back(){ say "GOING BACK: $1"; cp -a $K/api/views.py $B/api/; cp -a $K/core/settings.py $B/core/; rm -f $B/api/light.py; docker restart $C > /dev/null; wait_up && say "old version runs again"; exit 1; }
if ! docker exec $C python -c 'import PIL' 2>/dev/null; then
  say "adding the photo library"; docker exec $C pip install -q --target /app/.pylibs pillow 2>&1 | grep -i error; docker exec -e PYTHONPATH=/app/.pylibs $C python -c 'import PIL' || die "photo library, nothing touched"
fi
if grep -q LightLists $B/core/settings.py; then say 'panel lists are light already'; else
cat $W/light.py > $B/api/light.py; chmod 644 $B/api/light.py; python3 $W/edit.py $B || back "code"
docker exec $C python manage.py check > $W/log 2>&1 || { tail -5 $W/log; back "check"; }
docker restart $C > /dev/null; wait_up || back "backend does not answer"
docker exec $C python manage.py shell -c "$(cat $W/check.py)" > $W/log 2>&1
grep -q LIGHT-OK $W/log || { tail -5 $W/log; back "test"; }
grep LIGHT-OK $W/log
fi
# ---- old photos
docker exec news_backend-db-1 pg_dump -U postgres news_db | gzip > $K/db.sql.gz; [ "$(stat -c %s $K/db.sql.gz)" -gt 1000000 ] || die "database backup, old photos not touched (the panel part is done)"
L=$B/.light; rm -rf $L; mkdir -p $L; cp $W/HindSiliguri-Bold.ttf $L/ && curl -fsSo $L/logo.png https://helloprobash.com/images/logo.png || die "logo, old photos not touched (the panel part is done)"
chmod -R a+rwX $L
docker exec -e CARDS=make $C python manage.py shell -c "$(cat $W/cards.py)" > $W/log 2>&1
[ -f $L/old-photos.jsonl ] && cp $L/old-photos.jsonl $K/; rm -rf $L
grep -q CARDS-OK $W/log || { tail -5 $W/log; die "old photos, none changed (the panel part is done)"; }
grep CARDS-OK $W/log; rm -rf $W; say "ALL DONE. Backup: $K"
