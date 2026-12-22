#!/bin/bash
# Deploy helloprobash.com only. Keeps the old folder and image, and goes back by itself if the new one is not healthy.
set -uo pipefail
NEW=cae6e7bc760953f169c33bc18d5aa32eaa9d6488; D=/root/hello-oman-bangla; T=$(date +%Y%m%d-%H%M); B=/root/backup-hello-oman-bangla-$T; IMG=hello-oman-bangla-web
say(){ echo "[$(date +%T)] $*"; }
rm -rf /tmp/hpn && git clone -q https://github.com/musaemonn/HelloOman-News-Website /tmp/hpn && git -C /tmp/hpn checkout -q $NEW || { say "FAILED: download"; exit 1; }
[ -f /tmp/hpn/public/images/logo.png ] && [ -f /tmp/hpn/src/server/news-store.ts ] || { say "FAILED: files missing"; exit 1; }
docker tag $IMG:latest $IMG:before-$T || { say "FAILED: no old image to keep"; exit 1; }
cp -a $D $B && say "old version kept in $B"
rm -rf /tmp/hpn/.git /tmp/hpn/ops
back(){ say "GOING BACK: $1"; rm -rf $D; cp -a $B $D; docker tag $IMG:before-$T $IMG:latest; (cd $D && docker compose up -d --no-build); sleep 6; say "old site answers: $(curl -s -m 40 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/)"; exit 1; }
rm -rf $D && cp -a /tmp/hpn $D && cd $D || back "copy failed"
say "building (old site stays up)"; docker compose build > /tmp/hp-build.log 2>&1 || { tail -15 /tmp/hp-build.log; back "build failed"; }
say "switching"; docker compose up -d >> /tmp/hp-build.log 2>&1 || back "start failed"
OK=; for i in $(seq 20); do sleep 5; [ "$(curl -s -m 60 -o /tmp/hp.html -w '%{http_code}' http://127.0.0.1:3000/)" = 200 ] && grep -q '/media/news/' <(sed 's/%2F/\//g' /tmp/hp.html) && { OK=1; break; }; done
[ $OK ] || back "home page has no news"
P=$(sed 's/%2F/\//g' /tmp/hp.html | grep -oE '/media/news/[0-9]+-[0-9a-f]+\.[a-z]+' | head -1)
c(){ curl -s -m 40 -o /dev/null -w "$1 %{http_code} %{time_total}s %{size_download}B\n" "http://127.0.0.1:3000$2"; }
c home /; c oman "/category/%E0%A6%93%E0%A6%AE%E0%A6%BE%E0%A6%A8"; c photo "$P"; c search "/search-news?q=%E0%A6%AD%E0%A6%BF%E0%A6%B8%E0%A6%BE"; c logo /images/logo.png
say "DONE - new helloprobash.com is running"
