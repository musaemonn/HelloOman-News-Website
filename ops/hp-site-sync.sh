#!/bin/bash
# Runs every minute. When GitHub main of the site changes, builds and starts it; goes back by itself if it is not healthy.
# Only helloprobash.com (container of /root/hello-oman-bangla). Status: https://helloprobash.com/deploy.json, log: /var/log/hp-site.log
set -uo pipefail
exec 9>/run/hp-site.lock; flock -n 9 || exit 0
REPO=https://github.com/musaemonn/HelloOman-News-Website; D=/root/hello-oman-bangla; IMG=hello-oman-bangla-web; S=/var/lib/hp-site; K=$S/old; W=$S/new
mkdir -p $K; touch $S/done $S/failed
NEW=$(timeout 40 git ls-remote $REPO refs/heads/main | cut -c1-40); [[ $NEW =~ ^[0-9a-f]{40}$ ]] || exit 0
[ "$NEW" = "$(cat $S/done)" ] && exit 0
[ "$NEW" = "$(cat $S/failed)" ] && exit 0
say(){ echo "[$(date '+%F %T')] $*" >> /var/log/hp-site.log; }
fail(){ say "FAILED ${NEW:0:7}: $1"; echo $NEW > $S/failed; exit 1; }
say "new version ${NEW:0:7}"
[ "$(df --output=avail -m / | tail -1)" -gt 3000 ] || fail "less than 3 GB of disk left"
rm -rf $W && git clone -q $REPO $W && git -C $W checkout -q $NEW || { say "download failed, will try again"; exit 1; }
[ -f $W/public/images/logo.png ] && [ -f $W/src/server/news-store.ts ] && [ -f $W/docker-compose.yml ] || fail "files missing"
printf '{"version":"%s","date":"%s"}\n' $NEW "$(date -u +%FT%TZ)" > $W/public/deploy.json; rm -rf $W/.git $W/ops
T=$(date +%Y%m%d-%H%M%S); docker tag $IMG:latest $IMG:auto-$T || fail "no old image to keep"
cp -a $D $K/$T || fail "backup"
back(){ rm -rf $D; cp -a $K/$T $D; docker tag $IMG:auto-$T $IMG:latest; (cd $D && docker compose up -d --no-build >/dev/null 2>&1); sleep 6; say "old version is back: $(curl -s -m 40 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/)"; fail "$1"; }
rm -rf $D && cp -a $W $D && cd $D || back "copy"
docker compose build > /var/log/hp-site-build.log 2>&1 || back "build, see /var/log/hp-site-build.log"
docker compose up -d >> /var/log/hp-site-build.log 2>&1 || back "start"
OK=; for i in $(seq 20); do sleep 5; [ "$(curl -s -m 60 -o $S/home.html -w '%{http_code}' http://127.0.0.1:3000/)" = 200 ] && grep -q '/media/news/' <(sed 's/%2F/\//g' $S/home.html) && [ "$(curl -s -m 20 -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/deploy.json)" = 200 ] && { OK=1; break; }; done
[ $OK ] || back "home page has no news"
echo $NEW > $S/done; : > $S/failed; rm -rf $W; say "running ${NEW:0:7}"
# keep the last 5 old versions that this script made itself
ls -1 $K | grep -E '^[0-9]{8}-[0-9]{6}$' | sort | head -n -5 | while read x; do rm -rf "$K/$x"; docker rmi $IMG:auto-$x >/dev/null 2>&1; done
