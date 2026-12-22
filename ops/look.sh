#!/bin/bash
# Read-only look at the Hello Probash parts of the server. Prints no secrets.
clear
D=/root/hello-oman-bangla
echo "== containers"; docker ps -a --format '{{.Names}} | {{.Image}} | {{.Ports}} | {{.Status}}' | sed 's/0.0.0.0://g;s/, \[::\][^ ]*//g' | cut -c1-120
echo "== mem/disk/time"; free -m | sed -n 2,3p; df -h / | tail -1; date
echo "== zombies by parent"; ps -eo ppid,stat | awk '$2 ~ /^Z/{print $1}' | sort | uniq -c | sort -rn | head -4 | while read n p; do echo "$n <- $p $(ps -o args= -p $p | cut -c1-90)"; done
for d in $D /root/news-dashboard /var/www/news_backend; do echo "== $d"; ls -a $d | tr '\n' ' ' | cut -c1-330; echo; git -C $d log -1 --format='%h %ad %s' --date=short 2>&1 | cut -c1-110; git -C $d remote -v 2>/dev/null | head -1 | sed -E 's#//[^@/]*@#//***@#'; echo "changed: $(git -C $d status --short 2>/dev/null | wc -l)"; git -C $d status --short 2>/dev/null | head -8; done
echo "== compose + env names"; sed 's/#.*//' $D/docker-compose.yml | grep -v '^ *$' | head -24; for f in $D/.env*; do [ -f "$f" ] && echo "$f: $(cut -d= -f1 "$f" | tr '\n' ' ')"; done
