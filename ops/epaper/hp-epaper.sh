#!/bin/bash
# Makes and publishes the day's e-paper when there are enough new stories. Log: /var/log/hp-epaper.log
exec 9>/run/hp-epaper.lock; flock -n 9 || exit 0
O=/var/lib/hp-epaper; mkdir -p $O; rm -f $O/page.jpg $O/meta.json
say(){ echo "[$(TZ=Asia/Dhaka date '+%F %T')] $*" >> /var/log/hp-epaper.log; }
R=$(timeout 240 docker run --rm --network host --memory 700m -v /root/news-dashboard:/panel:ro -v $O:/out -e HIJRI_SHIFT="$(cat $O/hijri_shift 2>/dev/null || echo 0)" hp-epaper 2>&1); C=$?
say "$(echo "$R" | tail -3 | tr '\n' ' ')"
[ $C = 3 ] && exit 0
[ $C = 0 ] && [ -s $O/page.jpg ] || { say "FAILED to draw ($C)"; exit 1; }
D=$(python3 -c "import json;print(json.load(open('$O/meta.json'))['date'])"); T=$(python3 -c "import json;print(json.load(open('$O/meta.json'))['title'])")
say "$(docker exec -i news_backend-web-1 python manage.py save_epaper "$D" "$T" < $O/page.jpg 2>&1 | tail -1)"
