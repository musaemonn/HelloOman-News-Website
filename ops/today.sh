#!/bin/bash
# Probash Today: list what exists, keep a database copy, stop it (nothing is deleted). Hello Probash admin: read-only look.
clear; B=/root/backup-probash-today-$(date +%Y%m%d-%H%M); mkdir -m700 -p $B
DB=probash_today_news_backend-db
echo "== probash today: parts"; docker ps -a --format '{{.Names}} | {{.Status}} | {{.Image}}' | grep -E '^probash[-_]today'
echo "== folders"; du -sh /root/probash-today-news /root/probash-today-dashboard /root/Probash-Today-News-Backend-V2 2>/dev/null
echo "== data stores"; docker volume ls -q | grep -i 'probash-today'
docker exec $DB sh -c 'pg_dumpall -U "$POSTGRES_USER"' > $B/database.sql 2>$B/err.txt; echo "database copy: $(stat -c %s $B/database.sql) bytes, ends well: $(tail -5 $B/database.sql | grep -c 'dump complete')"
echo "rows: $(docker exec $DB sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "analyze; select string_agg(relname||chr(61)||n_live_tup, chr(32) order by n_live_tup desc) from (select * from pg_stat_user_tables where n_live_tup>0 order by n_live_tup desc limit 9) t"' 2>&1 | tail -1 | cut -c1-300)"
W=$(docker ps --format '{{.Names}}' | grep -x 'probash_today_news_backend-web'); [ -n "$W" ] && for m in $(docker inspect -f '{{range .Mounts}}{{if eq .Type "volume"}}{{.Source}} {{end}}{{end}}' $W); do cp -a $m $B/$(basename $(dirname $m)) ; done; du -sh $B
if [ "$(tail -5 $B/database.sql | grep -c 'dump complete')" -gt 0 ]; then for c in $(docker ps --format '{{.Names}}' | grep -E '^probash[-_]today'); do docker update --restart=no $c >/dev/null; docker stop -t 15 $c >/dev/null; done; else echo "COPY NOT GOOD - left running"; fi
echo "== now"; docker ps -a --format '{{.Names}}: {{.Status}}' | grep -E '^probash[-_]today'
echo "== hello probash admin (read-only)"; docker exec news_backend-web-1 python manage.py shell -c "
from django.contrib.auth import get_user_model as g
U=g(); print('model',U.__module__,'login field',U.USERNAME_FIELD)
for u in U.objects.all(): print(u.pk,u.get_username(),'email='+str(getattr(u,'email','')),'super='+str(u.is_superuser),'active='+str(u.is_active),'last='+str(u.last_login)[:16])
from django.conf import settings as s; print('jwt',s.INSTALLED_APPS and 'rest_framework_simplejwt' in str(s.INSTALLED_APPS)+str(s.REST_FRAMEWORK),'debug',s.DEBUG)" 2>&1 | grep -v 'objects imported' | tail -8
