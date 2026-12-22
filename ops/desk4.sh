#!/bin/bash
# Admin panel (newspaper e-paper, contact messages) and website. Starts from the untouched panel kept earlier.
set -uo pipefail
P=/root/news-dashboard; T=$(date +%Y%m%d-%H%M); K=/root/backup-panel-$T; O=/root/backup-news-20261222-0823/panel
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/964cb8a842e65b1f60b1117b12cdaad313aafc34/ops
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
code(){ curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
clear; mkdir -p $K; [ -f $O/package.json ] || die "no original panel"
for f in backend4.patch panel4.patch hp-drafts-sync.sh; do curl -fsS -o $K/$f $S/$f || die "download $f"; done
cp -a $P $K/panel && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die backup
B=/var/www/news_backend; C=news_backend-web-1; A8=http://127.0.0.1:8000/api
(cd $B && git apply --check $K/backend4.patch) || die "backend patch does not fit"
docker exec news_backend-db-1 pg_dump -U postgres news_db | gzip > $K/db.sql.gz; [ $(stat -c %s $K/db.sql.gz) -gt 1000000 ] || die "database backup"
cp -a $B $K/backend; say "backup in $K"
undo(){ say "BACKEND GOING BACK: $1"; docker exec $C python manage.py migrate api 0009_reporter_photo 2>&1 | tail -1; cp -a $K/backend/api/. $B/api/; rm -f $B/api/migrations/0010_draft.py; rm -rf $B/api/management; docker restart $C >/dev/null; exit 1; }
(cd $B && git apply $K/backend4.patch) || undo patch
docker exec $C python manage.py migrate api 2>&1 | tail -1; docker exec $C python manage.py makemigrations --check --dry-run api >/dev/null 2>&1 || undo migration
docker restart $C >/dev/null; for i in $(seq 15); do sleep 2; [ "$(code "$A8/posts?limit=1")" = 200 ] && break; done
R="$(code "$A8/posts?limit=1") $(code $A8/categories) $(code -X PUT $A8/reporter/profile) $(code $A8/users) $(code $A8/drafts)"; say "backend answers: $R"; [ "$R" = "200 200 401 401 401" ] || undo "wrong answers"
back(){ say "PANEL GOING BACK: $1"; rm -rf $P; cp -a $K/panel $P; docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); exit 1; }
rm -rf $P && cp -a $O $P && cd $P && git apply $K/panel4.patch || back patch
say "building admin panel"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -12 /tmp/panel-build.log; back build; }
docker compose up -d >> /tmp/panel-build.log 2>&1; sleep 8; A=http://127.0.0.1:3001
R="$(code $A/login) $(code $A/messages) $(code $A/quick) $(code $A/manifest.webmanifest) $(code $A/app/icon-512.png) $(code $A/reporters) $(code $A/review) $(code $A/epaper/kalpurush.ttf) $(code $A/epaper/ad-banner.png) $(code $A/api/categories) $(code $A/api/contacts)"
say "panel answers: $R"; [ "$R" = "200 200 200 200 200 200 200 200 200 200 401" ] || back "wrong answers"
# ---- draft sync: starts working by itself once GitHub knows this server's public key
install -m 700 $K/hp-drafts-sync.sh /usr/local/bin/hp-drafts-sync
echo 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SaG6UOoqKLsabgH5C9okWi0dh2l9GKJl' > /root/.ssh/hp_known_hosts
[ -f /root/.ssh/hp_drafts ] || ssh-keygen -q -t ed25519 -N '' -C hello-probash-server -f /root/.ssh/hp_drafts
printf '[Unit]\nDescription=Hello Probash draft sync\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/hp-drafts-sync\n' > /etc/systemd/system/hp-drafts.service
printf '[Unit]\nDescription=Hello Probash draft sync every minute\n[Timer]\nOnBootSec=1min\nOnUnitInactiveSec=1min\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/hp-drafts.timer
systemctl daemon-reload; systemctl enable -q --now hp-drafts.timer; systemctl start hp-drafts.service; say "timer: $(systemctl is-active hp-drafts.timer)"
say "ALL DONE. Public key (hex, then fingerprint):"; cut -d' ' -f2 /root/.ssh/hp_drafts.pub | base64 -d | xxd -p -c 26; ssh-keygen -lf /root/.ssh/hp_drafts.pub
