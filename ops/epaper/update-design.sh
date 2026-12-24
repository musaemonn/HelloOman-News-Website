#!/bin/bash
# Puts ops/epaper/epaper.ts (the e-paper drawing code) into the admin panel on the server. Goes back by itself if anything fails.
# Used by both the automatic evening paper and the panel's e-paper page. Publishes nothing.
set -uo pipefail
P=/root/news-dashboard; F=$P/src/lib/epaper.ts; T=$(date +%Y%m%d-%H%M%S); K=/root/backup-epaper-$T; W=$(mktemp -d)
OLD=ec0e589d700501a7597c29c59eeaf01ee9d6e378f36982aff16df520e69fad3c
NEW=c2de45cd14c7b7643fa1cca67b062aa9458e06980e426c646168f83c3ec702a1
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
sum(){ sha256sum "$1" | cut -c1-64; }
curl -fsSo $W/epaper.ts https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/main/ops/epaper/epaper.ts || die download
[ "$(sum $W/epaper.ts)" = $NEW ] || die "wrong file downloaded, try again in 5 minutes"
[ -f $F ] || die "no admin panel here"
[ "$(sum $F)" = $NEW ] && { say "already done"; exit 0; }
[ "$(sum $F)" = $OLD ] || die "the panel's file was changed by someone, nothing touched"
say "test drawing"; mkdir -p $W/out; chmod 755 $W; chmod 644 $W/epaper.ts
timeout 240 docker run --rm --network host --memory 700m -v $P/public:/panel/public:ro -v $W/epaper.ts:/panel/src/lib/epaper.ts:ro -v $W/out:/out \
  -e WINDOW_H=2400 -e NOW="$(date -u -d '+1 day' +%FT%TZ)" hp-epaper 2>&1 | tail -2
[ -s $W/out/page.jpg ] || die "test drawing, nothing touched"
mkdir -p $K && cp -a $F $K/ && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die backup
back(){ say "GOING BACK: $1"; cp -a $K/epaper.ts $F; docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); exit 1; }
cat $W/epaper.ts > $F; cd $P || back folder
say "building admin panel, takes a few minutes"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -5 /tmp/panel-build.log; back build; }
docker compose up -d >> /tmp/panel-build.log 2>&1 || back start
for i in $(seq 12); do sleep 5; [ "$(curl -s -m 20 -o /dev/null -w '%{http_code}' http://127.0.0.1:3001/login)" = 200 ] && { rm -rf $W; say "ALL DONE"; exit 0; }; done
back "panel does not answer"
