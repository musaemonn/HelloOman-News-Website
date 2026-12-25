#!/bin/bash
# E-paper on the server, all in one: new design in the admin panel, and a paper with today's date every day. Can be run again safely.
# Backs up first and goes back by itself if anything fails. At the end it makes today's paper, unless today's was made by hand.
set -uo pipefail
P=/root/news-dashboard; F=$P/src/lib/epaper.ts; H=/root/hp-epaper; M=/var/www/news_backend/api/management/commands; C=news_backend-web-1
T=$(date +%Y%m%d-%H%M%S); K=/root/backup-epaper-$T; W=$(mktemp -d)
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/${1:-main}/ops/epaper
OLD=ec0e589d700501a7597c29c59eeaf01ee9d6e378f36982aff16df520e69fad3c
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
sum(){ sha256sum "$1" | cut -c1-64; }
cat > $W/sums <<'SUMS'
f36fee6ded5ee805421025a7341567f93d0aac0dd8fc5730dab5e9a5646f84ab  Dockerfile
073e6c67713925aac61a5e0a5114a29f71a12c85a3bb06e4eccc8b8cbe802def  package.json
95da679b8f783d9bf49417727d7aed3ba8041a97101cc358b1815213ff4aa815  draw.mjs
fdafcd2ad7a376bb07023a217ba9e7a0ed4239e4c923db5ae8ed4810db46b817  save_epaper.py
2fd63a482ea4a0b951ec23ab8f775feffb74cf645cb7ac813d679882b24c0a67  hp-epaper.sh
c2de45cd14c7b7643fa1cca67b062aa9458e06980e426c646168f83c3ec702a1  epaper.ts
SUMS
for f in $(cut -c67- $W/sums); do curl -fsSo $W/$f $S/$f || die "download $f"; done
(cd $W && sha256sum --quiet -c sums) || die "files not complete yet, try again in 5 minutes. Nothing touched"
[ -f $F ] && [ -d $M ] && [ -f $H/draw.mjs ] || die "panel, backend or e-paper maker not found. Nothing touched"
NEW=$(sum $W/epaper.ts); NOW=$(sum $F); [ $NOW = $NEW ] || [ $NOW = $OLD ] || die "the panel's drawing file was changed by someone. Nothing touched"

say "building the e-paper maker"; docker build -q -t hp-epaper:new $W > $W/log 2>&1 || { tail -5 $W/log; die "build. Nothing touched"; }
say "test drawing"; mkdir -p $W/out; chmod 755 $W; chmod 644 $W/epaper.ts
timeout 240 docker run --rm --network host --memory 700m -v $P/public:/panel/public:ro -v $W/epaper.ts:/panel/src/lib/epaper.ts:ro -v $W/out:/out -e TEST=1 -e OLDEST_DAYS=400 hp-epaper:new 2>&1 | tail -2
[ -s $W/out/page.jpg ] || die "test drawing. Nothing touched"

mkdir -p $K && cp -a $F $M/save_epaper.py /usr/local/bin/hp-epaper /etc/systemd/system/hp-epaper.timer $K/ && docker tag hp-epaper:latest hp-epaper:before-$T && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die "backup. Nothing touched"
say "backup in $K"
back(){
  say "GOING BACK: $1"; cat $K/epaper.ts > $F; cat $K/save_epaper.py > $M/save_epaper.py; install -m 755 $K/hp-epaper /usr/local/bin/hp-epaper; cp $K/hp-epaper.timer /etc/systemd/system/
  docker tag hp-epaper:before-$T hp-epaper:latest; systemctl daemon-reload; systemctl restart hp-epaper.timer
  docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); say "old version runs again"; exit 1
}
systemctl stop hp-epaper.timer
if [ $NOW != $NEW ]; then
  cat $W/epaper.ts > $F; cd $P || back folder
  say "building the admin panel, takes a few minutes"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -5 /tmp/panel-build.log; back "panel build"; }
  docker compose up -d >> /tmp/panel-build.log 2>&1 || back "panel start"
  OK=; for i in $(seq 12); do sleep 5; [ "$(curl -s -m 20 -o /dev/null -w '%{http_code}' http://127.0.0.1:3001/login)" = 200 ] && { OK=1; break; }; done
  [ $OK ] || back "panel does not answer"
fi
cat $W/save_epaper.py > $M/save_epaper.py; docker exec $C python manage.py help save_epaper 2>&1 | grep -q ' \[pk\]\|\[pk ' || back "save command"
install -m 755 $W/hp-epaper.sh /usr/local/bin/hp-epaper; docker tag hp-epaper:new hp-epaper:latest; cp $W/draw.mjs $W/save_epaper.py $W/hp-epaper.sh $H/
printf '[Unit]\nDescription=Hello Probash e-paper, all day\n[Timer]\nOnCalendar=*-*-* *:00/30:00 Asia/Dhaka\nAccuracySec=10s\nPersistent=true\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/hp-epaper.timer
systemctl daemon-reload && systemctl enable --now hp-epaper.timer 2> /dev/null; [ "$(systemctl is-active hp-epaper.timer)" = active ] || back "timer"
say "making today's paper"; /usr/local/bin/hp-epaper || { tail -2 /var/log/hp-epaper.log; say "today's paper was not made now, the next try is within 30 minutes"; }
tail -1 /var/log/hp-epaper.log; rm -rf $W; say "ALL DONE"
