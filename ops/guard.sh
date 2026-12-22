#!/bin/bash
# 1st run: save evidence, stop the infected booking-sylhet-website (nothing is deleted), then check everything read-only.
# "guard.sh N" shows page N of the report. No secrets are printed.
O=/root/security-check; R=$O/report.txt; mkdir -p $O; chmod 700 $O
if [ -n "${1:-}" ]; then clear; sed -n "$(( ($1-1)*48+1 )),$(( $1*48 ))p" $R | cut -c1-155; echo "-- page $1 of $(( ($(wc -l <$R)+47)/48 ))"; exit; fi
X=booking-sylhet-website
if docker ps --format '{{.Names}}' | grep -qx $X; then
  { date; docker top $X -eo pid,ppid,etime,pcpu,args; docker diff $X; } > $O/$X-evidence.txt 2>&1
  docker logs --tail 3000 $X > $O/$X-log.txt 2>&1
  docker update --restart=no $X >/dev/null; docker stop -t 5 $X >/dev/null
fi
{
echo "## $X now: $(docker inspect -f '{{.State.Status}} restart={{.HostConfig.RestartPolicy.Name}}' $X)"
echo "## load $(cut -d' ' -f1-3 /proc/loadavg) | $(free -m | awk 'NR==2{print "free+cache MB: "$7}') | zombies $(ps -eo stat | grep -c ^Z)"
echo "## SITES: name | next version | user | flags | mounts"
for c in $(docker ps --format '{{.Names}}' | sort); do
  v=$(docker exec $c sh -c 'grep -m1 "\"version\"" node_modules/next/package.json 2>/dev/null' 2>/dev/null | tr -dc '0-9.a-z-' | sed 's/version//')
  echo "$c | ${v:--} | $(docker exec $c id -un 2>/dev/null) | $(docker inspect -f 'priv={{.HostConfig.Privileged}} net={{.HostConfig.NetworkMode}} pid={{.HostConfig.PidMode}}' $c | sed 's/priv=false//;s/pid=$//') | $(docker inspect -f '{{range .Mounts}}{{.Source}} {{end}}' $c | sed 's#/var/lib/docker/volumes/#vol:#g')"
done
echo "## PROGRAMS running in each site"
for c in $(docker ps --format '{{.Names}}' | sort); do echo "$c: $(docker top $c -eo pcpu,args | tail -n +2 | grep -v 'postgres: ' | awk '{c=$1;$1="";print substr($0,2,46)" ("c"%)"}' | sort | uniq -c | sed 's/^ *//' | head -7 | tr '\n' ';')"; done
echo "## NEW/CHANGED files in each site (cache and logs left out)"
for c in $(docker ps -a --format '{{.Names}}' | sort); do f=$(docker diff $c 2>/dev/null | grep -vE '__pycache__|\.next/cache|\.next/server|/var/lib/postgresql|/var/log|/var/cache/nginx|/run(/|$)|/etc/nginx/conf.d|\.npm|/data(/|$)' | grep -vE '^C /(tmp|app|root|var|etc|home|usr|run|app/\.next)$'); [ -n "$f" ] && echo "$c ($(echo "$f" | wc -l)): $(echo "$f" | head -7 | tr '\n' ' ')"; done
echo "## HOST: programs started from odd places or deleted files"
for p in /proc/[0-9]*; do e=$(readlink $p/exe 2>/dev/null) || continue; case "$e" in /tmp/*|/dev/shm/*|/var/tmp/*|*"(deleted)"|*/.*) echo "${p#/proc/} $e :: $(tr '\0' ' ' <$p/cmdline | cut -c1-70) [$(grep -oE 'docker-[0-9a-f]{12}' $p/cgroup | head -1)]";; esac; done | head -12
echo "## HOST: busiest"; ps -eo pcpu,etime,user:12,args --sort=-pcpu | sed -n 2,7p | cut -c1-120
echo "## HOST: accounts with login / root power"; awk -F: '$3==0||$7~/(ba|z|da)?sh$/{print $1":"$3":"$7}' /etc/passwd | tr '\n' ' '; echo; grep -h NOPASSWD /etc/sudoers /etc/sudoers.d/* 2>/dev/null | head -4
echo "## HOST: ssh keys (name only)"; for f in /root/.ssh/authorized_keys /home/*/.ssh/authorized_keys; do [ -f $f ] && awk -v f=$f '{print f": "$1" ..."$NF}' $f; done
echo "## HOST: ssh settings"; sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication) ' | tr '\n' ';'; echo
echo "## HOST: logins"; last -aFi 2>/dev/null | head -8 | cut -c1-120; echo "failed ssh tries 24h: $(journalctl -u ssh -u sshd --since -24h 2>/dev/null | grep -ciE 'failed password|invalid user')"
echo "## HOST: ssh logins accepted (14 days)"; journalctl -u ssh -u sshd --since -14d 2>/dev/null | grep Accepted | awk '{for(i=1;i<=NF;i++)if($i=="from")print $(i-4)" "$(i-3)" "$(i-1)" from "$(i+1)}' | sort | uniq -c | sort -rn | head -8
echo "## HOST: scheduled jobs"; for u in $(cut -d: -f1 /etc/passwd); do crontab -l -u $u 2>/dev/null | grep -vE '^ *(#|$)' | sed "s/^/$u: /"; done | cut -c1-140; ls /etc/cron.d /etc/cron.hourly | tr '\n' ' '; echo; echo "preload: $(cat /etc/ld.so.preload 2>/dev/null || echo none)"
echo "## HOST: services added/changed in 6 months"; find /etc/systemd/system /usr/lib/systemd/system /etc/init.d /etc/rc.local -type f -newermt '-180 days' 2>/dev/null | xargs -r ls -lt --time-style=long-iso | awk '{print $6,$8}' | head -14
echo "## HOST: hidden or runnable files in temp"; find /tmp /var/tmp /dev/shm -xdev \( -name '.*' -o -perm -u+x \) -type f 2>/dev/null | head -8
echo "## PORTS open to the internet"; ss -Hltn | awk '{print $4}' | grep -vE '127\.|\[::1\]' | sed 's/.*://' | sort -nu | tr '\n' ' '; echo; echo "firewall: $(ufw status 2>/dev/null | head -1)"
echo "## OUTSIDE connections by site"; for c in $(docker ps --format '{{.Names}}' | sort); do p=$(docker inspect -f '{{.State.Pid}}' $c); n=$(nsenter -t $p -n ss -Htn state established 2>/dev/null | awk '{print $4}' | sed 's/::ffff://;s/[][]//g' | grep -vE '^(127|10|172\.(1[6-9]|2[0-9]|3[01])|192\.168)\.' | sort | uniq -c | sort -rn | head -4 | awk '{print $2"x"$1}' | tr '\n' ' '); [ -n "$n" ] && echo "$c: $n"; done
} > $R 2>&1
bash $0 1
