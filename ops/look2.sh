#!/bin/bash
# Read-only: who makes the dead processes, and does the live site match GitHub?
clear
P=$(ps -eo ppid,stat | awk '$2 ~ /^Z/{print $1}' | sort | uniq -c | sort -rn | awk 'NR==1{print $2}')
echo "== dead process names under $P"; ps -eo ppid,stat,comm | awk -v p=$P '$1==p && $2 ~ /^Z/{print $3}' | sort | uniq -c | sort -rn | head -6
C=$(grep -oE '[0-9a-f]{64}' /proc/$P/cgroup | head -1); docker ps --no-trunc --format '{{.ID}} {{.Names}} {{.Image}}' | grep "$C" | cut -c60-
echo "next version there: $(docker exec "$C" sh -c "grep -m1 '\"version\"' node_modules/next/package.json" 2>/dev/null)"
echo "== files in that container's /tmp and odd running programs"; docker exec "$C" sh -c 'ls -la /tmp | head -8; ps -o pid,args | grep -v "\[" | head -8'
echo "== busiest"; ps -eo pcpu,pmem,etime,args --sort=-pcpu | head -7 | cut -c1-120
echo "== site containers"; docker ps --format '{{.Names}} | {{.Image}} | {{.Ports}} | {{.Status}}' | grep -iE 'oman|dashboard|3000' | cut -c1-130
rm -rf /tmp/hp && git clone -q https://github.com/musaemonn/HelloOman-News-Website /tmp/hp && git -C /tmp/hp checkout -q 48e4b0c
echo "== live folder vs GitHub (before today)"; diff -rq /root/hello-oman-bangla /tmp/hp -x .git -x node_modules -x .next -x .DS_Store -x .vercel | cut -c1-140 | head -14
