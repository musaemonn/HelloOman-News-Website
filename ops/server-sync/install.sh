#!/bin/bash
# FALLBACK, NOT INSTALLED (25 Dec 2026): another update system with an approval button was chosen. Never run both on one server.
# First time only: copies the admin panel and backend code from this server to the private GitHub repository (branch `server`),
# without passwords and keys, then checks GitHub every minute and installs updates by itself.
# Does not change or restart the running panel, backend or website. Can be run again safely.
# To stop it: systemctl disable --now hp-code.timer
set -uo pipefail
S=https://raw.githubusercontent.com/musaemonn/HelloOman-News-Website/${1:?commit}/ops/server-sync; L=/usr/local/lib/hp-code; W=$(mktemp -d)
say(){ echo "[$(date +%T)] $*"; }; die(){ say "FAILED: $*. The site and panel were not touched"; exit 1; }
[ "$(id -u)" = 0 ] || die "not root"
for f in sync.py hp-code-sync CLAUDE.md; do curl -fsSo $W/$f $S/$f || die "download $f"; done
python3 -c "compile(open('$W/sync.py').read(), 'sync.py', 'exec')" && bash -n $W/hp-code-sync || die "the files do not run here"
[ -f /root/.ssh/hp_drafts ] && [ -f /var/www/news_backend/manage.py ] && [ -f /root/news-dashboard/package.json ] || die "key, backend or panel not found"
docker inspect -f '{{range .Mounts}}{{println .Source}}{{end}}' news_backend-web-1 | grep -qx /var/www/news_backend || die "the backend does not run from its folder"
docker image inspect news-dashboard-web:latest > /dev/null 2>&1 || die "panel image not found"
systemctl stop hp-code.timer 2> /dev/null
if [ ! -s /var/lib/hp-code/done ]; then say "copying the code to GitHub"; python3 $W/sync.py --snapshot || die "copy to GitHub"; fi
mkdir -p $L && install -m 644 $W/sync.py $L/sync.py && install -m 755 $W/hp-code-sync /usr/local/bin/hp-code-sync || die install
printf '[Unit]\nDescription=Hello Probash panel and backend from GitHub\nAfter=docker.service network-online.target\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/hp-code-sync\nTimeoutStartSec=60min\n' > /etc/systemd/system/hp-code.service
printf '[Unit]\nDescription=Check GitHub for new panel and backend code every minute\n[Timer]\nOnBootSec=2min\nOnUnitInactiveSec=1min\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/hp-code.timer
python3 $L/sync.py --selfcheck || die "selfcheck"
systemctl daemon-reload && systemctl enable --now hp-code.timer 2> /dev/null; systemctl start hp-code.service
[ "$(systemctl is-active hp-code.timer)" = active ] || die timer
rm -rf $W; say "ALL DONE"
