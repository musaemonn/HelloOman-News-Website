#!/bin/bash
# Points the app's send button at the new Claude task.
F=/var/www/news_backend/api/views.py; C=news_backend-web-1; A=http://127.0.0.1:8000/api
code(){ curl -s -m 20 -o /dev/null -w '%{http_code}' "$@"; }
clear; cp -a $F /root/views-before-taskid.py
sed -i 's/trig_01Dah7MUS3hiMZwDEFw9TjcQ/trig_01Mrwd9eNRoG886P44QRpZ3y/' $F
docker restart $C >/dev/null; for i in $(seq 15); do sleep 2; [ "$(code "$A/posts?limit=1")" = 200 ] && break; done
R="$(code "$A/posts?limit=1") $(code -X POST $A/drafts/go)"
[ "$R" = "200 401" ] || { cp -a /root/views-before-taskid.py $F; docker restart $C >/dev/null; echo "WENT BACK: $R"; exit 1; }
echo "answers: $R, new task set: $(grep -c trig_01Mrwd9eNRoG886P44QRpZ3y $F), token file: $(stat -c '%a %s bytes' /var/www/news_backend/.claude_fire 2>/dev/null || echo none)"; echo DONE
