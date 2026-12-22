#!/bin/bash
# Read-only: open every site through its public address and show the real answer.
clear
for h in helloprobash.com admin.helloprobash.com musafly.com admin.musafly.com probashmart.com admin.probashmart.com api.probashmart.com/admin/ hellodesh.com admin.hellodesh.com api.hellodesh.com/admin/ hellonabiganj.com admin.hellonabiganj.com musaemon.com probashtoday.com admin.probashtoday.com probashacademy.com helloomantech.com bookingsylhet.com; do
printf '%-34s %s\n' "$h" "$(curl -sL -m 25 -A 'Mozilla/5.0' -o /tmp/s.html -w '%{http_code} %{time_total}s' https://$h) $(grep -oiE '<title>[^<]{0,45}' /tmp/s.html | head -1 | cut -c8- | tr -cd '[:print:]')"; done
echo "news through the site: $(curl -s -m 25 'https://helloprobash.com/search-news?q=oman' -o /dev/null -w '%{http_code}') | api $(curl -s -m 25 'https://helloprobash.com/api/categories' -o /dev/null -w '%{http_code}')"
