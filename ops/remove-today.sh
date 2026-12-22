#!/bin/bash
# Remove Probash Today for good (Musa asked). Only runs if the saved copy is good; the copy itself stays.
clear; B=$(ls -d /root/backup-probash-today-* | tail -1); [ -s "$B/database.sql" ] && tail -5 "$B/database.sql" | grep -q 'dump complete' || { echo "NO GOOD COPY - nothing removed"; exit 1; }
F="probash-today-news probash-today-dashboard Probash-Today-News-Backend-V2"
tar -C /root -czf $B/code.tgz $F && tar -tzf $B/code.tgz >/dev/null || { echo "code copy failed - nothing removed"; exit 1; }
for c in probash-today-dashboard-web-1 probash-today-news-web-1 probash_today_news_backend-web probash_today_news_backend-db; do docker rm -f $c >/dev/null && echo "removed site part $c"; done
for i in probash-today-dashboard-web probash-today-news-web probash-today-news-backend-v2-probash_web_v2; do docker rmi $i >/dev/null 2>&1; done
for v in media postgres static; do n=probash-today-news-backend-v2_probash_v2_${v}_volume; [ $v = postgres ] && n=probash-today-news-backend-v2_probash_v2_postgres_data; docker volume rm $n >/dev/null && echo "removed data $n"; done
for f in $F; do rm -rf "/root/$f"; done; docker network ls --format '{{.Name}}' | grep '^probash-today' | xargs -r docker network rm >/dev/null
echo "left: $(docker ps -a --format '{{.Names}}' | grep -cE '^probash[-_]today') parts, $(docker volume ls -q | grep -c probash-today) data stores, $(ls -d /root/[Pp]robash-[Tt]oday* 2>/dev/null | wc -l) folders"; echo "copy kept: $(du -sh $B)"
