#!/bin/bash
# Installs the automatic e-paper: every half hour from 21:00 to 23:30 Dhaka time, once a day at most.
set -uo pipefail; clear
U=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/f3d3547f9f80e6c6340af6213d48f9ca0cf6492f/ops/epaper; W=/root/hp-epaper; mkdir -p $W && cd $W || exit 1
for f in package.json Dockerfile draw.mjs save_epaper.py hp-epaper.sh; do curl -fsSo $f $U/$f || { echo "FAILED download $f"; exit 1; }; done
bash -n hp-epaper.sh || exit 1
echo building; docker build -q -t hp-epaper . > /tmp/epaper-build.log 2>&1 || { tail -5 /tmp/epaper-build.log; echo FAILED build; exit 1; }
install -m 644 save_epaper.py /var/www/news_backend/api/management/commands/save_epaper.py; install -m 755 hp-epaper.sh /usr/local/bin/hp-epaper
echo "command: $(docker exec news_backend-web-1 python manage.py help save_epaper 2>&1 | head -1 | cut -c1-60)"
printf '[Unit]\nDescription=Hello Probash daily e-paper\nAfter=docker.service\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/hp-epaper\n' > /etc/systemd/system/hp-epaper.service
printf '[Unit]\nDescription=Hello Probash e-paper every evening\n[Timer]\nOnCalendar=*-*-* 21..23:00/30:00 Asia/Dhaka\nAccuracySec=30s\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/hp-epaper.timer
systemctl daemon-reload && systemctl enable --now hp-epaper.timer 2>/dev/null
# a real run now: with too little new news it must skip and publish nothing
/usr/local/bin/hp-epaper; tail -2 /var/log/hp-epaper.log
# drawing test with real site news, old stories allowed. Kept in a test folder, never published.
mkdir -p /tmp/eptest; docker run --rm --network host -v /root/news-dashboard:/panel:ro -v /tmp/eptest:/out -e WINDOW_H=2400 hp-epaper 2>&1 | tail -3; ls -la /tmp/eptest | tail -2
echo "timer: $(systemctl is-active hp-epaper.timer)"; systemctl list-timers hp-epaper.timer --no-pager | sed -n 2p | cut -c1-60; echo END
