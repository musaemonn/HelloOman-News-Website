#!/bin/bash
# Read-only: which ports are really used from outside, before a firewall is added.
clear; ME=46.225.103.236
echo "== port -> site"; docker ps --format '{{.Names}} {{.Ports}}' | grep -oE '^[^ ]+|:[0-9]+->' | tr -d ':>-' | awk '/^[0-9]+$/{if(!s[$1 n]++)printf "%s=%s  ",$1,n;next}{n=$0}' | fold -w 150; echo
echo "== browser code / settings that call this server by address and port"
for c in $(docker ps --format '{{.Names}}'); do x=$(docker exec $c sh -c "grep -rhoE '($ME|localhost|127\.0\.0\.1):[0-9]{4}' /usr/share/nginx/html /app/.next/static /app/public 2>/dev/null" 2>/dev/null | grep $ME | sort | uniq -c | awk '{print $2"x"$1}' | tr '\n' ' '); [ -n "$x" ] && echo "$c: $x"; done
echo "== domains: name -> inside port"; grep -hE 'server_name|set \$port|set \$server ' /opt/npm/data/nginx/proxy_host/*.conf 2>/dev/null | sed 's/set \$server *//;s/set \$port *//;s/server_name//;s/[;"]//g' | awk '{$1=$1}1' | paste - - - | awk '{print $0}' | sed 's/\t/ /g' | paste - - | cut -c1-150
echo "== block service"; grep -E 'ExecStart' /etc/systemd/system/probash-mart-block-8003.service | cut -c1-150
D=$(ip route show default | awk '{print $5}'); echo "== new visitors from outside in 90s (port: count, addresses)"; which tcpdump >/dev/null || echo "no tcpdump"
timeout 90 tcpdump -nn -i $D "dst host $ME and tcp[tcpflags] & (tcp-syn|tcp-ack) == tcp-syn" 2>/dev/null | awk '{split($5,b,".");p=b[5];sub(":","",p);split($3,a,".");ip=a[1]"."a[2]"."a[3]"."a[4];n[p]++;if(!s[p ip]++){u[p]++;if(u[p]<4)e[p]=e[p]" "ip}}END{for(p in n)print n[p]"x port "p" from "u[p]" addresses:"e[p]}' | sort -rn | head -14
echo done
