#!/bin/bash
# Keeps today's e-paper on the site: makes it just after midnight (Dhaka) and again when the news changes. Log: /var/log/hp-epaper.log
exec 9>/run/hp-epaper.lock; flock -n 9 || exit 0
O=/var/lib/hp-epaper; mkdir -p $O; rm -f $O/page.jpg $O/meta.json
say(){ echo "[$(TZ=Asia/Dhaka date '+%F %T')] $*" >> /var/log/hp-epaper.log; }
R=$(timeout 240 docker run --rm --network host --memory 700m -v /root/news-dashboard:/panel:ro -v $O:/out -e HIJRI_SHIFT="$(cat $O/hijri_shift 2>/dev/null || echo 0)" hp-epaper 2>&1); C=$?
say "$(echo "$R" | tail -3 | tr '\n' ' ')"
[ $C = 3 ] && exit 0
[ $C = 0 ] && [ -s $O/page.jpg ] || { say "FAILED to draw ($C)"; exit 1; }
m(){ python3 -c "import json,sys;print(json.load(open('$O/meta.json'))[sys.argv[1]])" $1; }
A=$(docker exec -i news_backend-web-1 python manage.py save_epaper "$(m date)" "$(m title)" "$(m pk)" < $O/page.jpg 2>&1 | tail -1); say "$A"
[[ $A =~ ^saved\ ([0-9]+)$ ]] || exit 1
printf '{"pk":%s,"sig":"%s"}\n' "${BASH_REMATCH[1]}" "$(m sig)" > $O/state.json
