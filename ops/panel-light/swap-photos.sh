#!/bin/bash
# Puts a light card in place of the photo on news from before 1 November 2026. Deletes no news. Restarts nothing.
# Saves the database and the old photos in /root/backup-cards-* first. If a step fails, no photo is changed.
# Use: swap-photos.sh <version>            To undo: swap-photos.sh <version> /root/backup-cards-...
set -uo pipefail
B=/var/www/news_backend; C=news_backend-web-1; L=$B/.light; W=$(mktemp -d); K=/root/backup-cards-$(date +%Y%m%d-%H%M%S)
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/$1/ops/panel-light
say(){ echo "[$(date +%T)] $*"; }; die(){ rm -rf $L; say "FAILED: $*"; exit 1; }
for f in swap.py cards.zip; do curl -fsSo $W/$f $S/$f || die "download $f, nothing changed"; done
rm -rf $L; mkdir -p $L; MODE=make
if [ -n "${2:-}" ]; then MODE=restore; cp "$2/old-photos.jsonl" $L/ || die "no old photos in $2"
else
  cp $W/cards.zip $L/; mkdir -p $K && chmod 700 $K
  docker exec news_backend-db-1 pg_dump -U postgres news_db | gzip > $K/db.sql.gz; [ "$(stat -c %s $K/db.sql.gz)" -gt 1000000 ] || die "database backup, nothing changed"
fi
chmod -R a+rwX $L
docker exec -e CARDS=$MODE $C python manage.py shell -c "$(cat $W/swap.py)" > $W/log 2>&1
[ $MODE = make ] && [ -f $L/old-photos.jsonl ] && cp $L/old-photos.jsonl $K/
grep -q CARDS-OK $W/log || { tail -5 $W/log; die "no photo changed"; }
grep CARDS-OK $W/log; rm -rf $L $W; [ $MODE = make ] && say "backup: $K"; say "ALL DONE"
