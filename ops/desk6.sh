#!/bin/bash
# Admin panel (newspaper e-paper, contact messages) and website. Starts from the untouched panel kept earlier.
set -uo pipefail
P=/root/news-dashboard; T=$(date +%Y%m%d-%H%M); K=/root/backup-panel-$T; O=/root/backup-news-20261222-0823/panel
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/83d5678231aa6573d43f116f91a5c53c89f6b0ad/ops
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
code(){ curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
clear; mkdir -p $K; [ -f $O/package.json ] || die "no original panel"
for f in panel6.patch; do curl -fsS -o $K/$f $S/$f || die "download $f"; done
cp -a $P $K/panel && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die backup
[ "$(code -X POST http://127.0.0.1:8000/api/drafts/go)" = 401 ] || die "backend is not updated yet"
pgrep -f /tmp/desk5.sh >/dev/null && die "the earlier update is still running"
back(){ say "PANEL GOING BACK: $1"; rm -rf $P; cp -a $K/panel $P; docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); exit 1; }
rm -rf $P && cp -a $O $P && cd $P && git apply $K/panel6.patch || back patch
say "building admin panel"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -12 /tmp/panel-build.log; back build; }
docker compose up -d >> /tmp/panel-build.log 2>&1; sleep 8; A=http://127.0.0.1:3001
R="$(code $A/login) $(code $A/messages) $(code $A/quick) $(code $A/manifest.webmanifest) $(code $A/app/icon-512.png) $(code $A/reporters) $(code $A/review) $(code $A/epaper/kalpurush.ttf) $(code $A/epaper/ad-banner.png) $(code $A/api/categories) $(code $A/api/contacts)"
say "panel answers: $R"; [ "$R" = "200 200 200 200 200 200 200 200 200 200 401" ] || back "wrong answers"
say "timer: $(systemctl is-active hp-drafts.timer), Claude reachable: $(code -X POST https://api.anthropic.com/v1/claude_code/routines/x/fire) (401 = yes)"
say "ALL DONE"
