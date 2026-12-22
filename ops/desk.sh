#!/bin/bash
# Reporter desk: backend, then admin panel, then website. Backs up first; each part goes back by itself if unhealthy.
set -uo pipefail
B=/var/www/news_backend; P=/root/news-dashboard; C=news_backend-web-1; T=$(date +%Y%m%d-%H%M); K=/root/backup-news-$T
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/server-ops/ops
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*"; exit 1; }
code(){ curl -s -m 40 -o /dev/null -w '%{http_code}' "$@"; }
clear; mkdir -p $K && chmod 700 $K
for f in backend.patch panel.patch deploy-site.sh; do curl -fsS -o $K/$f $S/$f || die "download $f"; done
(cd $B && git apply --check $K/backend.patch) || die "backend patch does not fit"
(cd $P && git apply --check $K/panel.patch) || die "panel patch does not fit"
docker exec news_backend-db-1 pg_dump -U postgres news_db | gzip > $K/db.sql.gz || die "database backup"
[ $(stat -c %s $K/db.sql.gz) -gt 1000000 ] || die "database backup too small"
cp -a $B $K/backend && cp -a $P $K/panel && docker tag news-dashboard-web:latest news-dashboard-web:before-$T || die "folder backup"
say "backup in $K ($(du -sh $K | cut -f1))"
# ---- backend
undo(){ say "GOING BACK: $1"; docker exec $C python manage.py migrate api 0007_alter_category_slug_alter_post_slug 2>&1 | tail -1; cp -a $K/backend/api/. $B/api/; rm -f $B/api/migrations/0008_reporters*; cp -a $K/backend/core/. $B/core/; docker restart $C >/dev/null; sleep 6; say "old backend: $(code http://127.0.0.1:8000/api/categories)"; exit 1; }
[ -f $B/.secret_key ] || (umask 077; python3 -c 'import secrets;print(secrets.token_urlsafe(64))' > $B/.secret_key)
(cd $B && git apply $K/backend.patch) || undo patch
python3 - <<'PY' || undo settings
import re; p='/var/www/news_backend/core/settings.py'; s=open(p).read()
s,n=re.subn(r"^SECRET_KEY = .*$","SECRET_KEY = os.environ.get('SECRET_KEY') or (BASE_DIR / '.secret_key').read_text().strip()",s,flags=re.M)
assert n==1 and "'DEBUG', 'True'" in s; open(p,'w').write(s.replace("'DEBUG', 'True'","'DEBUG', 'False'"))
PY
docker exec $C python manage.py migrate api 2>&1 | tail -2; docker exec $C python manage.py makemigrations --check --dry-run api >/dev/null 2>&1 || undo "migration"
docker restart $C >/dev/null; for i in $(seq 15); do sleep 2; [ "$(code 'http://127.0.0.1:8000/api/posts?limit=1')" = 200 ] && break; done
A=http://127.0.0.1:8000/api; R="$(code "$A/posts?limit=1") $(code $A/categories) $(code $A/epapers) $(code -X POST $A/auth/register) $(code $A/settings) $(code $A/reporter/posts) $(code $A/users)"
say "backend answers: $R"; [ "$R" = "200 200 200 404 401 401 401" ] || undo "wrong answers"
# ---- admin panel
undop(){ say "PANEL GOING BACK: $1"; rm -rf $P; cp -a $K/panel $P; docker tag news-dashboard-web:before-$T news-dashboard-web:latest; (cd $P && docker compose up -d --no-build); exit 1; }
cd $P && git apply $K/panel.patch || undop patch
say "building admin panel"; docker compose build > /tmp/panel-build.log 2>&1 || { tail -12 /tmp/panel-build.log; undop build; }
docker compose up -d >> /tmp/panel-build.log 2>&1; sleep 8
R="$(code http://127.0.0.1:3001/login) $(code http://127.0.0.1:3001/reporters) $(code http://127.0.0.1:3001/review) $(code http://127.0.0.1:3001/epaper/logo.png) $(code http://127.0.0.1:3001/api/categories)"
say "panel answers: $R"; [ "$R" = "200 200 200 200 200" ] || undop "wrong answers"
# ---- website
bash $K/deploy-site.sh; c(){ echo "$1 $(code http://127.0.0.1:3000$1)"; }; c /reporter; c /epaper; c /reporter-api/me; c /ads/roky-logo.webp
say "ALL DONE"
