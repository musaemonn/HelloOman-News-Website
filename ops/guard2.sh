#!/bin/bash
# Stop the rest of Booking Sylhet (nothing deleted, data kept), then finish the read-only checks.
clear
for c in booking-sylhet-admin booking-sylhet-celery booking-sylhet-backend booking-sylhet-redis booking-sylhet-db; do docker update --restart=no $c >/dev/null 2>&1; docker stop -t 15 $c >/dev/null 2>&1; done
echo "== booking sylhet"; docker ps -a --filter name=booking-sylhet --format '{{.Names}}: {{.Status}}' | tr '\n' ';'; echo
echo "== programs in every running site (normal ones left out)"; n=0
for c in $(docker ps --format '{{.Names}}' | sort); do n=$((n+1)); x=$(docker top $c -eo pid,pcpu,args | tail -n +2 | grep -vE 'postgres|gunicorn|nginx|next-server|node |npm |/init|s6-|openresty|bash /|sh -c|python|redis-server \*|celery' | awk '{$1="";print substr($0,1,70)}'); [ -n "$x" ] && echo "LOOK $c: $x"; done; echo "$n sites checked"
echo "== the same malware anywhere? (file names + fingerprints)"
W='052a1d01204ba366|e0a01ab56b51ac3d|53d4b93e080ab61d|f3547b3d78d08a02'
for c in $(docker ps -aq); do N=$(docker inspect -f '{{.Name}}' $c); docker diff $c | awk '$1!="D"{print $2}' | grep -E 'kworkerd|/\.guard|redis-sentinel\.keep|/libproc\.so|/\.redis-server' | head -1 | sed "s#^#FOUND $N #"; done
h=$(find / -xdev \( -path /proc -o -path /sys -o -path /var/lib/docker -o -path /var/lib/containerd \) -prune -o \( -name '.kworkerd' -o -name '.guard' -o -name '*redis-sentinel.keep' -o -name '.redis-server.pid' \) -print 2>/dev/null); echo "host: ${h:-nothing found}"
echo "== running copies by fingerprint"; for p in /proc/[0-9]*; do s=$(sha256sum $p/exe 2>/dev/null | cut -c1-16); echo "$s" | grep -qE "$W" && echo "FOUND ${p#/proc/}"; done; echo checked
echo "== changed system files (packages)"; dpkg -V 2>/dev/null | grep -E '/(s?bin|lib)/' | head -6
echo "== who came in by ssh (30 days): key and address"; ssh-keygen -lf /root/.ssh/authorized_keys | awk '{print "key "substr($2,8,10)" = "$NF" "$3}'
journalctl -u ssh -u sshd --since -30d 2>/dev/null | grep Accepted | awk '{ip="";k=substr($NF,8,10);for(i=1;i<=NF;i++)if($i=="from")ip=$(i+1);print k" "ip" last:"$1"-"$2"-"$3}' | awk '{c[$1" "$2]++;l[$1" "$2]=$3}END{for(k in c)print c[k]"x "k" "l[k]}' | sort -rn | head -12
echo "== other sites"; for p in 3000 3001 3004 3005 3006 3007 3012 3014 3016 8000; do echo -n "$p:$(curl -s -m 15 -o /dev/null -w '%{http_code}' http://127.0.0.1:$p/) "; done; echo; echo "load $(cut -d' ' -f1-3 /proc/loadavg), free MB $(free -m | awk 'NR==2{print $7}')"
