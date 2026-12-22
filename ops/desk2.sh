#!/bin/bash
# Admin panel (newspaper e-paper, contact messages) and website. Starts from the untouched panel kept earlier.
set -uo pipefail
P=/root/news-dashboard; T=$(date +%Y%m%d-%H%M); K=/root/backup-panel-$T; O=/root/backup-news-20261222-0823/panel
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/e885d185f84f498d5af72308852a50a094ed5343/ops
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
code(){ curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
clear; mkdir -p $K; [ -f $O/package.json ] || die "no original panel"
for f in panel2.patch deploy-site2.sh; do curl -fsS -o $K/$f $S/$f || die "download $f"; done
cp -a $P $K/panel && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die backup
back(){ say "PANEL GOING BACK: $1"; rm -rf $P; cp -a $K/panel $P; docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); exit 1; }
rm -rf $P && cp -a $O $P && cd $P && git apply $K/panel2.patch || back patch
say "building admin panel"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -12 /tmp/panel-build.log; back build; }
docker compose up -d >> /tmp/panel-build.log 2>&1; sleep 8; A=http://127.0.0.1:3001
R="$(code $A/login) $(code $A/messages) $(code $A/reporters) $(code $A/review) $(code $A/epaper/kalpurush.ttf) $(code $A/epaper/ad-banner.png) $(code $A/api/categories) $(code $A/api/contacts)"
say "panel answers: $R"; [ "$R" = "200 200 200 200 200 200 200 401" ] || back "wrong answers"
bash $K/deploy-site2.sh; say "contact $(code http://127.0.0.1:3000/contact) reporter $(code http://127.0.0.1:3000/reporter) form $(code -X POST -H 'Content-Type: application/json' -d '{}' http://127.0.0.1:3000/api/contacts) (400 = connected)"
say "ALL DONE"
